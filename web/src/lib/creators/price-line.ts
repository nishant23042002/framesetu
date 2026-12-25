import { parseAmount, rupees } from "@/lib/studio-parse";

/** The starting price as one line, the same on the public page and in the studio's header. Null when none was given. */
export function priceLine(price: { text?: string; unit?: string; quoteOnly?: boolean } | null | undefined): string | null {
  if (price?.quoteOnly) return "A quote for each job";
  const amount = price?.text ? parseAmount(price.text) : null;
  return amount ? `From ${rupees(amount)} ${price?.unit ?? ""}`.trim() : null;
}
