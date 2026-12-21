/**
 * The shortlist: up to three creators, kept in this browser only (no login). Pure rules here, so they
 * can be tested; the browser storage and the React hook are in store.ts.
 */
export const MAX_SHORTLIST = 3;
export const SHORTLIST_STORAGE_KEY = "fs-shortlist";

/** What is kept for each saved creator: enough to draw the tray without asking the database. */
export type ShortlistItem = { id: string; name: string; art: string };

export type ToggleResult = { list: ShortlistItem[]; outcome: "added" | "removed" | "full" };

/** Reads what was stored. Anything that is not a clean list of up to three items is ignored. */
export function parseShortlist(raw: string | null): ShortlistItem[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const items: ShortlistItem[] = [];
    for (const entry of data) {
      if (
        entry &&
        typeof entry === "object" &&
        typeof (entry as ShortlistItem).id === "string" &&
        typeof (entry as ShortlistItem).name === "string" &&
        typeof (entry as ShortlistItem).art === "string" &&
        !items.some((i) => i.id === (entry as ShortlistItem).id)
      ) {
        const { id, name, art } = entry as ShortlistItem;
        items.push({ id, name: name.slice(0, 120), art: art.slice(0, 2000) });
      }
    }
    return items.slice(0, MAX_SHORTLIST);
  } catch {
    return [];
  }
}

export function toggleItem(list: readonly ShortlistItem[], item: ShortlistItem): ToggleResult {
  if (list.some((i) => i.id === item.id)) {
    return { list: list.filter((i) => i.id !== item.id), outcome: "removed" };
  }
  if (list.length >= MAX_SHORTLIST) return { list: list.slice(), outcome: "full" };
  return { list: [...list, item], outcome: "added" };
}
