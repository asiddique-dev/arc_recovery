/** Pakistani mobile numbers: 03XXXXXXXXX or +923XXXXXXXXX. */
const PK_MOBILE = /^(?:\+92|0092|0)3\d{9}$/;

export function normalizePhone(input: string): string {
  return input.replace(/[\s-]/g, '');
}

export function isValidPkMobile(input: string): boolean {
  return PK_MOBILE.test(normalizePhone(input));
}

/** 03001234567 → 0300-1234567 */
export function formatPhone(input: string): string {
  const digits = normalizePhone(input).replace(/^(\+92|0092)/, '0');
  if (/^03\d{9}$/.test(digits)) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  return input;
}
