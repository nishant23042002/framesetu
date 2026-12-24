/**
 * Small, forgiving readers for what creators really type (from the first five real onboarding answers):
 * prices like "30k", "30,000/-" or "5k per day", years like "2018" or "5+ years", gear lists with slashes, and
 * Instagram handles pasted as links. Each returns a clean value, or null/empty when it cannot tell.
 */

export const PRICE_UNITS = ["per event", "per day", "per hour", "per package"] as const;
export type PriceUnit = (typeof PRICE_UNITS)[number];

/** "30k" -> 30000, "30,000/-" -> 30000, "1.5 lakh" -> 150000, "Rs 5,000 per day" -> 5000. */
export function parseAmount(text: string): number | null {
  const t = text.toLowerCase().replace(/[,₹]/g, "").replace(/\brs\.?\b|\binr\b|\/-|onwards|\bonward\b/g, " ");
  const m = /(\d+(?:\.\d+)?)\s*(k|thousand|hajar|l|lac|lakh|lakhs)?\b/.exec(t);
  if (!m) return null;
  const n = Number(m[1]);
  const unit = m[2];
  const mult = !unit ? 1 : unit === "k" || unit === "thousand" || unit === "hajar" ? 1000 : 100000;
  const out = Math.round(n * mult);
  return Number.isFinite(out) && out > 0 ? out : null;
}

/** "5k per day" -> "per day"; "par day", "daily", "per hour". Null when the text does not say. */
export function guessUnit(text: string): PriceUnit | null {
  const t = text.toLowerCase();
  if (/(per|par|a|\/)\s*day|daily|दिवस/.test(t)) return "per day";
  if (/(per|par|a|\/)\s*h(ou)?r|hourly/.test(t)) return "per hour";
  if (/package/.test(t)) return "per package";
  return null;
}

export const rupees = (n: number | null) => (n ? `Rs ${n.toLocaleString("en-IN")}` : "");

/** Years since a starting year; never negative, never absurd. */
export function yearsSince(year: string, now: number): number | null {
  const y = Number(year);
  if (!Number.isInteger(y) || y < 1980 || y > now) return null;
  return now - y;
}

/** A mobile number written any usual way becomes 10 digits, or null. */
export function mobile10(text: string): string | null {
  let d = text.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

/** True when a name field holds a phone number instead of a name. */
export function looksLikePhone(text: string): boolean {
  const digits = text.replace(/\D/g, "");
  return digits.length >= 8 && digits.length >= text.replace(/\s/g, "").length * 0.6;
}

/** "rohacha photographer" -> "Rohacha Photographer". Leaves Devanagari alone. */
export function titleCase(text: string): string {
  return text.replace(/\S+/g, (w) => (/^[a-z]/.test(w) ? w[0]!.toUpperCase() + w.slice(1) : w));
}

export function isAllLower(text: string): boolean {
  return /[a-z]/.test(text) && text === text.toLowerCase();
}

/** "Sony A7R5 / Sigma 35mm 1.4, 85mm Gmaster" -> three items. */
export function splitTags(text: string): string[] {
  return text
    .split(/[,;\n]| \/ |\s\/|\/\s/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** "@name", "instagram.com/name/" or "name" -> "name". */
export function handle(text: string): string {
  const t = text.trim().replace(/^https?:\/\/(www\.)?[^/]+\//, "").replace(/^@/, "").split(/[/?#\s]/)[0] ?? "";
  return t.replace(/[^a-zA-Z0-9._]/g, "");
}
