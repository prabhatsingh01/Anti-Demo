import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { getDbStatus } from '../config/db.js';
import { Message } from '../models/Message.js';
import { Profile } from '../models/Profile.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { sendAdminInquiryAlert } from '../services/emailService.js';
import { isValidEmail, sanitizeText } from '../utils/validators.js';

const router = Router();
const inMemoryMessages = [];

const messageLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, message: 'Too many messages submitted. Please try again shortly.' }
});

function validateMessageBody(body) {
  const errors = {};
  const name = sanitizeText(body?.name, 120);
  const email = sanitizeText(body?.email, 160).toLowerCase();
  const phone = sanitizeText(body?.phone, 40);
  const company = sanitizeText(body?.company, 120);
  const subject = sanitizeText(body?.subject, 160);
  const message = sanitizeText(body?.message, 5000);

  if (name.length < 2) errors.name = 'Please enter at least 2 characters.';
  if (!isValidEmail(email)) errors.email = 'Please enter a valid email address.';

  if (phone) {
    const digits = phone.replace(/\D/g, '');
    if (!/^[+\d\s().-]+$/.test(phone) || digits.length < 7 || digits.length > 15) {
      errors.phone = 'Please enter a valid phone number (7-15 digits).';
    }
  }

  if (subject.length < 3) errors.subject = 'Please enter a short subject (3+ characters).';
  if (message.length < 10 || message.length > 5000) {
    errors.message = 'Message must be between 10 and 5000 characters.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    clean: { name, email, phone, company, subject, message }
  };
}

async function forwardViaOptionalRelay(payload, recipientEmail) {
  // 1. Prefer server-side SMTP alert if configured
  const smtpAlert = await sendAdminInquiryAlert({ inquiry: payload, recipientEmail });
  if (smtpAlert.ok) {
    return smtpAlert;
  }

  // 2. Fallback to optional Web3Forms / FormSubmit if configured
  const provider = (process.env.MESSAGE_API_PROVIDER || 'web3forms').toLowerCase();
  if (provider === 'formsubmit') {
    const email = process.env.FORMSUBMIT_EMAIL?.trim();
    if (!email || email === 'your.email@example.com') {
      return { attempted: false, ok: false, provider: 'none' };
    }
    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(email)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        company: payload.company,
        _subject: `Portfolio Contact: ${payload.subject}`,
        message: payload.message
      })
    });
    const data = await res.json().catch(() => ({}));
    return {
      attempted: true,
      ok: res.ok && (data.success === true || data.success === 'true'),
      provider: 'formsubmit',
      detail: data.message
    };
  }

  const accessKey = process.env.WEB3FORMS_ACCESS_KEY?.trim();
  if (!accessKey || accessKey === 'YOUR_WEB3FORMS_ACCESS_KEY') {
    return { attempted: false, ok: false, provider: 'none' };
  }

  const res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      access_key: accessKey,
      from_name: 'Portfolio Contact Form',
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      company: payload.company,
      subject: `Portfolio Contact: ${payload.subject}`,
      message: payload.message
    })
  });
  const data = await res.json().catch(() => ({}));
  return {
    attempted: true,
    ok: res.ok && Boolean(data.success),
    provider: 'web3forms',
    detail: data.message
  };
}

router.post('/', messageLimiter, async (req, res, next) => {
  try {
    if (req.body?.botcheck) {
      return res.status(200).json({ ok: true, mode: 'ignored' });
    }

    const { isValid, errors, clean } = validateMessageBody(req.body);
    if (!isValid) {
      return res.status(400).json({
        ok: false,
        message: 'Validation failed. Please check the highlighted fields.',
        errors
      });
    }

    let forwardResult = { attempted: false, ok: false, provider: 'none' };
    try {
      let recipientEmail = '';
      let shouldNotify = true;
      if (getDbStatus()) {
        const [profile, settings] = await Promise.all([
          Profile.findMain(),
          SiteSettings.findMain()
        ]);
        recipientEmail = settings?.contactEmail || profile?.email || '';
        shouldNotify = settings?.notifyOnInquiry !== false;
      }
      if (shouldNotify) {
        forwardResult = await forwardViaOptionalRelay(clean, recipientEmail);
      }
    } catch (forwardErr) {
      console.warn('[messages] External inquiry notification failed:', forwardErr.message);
    }

    const storageRecord = {
      ...clean,
      isRead: false,
      status: 'pending',
      replyStatus: 'not_replied',
      deliveryProvider: forwardResult.ok ? forwardResult.provider : 'postgresql',
      forwarded: forwardResult.ok
    };

    let savedId = null;
    let storageMode = 'memory-fallback';

    if (getDbStatus()) {
      const saved = await Message.create(storageRecord);
      savedId = saved.id;
      storageMode = 'postgresql';
    } else {
      savedId = `mem_${Date.now()}`;
      inMemoryMessages.push({
        id: savedId,
        _id: savedId,
        ...storageRecord,
        createdAt: new Date().toISOString()
      });
    }

    return res.status(201).json({
      ok: true,
      id: savedId,
      storage: storageMode,
      forwarded: forwardResult.ok,
      provider: forwardResult.provider,
      message: `Thank you, ${clean.name}! Your inquiry has been received and saved.`
    });
  } catch (err) {
    next(err);
  }
});

export default router;
