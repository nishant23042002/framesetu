import { parsePhoneNumberFromString } from "libphonenumber-js/min";

/**
 * Mobile numbers. People type "98765 43210", "+91 98765 43210" or "09876543210"; we store and send
 * E.164 ("+919876543210"). India is the default country.
 *
 * Demo accounts (development and staging only) use numbers that cannot belong to a real person: "+91"
 * followed by "0000" and six digits. They are accepted only when `allowDemo` is true.
 */
export type PhoneResult =
  { ok: true; e164: string; isDemo: boolean } | { ok: false; reason: "empty" | "invalid" };

const DEMO_NUMBER = /^\+910000\d{6}$/;

export function isDemoPhone(e164: string): boolean {
  return DEMO_NUMBER.test(e164);
}

/** "+91 00000 00101", "0000000101" or "91 0000000101" all become "+910000000101" for the demo check. */
function toE164Candidate(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (raw.trim().startsWith("+")) return `+${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return `+91${digits.slice(-10)}`;
}

export function normalizePhone(input: string, options: { allowDemo?: boolean } = {}): PhoneResult {
  const raw = input.trim();
  if (raw === "") return { ok: false, reason: "empty" };

  const demoCandidate = toE164Candidate(raw);
  if (DEMO_NUMBER.test(demoCandidate)) {
    return options.allowDemo
      ? { ok: true, e164: demoCandidate, isDemo: true }
      : { ok: false, reason: "invalid" };
  }

  const parsed = parsePhoneNumberFromString(raw, "IN");
  if (!parsed || !parsed.isValid()) return { ok: false, reason: "invalid" };
  // This build serves Indian numbers only, and a code can only be texted to a mobile: 10 digits
  // starting 6 to 9 (the small phone-number data set used here does not tell mobiles from landlines).
  if (parsed.countryCallingCode !== "91" || !/^[6-9]\d{9}$/.test(parsed.nationalNumber)) {
    return { ok: false, reason: "invalid" };
  }
  return { ok: true, e164: parsed.number, isDemo: false };
}

/** "+919876543210" becomes "+91 ••••• ••210" for screens that confirm where a code went. */
export function maskPhone(e164: string): string {
  const digits = e164.replace(/\D/g, "");
  if (digits.length < 6) return e164;
  return `+${digits.slice(0, 2)} ••••• ••${digits.slice(-3)}`;
}

/** "someone@example.com" becomes "s•••@example.com". */
export function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  if (!name || !domain) return email;
  return `${name.slice(0, 1)}•••@${domain}`;
}
