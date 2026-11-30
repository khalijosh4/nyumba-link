export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Accepts 07…, +2547… and 2547…; always returns the 254… form. */
export function normalizePhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `254${digits.slice(1)}`;
  if (digits.startsWith('254')) return digits;
  return `254${digits}`;
}

export const isValidPhone = (value) => /^254[17]\d{8}$/.test(normalizePhone(value));
export const isValidEmail = (value) => EMAIL_RE.test(String(value || '').trim());
export const isValidPassword = (value) => String(value || '').length >= 8;

export function validateRegister(form) {
  const errors = {};
  if (String(form.first_name || '').trim().length < 2) errors.first_name = 'Enter your first name.';
  if (String(form.last_name || '').trim().length < 2) errors.last_name = 'Enter your last name.';
  if (!isValidEmail(form.email)) errors.email = 'Enter a valid email address.';
  if (!isValidPhone(form.phone)) errors.phone = 'Use a valid Kenyan phone number, e.g. 0712345678.';
  if (!isValidPassword(form.password)) errors.password = 'Password must be at least 8 characters.';
  return errors;
}
