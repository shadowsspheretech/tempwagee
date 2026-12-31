/** Shared field validation for the onboarding forms. */

export const isNonEmpty = (v: string) => v.trim().length > 0;

/** Indian mobile numbers: 10 digits starting 6-9, ignoring spaces and +91. */
export const normalisePhone = (v: string) => v.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');

export const isValidPhone = (v: string) => /^[6-9]\d{9}$/.test(normalisePhone(v));

export const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

export function formatPhone(v: string) {
  const d = normalisePhone(v);
  return d.length > 5 ? `${d.slice(0, 5)} ${d.slice(5)}` : d;
}
