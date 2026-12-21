"use client";

import { BookmarkIcon } from "@/components/ui/icons";
import { toggleShortlist, useShortlist } from "@/lib/shortlist/store";

/**
 * Round save button over a tile or creator card: adds the creator to the shortlist (at most three) or
 * removes them. `saveLabel` and `removeLabel` already contain the creator's name.
 */
export function SaveButton({
  creator,
  saveLabel,
  removeLabel,
  className = "save",
}: {
  creator: { id: string; name: string; art: string };
  saveLabel: string;
  removeLabel: string;
  className?: string;
}) {
  const list = useShortlist();
  const saved = list.some((i) => i.id === creator.id);
  return (
    <button
      type="button"
      className={className}
      aria-pressed={saved}
      aria-label={saved ? removeLabel : saveLabel}
      onClick={() => toggleShortlist({ id: creator.id, name: creator.name, art: creator.art })}
    >
      <BookmarkIcon />
    </button>
  );
}
