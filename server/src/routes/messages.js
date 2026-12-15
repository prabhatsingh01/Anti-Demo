import { Router } from 'express';
import { getDbStatus } from '../config/db.js';
import { Message } from '../models/Message.js';

const router = Router();
const inMemoryMessages = [];

function validateMessageBody(body) {
  const errors = {};
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  const subject = typeof body?.subject === 'string' ? body.subject.trim() : '';
  const message = typeof body?.message === 'string' ? body.message.trim() : '';

  if (name.length < 2) errors.name = 'Please enter at least 2 characters.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Please enter a valid email address.';
  if (subject.length < 3) errors.subject = 'Please enter a short subject (3+ characters).';
  if (message.length < 10 || message.length > 1000) {
    errors.message = 'Message must be between 10 and 1000 characters.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    clean: { name, email, subject, message }
  };
}

async function forwardViaFreeMessageApi(payload) {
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
      from_name: 'MERN Portfolio Contact',
      name: payload.name,
      email: payload.email,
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

router.post('/', async (req, res, next) => {
  try {
    // Honeypot anti-spam check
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
      forwardResult = await forwardViaFreeMessageApi(clean);
    } catch (forwardErr) {
      console.warn('[messages] External free Message API forwarding failed:', forwardErr.message);
    }

    const storageRecord = {
      ...clean,
      deliveryProvider: forwardResult.ok ? forwardResult.provider : 'server-storage',
      forwarded: forwardResult.ok
    };

    let savedId = null;
    let storageMode = 'memory-fallback';

    if (getDbStatus()) {
      const saved = await Message.create(storageRecord);
      savedId = saved._id;
      storageMode = 'mongodb';
    } else {
      savedId = `mem_${Date.now()}`;
      inMemoryMessages.push({ _id: savedId, ...storageRecord, createdAt: new Date().toISOString() });
    }

    const feedbackMessage = forwardResult.ok
      ? `Thanks ${clean.name}! Your enquiry has been delivered via ${forwardResult.provider}.`
      : 'Email delivery failed. Please configure WEB3FORMS_ACCESS_KEY or FORMSUBMIT_EMAIL, or submit directly via Web3Forms.';

    if (!forwardResult.ok) {
      return res.status(502).json({
        ok: false,
        id: savedId,
        forwarded: false,
        provider: forwardResult.provider,
        message: feedbackMessage
      });
    }

    return res.status(201).json({
      ok: true,
      id: savedId,
      storage: storageMode,
      forwarded: true,
      provider: forwardResult.provider,
      message: feedbackMessage
    });
  } catch (err) {
    next(err);
  }
});

export default router;
