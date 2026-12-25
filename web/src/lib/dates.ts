/**
 * Dates as people in Maharashtra read them. Always Indian time, whatever the server's clock is set to.
 */
const ZONE = "Asia/Kolkata";

const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: ZONE });
const dateTime = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: ZONE });
const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: ZONE });

type When = string | number | Date | null | undefined;

const read = (value: When): Date | null => {
  if (value === null || value === undefined || value === "") return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const istDate = (value: When, fallback = "-"): string => {
  const d = read(value);
  return d ? date.format(d) : fallback;
};

export const istDateTime = (value: When, fallback = "-"): string => {
  const d = read(value);
  return d ? `${dateTime.format(d)} IST` : fallback;
};

export const istTime = (value: When, fallback = "-"): string => {
  const d = read(value);
  return d ? time.format(d) : fallback;
};

/** The first moment of the current month in India, as an ISO string (for "this month" totals). */
export function startOfMonthIst(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", timeZone: ZONE }).format(now);
  return new Date(`${parts.slice(0, 7)}-01T00:00:00+05:30`).toISOString();
}

/** A short code people can quote for an application: FSA- and the first 8 characters of its id. */
export const applicationRef = (id: string): string => `FSA-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
