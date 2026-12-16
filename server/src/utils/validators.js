export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

export function sanitizeText(value, maxLen = 2000) {
  return String(value ?? '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeUrl(rawUrl, { allowHash = true, allowRelativeUploads = true } = {}) {
  const value = String(rawUrl ?? '').trim();
  if (!value) return '';

  if (allowHash && value.startsWith('#')) {
    return /^#[a-zA-Z0-9_-]+$/.test(value) ? value : '';
  }

  if (allowRelativeUploads && value.startsWith('/uploads/')) {
    return /^\/uploads\/[a-zA-Z0-9._-]+$/.test(value) ? value : '';
  }

  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function slugify(text) {
  return String(text ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
