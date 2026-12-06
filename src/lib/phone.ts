const UZ_PREFIX = "+998 ";
const UZ_COUNTRY_CODE = "998";
const UZ_LOCAL_DIGITS = 9;

/**
 * Formats user input or an existing phone string into `+998 XX XXX XX XX`
 * for display while supporting typing, backspacing, and pasting.
 */
export function formatUzPhoneInput(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith(UZ_COUNTRY_CODE)) {
    digits = digits.slice(UZ_COUNTRY_CODE.length);
  }
  digits = digits.slice(0, UZ_LOCAL_DIGITS);

  let formatted = UZ_PREFIX;
  if (digits.length > 0) formatted += digits.slice(0, 2);
  if (digits.length > 2) formatted += " " + digits.slice(2, 5);
  if (digits.length > 5) formatted += " " + digits.slice(5, 7);
  if (digits.length > 7) formatted += " " + digits.slice(7, 9);
  return formatted;
}

/**
 * Extracts only numeric digits from a phone string.
 */
export function extractPhoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}

/**
 * Validates that an Uzbekistan phone number has all 9 local digits after `+998`.
 */
export function isCompleteUzPhone(value: string): boolean {
  const digits = extractPhoneDigits(value);
  return digits.startsWith(UZ_COUNTRY_CODE) && digits.length === UZ_COUNTRY_CODE.length + UZ_LOCAL_DIGITS;
}

/**
 * Strips visual spacing/punctuation so the API receives compact E.164 format
 * (e.g. `+998970118600`, 13 chars) within the backend's 15-char limit.
 */
export function normalizePhoneForApi(value?: string | null): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  const digits = extractPhoneDigits(trimmed);
  if (!digits || digits === UZ_COUNTRY_CODE) {
    return undefined;
  }

  const compact = trimmed.startsWith("+") ? `+${digits}` : digits;
  return compact.slice(0, 15);
}
