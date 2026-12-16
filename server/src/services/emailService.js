import nodemailer from 'nodemailer';
import { escapeHtml } from '../utils/validators.js';

function getSmtpEnv() {
  const host = process.env.SMTP_HOST?.trim() || '';
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = String(process.env.SMTP_SECURE || '').toLowerCase() === 'true' || port === 465;
  const user = process.env.SMTP_USER?.trim() || '';
  const pass = process.env.SMTP_PASS?.trim() || '';
  const fromEmail = process.env.SMTP_FROM_EMAIL?.trim() || user;
  const fromName = process.env.SMTP_FROM_NAME?.trim() || 'Portfolio Admin';

  return { host, port, secure, user, pass, fromEmail, fromName };
}

export function getEmailConfigStatus() {
  const { host, port, secure, user, pass, fromEmail, fromName } = getSmtpEnv();
  const missingVars = [];
  if (!host) missingVars.push('SMTP_HOST');
  if (!user) missingVars.push('SMTP_USER');
  if (!pass) missingVars.push('SMTP_PASS');

  const hasPlaceholder =
    user === 'your.email@gmail.com' ||
    pass === 'your_app_password' ||
    host === 'smtp.example.com';

  const configured = missingVars.length === 0 && !hasPlaceholder;

  return {
    configured,
    provider: 'smtp',
    host: configured ? host : host || '',
    port,
    secure,
    fromEmail: configured ? fromEmail : '',
    fromName,
    missingVars: hasPlaceholder ? ['SMTP_HOST / SMTP_USER / SMTP_PASS (currently placeholder values)'] : missingVars
  };
}

function createTransporter() {
  const { host, port, secure, user, pass } = getSmtpEnv();
  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });
}

export async function verifySmtpConnection() {
  const status = getEmailConfigStatus();
  if (!status.configured) {
    return {
      ok: false,
      message: `SMTP is not configured. Missing: ${status.missingVars.join(', ')}`
    };
  }

  try {
    const transporter = createTransporter();
    await transporter.verify();
    return { ok: true, message: `Connected to ${status.host}:${status.port}` };
  } catch (err) {
    return { ok: false, message: err.message || 'SMTP verification failed.' };
  }
}

export function buildReplyHtmlTemplate({ toName, bodyText, originalInquiry, signature, portfolioTitle }) {
  const safeName = escapeHtml(toName || 'there');
  const safeTitle = escapeHtml(portfolioTitle || 'Portfolio');
  const paragraphs = String(bodyText || '')
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px;line-height:1.65;color:#1e293b;font-size:15px;">${escapeHtml(p).replace(/\n/g, '<br/>')}</p>`)
    .join('');

  const safeSignature = signature
    ? `<div style="margin-top:24px;padding-top:16px;border-top:1px solid #e2e8f0;color:#475569;font-size:14px;line-height:1.6;">${escapeHtml(signature).replace(/\n/g, '<br/>')}</div>`
    : '';

  const quotedSection = originalInquiry
    ? `<div style="margin-top:28px;padding:16px;background:#f8fafc;border-left:3px solid #0284c7;border-radius:6px;">
         <div style="font-size:12px;font-weight:600;color:#64748b;margin-bottom:6px;">Original Inquiry &bull; ${escapeHtml(originalInquiry.subject)}</div>
         <div style="font-size:13px;color:#475569;line-height:1.55;">${escapeHtml(originalInquiry.message).replace(/\n/g, '<br/>')}</div>
       </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:24px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
    <div style="background:linear-gradient(135deg,#0284c7 0%,#4f46e5 100%);padding:20px 28px;color:#ffffff;">
      <div style="font-size:18px;font-weight:700;letter-spacing:-0.01em;">${safeTitle}</div>
    </div>
    <div style="padding:28px;">
      <p style="margin:0 0 16px;font-size:15px;color:#0f172a;">Hi ${safeName},</p>
      ${paragraphs}
      ${safeSignature}
      ${quotedSection}
    </div>
    <div style="padding:14px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
      Sent directly from ${safeTitle} Admin Console
    </div>
  </div>
</body>
</html>`;
}

export async function sendClientReplyEmail({
  toEmail,
  toName,
  subject,
  bodyText,
  originalInquiry,
  signature,
  portfolioTitle
}) {
  const status = getEmailConfigStatus();
  const bodyHtml = buildReplyHtmlTemplate({
    toName,
    bodyText,
    originalInquiry,
    signature,
    portfolioTitle
  });

  if (!status.configured) {
    return {
      ok: false,
      configured: false,
      provider: 'smtp',
      bodyHtml,
      error: `Email provider is not configured on the server. Missing environment variables: ${status.missingVars.join(', ')}`
    };
  }

  const { fromEmail, fromName } = getSmtpEnv();
  const transporter = createTransporter();

  const textVersion = [
    `Hi ${toName || 'there'},`,
    '',
    bodyText,
    '',
    signature || '',
    originalInquiry ? `\n--- Original Inquiry (${originalInquiry.subject}) ---\n${originalInquiry.message}` : ''
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const info = await transporter.sendMail({
      from: `"${fromName.replace(/"/g, '')}" <${fromEmail}>`,
      to: toName ? `"${toName.replace(/"/g, '')}" <${toEmail}>` : toEmail,
      replyTo: fromEmail,
      subject,
      text: textVersion,
      html: bodyHtml
    });

    return {
      ok: true,
      configured: true,
      provider: 'smtp',
      messageId: info.messageId || '',
      bodyHtml
    };
  } catch (err) {
    return {
      ok: false,
      configured: true,
      provider: 'smtp',
      bodyHtml,
      error: err.message || 'SMTP delivery failed.'
    };
  }
}

export async function sendAdminInquiryAlert({ inquiry, recipientEmail }) {
  const status = getEmailConfigStatus();
  if (!status.configured || !recipientEmail) {
    return { attempted: false, ok: false, provider: 'none' };
  }

  const { fromEmail, fromName } = getSmtpEnv();
  const transporter = createTransporter();

  try {
    const info = await transporter.sendMail({
      from: `"${fromName.replace(/"/g, '')}" <${fromEmail}>`,
      to: recipientEmail,
      replyTo: inquiry.email,
      subject: `[Portfolio Inquiry] ${inquiry.subject}`,
      text: `New client inquiry from ${inquiry.name} (${inquiry.email})\nPhone: ${inquiry.phone || 'N/A'}\nCompany: ${inquiry.company || 'N/A'}\n\n${inquiry.message}`,
      html: `<div style="font-family:sans-serif;max-width:600px;padding:20px;border:1px solid #e2e8f0;border-radius:10px;">
        <h2 style="margin-top:0;color:#0f172a;">New Portfolio Inquiry</h2>
        <p><strong>Name:</strong> ${escapeHtml(inquiry.name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(inquiry.email)}</p>
        <p><strong>Phone:</strong> ${escapeHtml(inquiry.phone || 'Not provided')}</p>
        <p><strong>Company:</strong> ${escapeHtml(inquiry.company || 'Not provided')}</p>
        <p><strong>Subject:</strong> ${escapeHtml(inquiry.subject)}</p>
        <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;" />
        <p style="white-space:pre-wrap;color:#334155;">${escapeHtml(inquiry.message)}</p>
      </div>`
    });
    return { attempted: true, ok: true, provider: 'smtp', messageId: info.messageId };
  } catch (err) {
    return { attempted: true, ok: false, provider: 'smtp', detail: err.message };
  }
}
