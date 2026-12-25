/**
 * Small, pure rules about how a person is shown: their initials, first name and the time-of-day greeting in India.
 */

/** "Nisha Sapkal" -> "NS", "nisha" -> "N", nothing usable -> "". */
export function initialsOf(name: string | null | undefined): string {
  const words = (name ?? "").trim().split(/\s+/).filter((w) => /^\p{L}/u.test(w));
  if (words.length === 0) return "";
  const first = [...words[0]!][0]!;
  const last = words.length > 1 ? [...words[words.length - 1]!][0]! : "";
  return `${first}${last}`.toLocaleUpperCase("en-IN");
}

export const firstNameOf = (name: string | null | undefined): string => (name ?? "").trim().split(/\s+/)[0] ?? "";

export type DayPart = "morning" | "afternoon" | "evening" | "hello";

/** The part of the day in India for a moment in time. Late night is just "hello". */
export function dayPartInIndia(at: Date): DayPart {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(at));
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 22) return "evening";
  return "hello";
}

/** A name a person typed: trimmed, single spaces, 2 to 80 characters with at least two letters. null if not usable. */
export function cleanName(input: string): string | null {
  const name = input.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if (name.length < 2 || name.length > 80) return null;
  if ((name.match(/\p{L}/gu)?.length ?? 0) < 2) return null;
  return name;
}
