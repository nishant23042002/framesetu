import type { Locale } from "@/i18n/config";

/**
 * Money is stored as an integer in minor units (paise for INR) plus a currency code, never as a
 * decimal number. These helpers convert for display. Rupees use Indian digit grouping:
 * 12500000 paise -> "₹1,25,000".
 */
export const DEFAULT_CURRENCY = "INR";

const LOCALE_TAGS: Record<Locale, string> = {
  en: "en-IN",
};

/** The Intl locale tag. Today every language formats rupees the Indian way; revisit with multi-currency (Phase 3). */
function intlTag(locale: Locale): string {
  return LOCALE_TAGS[locale];
}

export function formatMoney(
  minor: number,
  currency: string = DEFAULT_CURRENCY,
  locale: Locale = "en",
): string {
  if (!Number.isSafeInteger(minor)) {
    throw new RangeError(`Money must be a whole number of minor units, got ${minor}`);
  }
  const major = minor / 100;
  const whole = minor % 100 === 0;
  return new Intl.NumberFormat(intlTag(locale), {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(major);
}

/** "from ₹X" label helper: null price means the creator has not published one. */
export function formatFromPrice(
  minor: number | null | undefined,
  currency: string = DEFAULT_CURRENCY,
  locale: Locale = "en",
): string | null {
  return minor == null ? null : formatMoney(minor, currency, locale);
}

/**
 * Parses what a person types ("1,25,000" or "1250.50") into minor units. Returns null when it is
 * not a plain amount. Used by quote and package forms.
 */
export function parseMajorToMinor(input: string): number | null {
  const cleaned = input.trim().replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [rupees = "0", paise = ""] = cleaned.split(".");
  return Number(rupees) * 100 + Number(paise.padEnd(2, "0"));
}
