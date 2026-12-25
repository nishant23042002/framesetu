/**
 * The creator subscription (owner, 2026-12-25): registration is free; a creator whose page the team approved pays
 * Rs 999 a month to be shown on the website. Amounts are in paise, like every amount in the database.
 */
export const SUBSCRIPTION = {
  amountMinor: 99_900,
  currency: "INR",
  months: 1,
  /** A reminder appears this many days before the period ends. */
  warnDays: 7,
} as const;
