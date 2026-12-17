import { useRef, useState } from 'react';
import { DEFAULT_SITE_SETTINGS, PROFILE } from '../data/portfolioData';
import { useScrollReveal } from '../hooks/useScrollReveal';

const INITIAL_FORM = {
  name: '',
  email: '',
  phone: '',
  company: '',
  subject: '',
  message: '',
  botcheck: false
};

function normalizeSubmissionSignature(values) {
  return [values.name, values.email, values.phone, values.company, values.subject, values.message]
    .map((val) => String(val || '').trim().toLowerCase())
    .join('|');
}

export default function Contact({ onToast, profile = PROFILE, settings = DEFAULT_SITE_SETTINGS }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [copied, setCopied] = useState(false);

  const isSubmittingRef = useRef(false);
  const lastSubmittedRef = useRef({ signature: '', timestamp: 0 });

  const headerReveal = useScrollReveal();
  const infoReveal = useScrollReveal();
  const formReveal = useScrollReveal();

  const contactEmail = settings?.contactEmail || profile?.email || PROFILE.email;
  const contactPhone = settings?.contactPhone || profile?.phone || '';
  const contactLocation = settings?.contactLocation || profile?.location || PROFILE.location;
  const contactHeading = settings?.contactHeading || DEFAULT_SITE_SETTINGS.contactHeading;
  const contactSubtitle = settings?.contactSubtitle || DEFAULT_SITE_SETTINGS.contactSubtitle;
  const contactLead = settings?.contactLead || DEFAULT_SITE_SETTINGS.contactLead;
  const socials = settings?.socialLinks || profile?.socialLinks || PROFILE.socialLinks;

  const validateField = (name, value) => {
    const trimmed = String(value || '').trim();
    if (name === 'company' || name === 'phone') {
      if (!trimmed) return '';
      if (name === 'phone') {
        const digits = trimmed.replace(/\D/g, '');
        if (!/^[+\d\s().-]+$/.test(trimmed) || digits.length < 7 || digits.length > 15) {
          return 'Please enter a valid phone number (7-15 digits).';
        }
      }
      return '';
    }
    if (!trimmed) return 'This field is required.';
    if (name === 'name' && trimmed.length < 2) return 'Please enter at least 2 characters.';
    if (name === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return 'Please enter a valid email address.';
    }
    if (name === 'subject' && trimmed.length < 3) return 'Please enter a short subject (3+ characters).';
    if (name === 'message' && trimmed.length < 10) return 'Please write at least 10 characters.';
    return '';
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const nextValue = type === 'checkbox' ? checked : value;
    setForm((prev) => ({ ...prev, [name]: nextValue }));

    if (errors[name] || name === 'message') {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, nextValue) }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleCopyEmail = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(contactEmail);
      }
      setCopied(true);
      onToast('Email copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('Could not copy automatically — please copy manually.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;

    setFeedback(null);
    if (form.botcheck) return;

    const nextErrors = {
      name: validateField('name', form.name),
      email: validateField('email', form.email),
      phone: validateField('phone', form.phone),
      company: validateField('company', form.company),
      subject: validateField('subject', form.subject),
      message: validateField('message', form.message)
    };
    setErrors(nextErrors);

    const hasError = Object.values(nextErrors).some(Boolean);
    if (hasError) {
      setFeedback({ type: 'error', text: 'Please fix the highlighted fields before sending.' });
      return;
    }

    const signature = normalizeSubmissionSignature(form);
    const now = Date.now();
    if (
      lastSubmittedRef.current.signature === signature &&
      now - lastSubmittedRef.current.timestamp < 60_000
    ) {
      setFeedback({
        type: 'error',
        text: 'This enquiry was already sent. Please wait a moment or update your message before sending again.'
      });
      return;
    }

    isSubmittingRef.current = true;
    setLoading(true);

    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          company: form.company.trim(),
          subject: form.subject.trim(),
          message: form.message.trim(),
          botcheck: false
        })
      });

      const data = await response.json().catch(() => ({}));
      if (response.ok && data.ok) {
        lastSubmittedRef.current = { signature, timestamp: Date.now() };
        setFeedback({
          type: 'success',
          text: data.message || `Thank you, ${form.name.trim()}! Your enquiry has been saved.`
        });
        setForm(INITIAL_FORM);
        setErrors({});
        onToast('Enquiry submitted successfully!');
      } else {
        if (data.errors) setErrors(data.errors);
        setFeedback({
          type: 'error',
          text: data.message || 'Unable to submit your enquiry. Please check the fields and try again.'
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        text: `Unable to reach the server right now. Please check your connection or email ${contactEmail} directly.`
      });
    } finally {
      isSubmittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <section className="contact section" id="contact">
      <div className="container">
        <div ref={headerReveal.ref} className={`section-header reveal${headerReveal.isVisible ? ' is-visible' : ''}`}>
          <span className="section-eyebrow">Get In Touch</span>
          <h2 className="section-title">{contactHeading}</h2>
          <p className="section-desc">{contactSubtitle}</p>
        </div>

        <div className="contact-grid">
          <aside ref={infoReveal.ref} className={`contact-info reveal${infoReveal.isVisible ? ' is-visible' : ''}`}>
            <div className="info-card">
              <h3>Direct Channels</h3>
              <p className="info-lead">{contactLead}</p>

              <div className="contact-methods">
                <div className="method-item">
                  <div className="method-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                  </div>
                  <div className="method-body">
                    <span className="method-label">Email</span>
                    <div className="email-copy-row">
                      <a href={`mailto:${contactEmail}`} className="method-value">
                        {contactEmail}
                      </a>
                      <button type="button" className="copy-btn" onClick={handleCopyEmail}>
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                  </div>
                </div>

                {contactPhone && (
                  <div className="method-item">
                    <div className="method-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                      </svg>
                    </div>
                    <div className="method-body">
                      <span className="method-label">Phone</span>
                      <a href={`tel:${contactPhone}`} className="method-value">
                        {contactPhone}
                      </a>
                    </div>
                  </div>
                )}

                <div className="method-item">
                  <div className="method-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </div>
                  <div className="method-body">
                    <span className="method-label">Location</span>
                    <span className="method-value">{contactLocation}</span>
                  </div>
                </div>
              </div>

              <div className="social-links" aria-label="Social profiles">
                {socials?.github && (
                  <a href={socials.github} target="_blank" rel="noopener noreferrer" className="social-pill">
                    <span>GitHub</span>
                  </a>
                )}
                {socials?.linkedin && (
                  <a href={socials.linkedin} target="_blank" rel="noopener noreferrer" className="social-pill">
                    <span>LinkedIn</span>
                  </a>
                )}
                {socials?.twitter && (
                  <a href={socials.twitter} target="_blank" rel="noopener noreferrer" className="social-pill">
                    <span>X / Twitter</span>
                  </a>
                )}
                {socials?.website && (
                  <a href={socials.website} target="_blank" rel="noopener noreferrer" className="social-pill">
                    <span>Website</span>
                  </a>
                )}
              </div>
            </div>
          </aside>

          <div ref={formReveal.ref} className={`contact-form-card reveal${formReveal.isVisible ? ' is-visible' : ''}`}>
            <form id="contact-form" onSubmit={handleSubmit} noValidate>
              <input
                type="checkbox"
                name="botcheck"
                checked={form.botcheck}
                onChange={handleChange}
                className="sr-only-honeypot"
                tabIndex={-1}
                autoComplete="off"
              />

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="name">
                    Your Name <span className="req">*</span>
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="Jane Doe"
                    value={form.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={errors.name ? 'invalid' : ''}
                    autoComplete="name"
                    required
                  />
                  <span className="field-error" aria-live="polite">
                    {errors.name || ''}
                  </span>
                </div>

                <div className="form-group">
                  <label htmlFor="email">
                    Email Address <span className="req">*</span>
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="jane@company.com"
                    value={form.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={errors.email ? 'invalid' : ''}
                    autoComplete="email"
                    required
                  />
                  <span className="field-error" aria-live="polite">
                    {errors.email || ''}
                  </span>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="phone">Phone Number</label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    placeholder="+91 98765 43210 (optional)"
                    value={form.phone}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={errors.phone ? 'invalid' : ''}
                    autoComplete="tel"
                  />
                  <span className="field-error" aria-live="polite">
                    {errors.phone || ''}
                  </span>
                </div>

                <div className="form-group">
                  <label htmlFor="company">Company</label>
                  <input
                    id="company"
                    name="company"
                    type="text"
                    placeholder="Acme Inc. (optional)"
                    value={form.company}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    autoComplete="organization"
                  />
                  <span className="field-error" aria-live="polite" />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="subject">
                  Subject <span className="req">*</span>
                </label>
                <input
                  id="subject"
                  name="subject"
                  type="text"
                  placeholder="Project inquiry, collaboration, or hello"
                  value={form.subject}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={errors.subject ? 'invalid' : ''}
                  required
                />
                <span className="field-error" aria-live="polite">
                  {errors.subject || ''}
                </span>
              </div>

              <div className="form-group">
                <div className="label-row">
                  <label htmlFor="message">
                    Message <span className="req">*</span>
                  </label>
                  <span className="char-count">{form.message.length} / 1000</span>
                </div>
                <textarea
                  id="message"
                  name="message"
                  rows={5}
                  maxLength={1000}
                  placeholder="Tell me about your project timeline, goals, or question..."
                  value={form.message}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={errors.message ? 'invalid' : ''}
                  required
                />
                <span className="field-error" aria-live="polite">
                  {errors.message || ''}
                </span>
              </div>

              <div className="form-actions">
                <button type="submit" className={`btn btn-primary submit-btn${loading ? ' loading' : ''}`} disabled={loading}>
                  <span className="btn-label">{loading ? 'Sending...' : 'Send Message'}</span>
                  <span className="btn-spinner" aria-hidden="true" />
                  <svg className="btn-send-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                </button>
                <span className="api-note">Saved directly in PostgreSQL &amp; routed to Admin Inbox</span>
              </div>

              {feedback && (
                <div className={`form-feedback ${feedback.type}`} role="status" aria-live="polite">
                  {feedback.text}
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
