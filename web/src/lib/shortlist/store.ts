"use client";

import { useSyncExternalStore } from "react";
import {
  SHORTLIST_STORAGE_KEY,
  parseShortlist,
  toggleItem,
  type ShortlistItem,
  type ToggleResult,
} from "./logic";

/**
 * Browser-side shortlist store. Every client piece (header counter, tab badge, save buttons, tray)
 * reads the same list through useShortlist(). The list lives in localStorage, so it survives a reload
 * and is shared between tabs; nothing is sent to a server. On the server the list is always empty,
 * so the page HTML is the same for everyone.
 */
const EMPTY: readonly ShortlistItem[] = Object.freeze([]);
let cache: readonly ShortlistItem[] = EMPTY;
let cacheKey = "";
const listeners = new Set<() => void>();

function readStored(): readonly ShortlistItem[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SHORTLIST_STORAGE_KEY);
  } catch {
    /* private mode: the list lasts for this visit only (kept in `cache`) */
    return cache;
  }
  const key = raw ?? "";
  if (key !== cacheKey) {
    cacheKey = key;
    const parsed = parseShortlist(raw);
    cache = parsed.length ? parsed : EMPTY;
  }
  return cache;
}

function emit() {
  for (const l of listeners) l();
}

function write(list: readonly ShortlistItem[]) {
  cache = list.length ? list : EMPTY;
  try {
    const raw = list.length ? JSON.stringify(list) : "";
    cacheKey = raw;
    if (raw) localStorage.setItem(SHORTLIST_STORAGE_KEY, raw);
    else localStorage.removeItem(SHORTLIST_STORAGE_KEY);
  } catch {
    /* ignore: see readStored */
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === SHORTLIST_STORAGE_KEY || e.key === null) {
      readStored();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useShortlist(): readonly ShortlistItem[] {
  return useSyncExternalStore(subscribe, readStored, () => EMPTY);
}

export function toggleShortlist(item: ShortlistItem): ToggleResult["outcome"] {
  const result = toggleItem(readStored(), item);
  if (result.outcome !== "full") write(result.list);
  notify(result.outcome === "full" ? "full" : result.outcome === "added" ? "added" : "removed", item.name);
  return result.outcome;
}

export function removeFromShortlist(id: string) {
  write(readStored().filter((i) => i.id !== id));
}

export function clearShortlist() {
  write([]);
}

// ---- a short spoken and visible note after a change ("Saved", "You can shortlist up to 3") ----

export type Note = { kind: "added" | "removed" | "full"; name: string; at: number };
let note: Note | null = null;
const noteListeners = new Set<() => void>();

function notify(kind: Note["kind"], name: string) {
  note = { kind, name, at: Date.now() };
  for (const l of noteListeners) l();
}

export function useShortlistNote(): Note | null {
  return useSyncExternalStore(
    (l) => {
      noteListeners.add(l);
      return () => noteListeners.delete(l);
    },
    () => note,
    () => null,
  );
}

export function clearNote() {
  note = null;
  for (const l of noteListeners) l();
}
