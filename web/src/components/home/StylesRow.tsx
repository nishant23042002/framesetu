"use client";

import Link from "next/link";
import { useState } from "react";
import { Chip } from "@/components/ui/Chip";

export type StyleCardData = {
  slug: string;
  name: string;
  family: "photo" | "beauty";
  art: string;
  href?: string;
};

/**
 * "Discover by style": a swipe row of style cards with a switch between the two families. A card links
 * to its browse page only when that page exists (the discover switch is on); otherwise it previews
 * the matching card in the hero deck.
 */
export function StylesRow({
  styles,
  copy,
}: {
  styles: StyleCardData[];
  copy: {
    families: string;
    photo: string;
    beauty: string;
    explore: string;
    preview: string;
    previewCaption: string;
  };
}) {
  const hasPhoto = styles.some((s) => s.family === "photo");
  const hasBeauty = styles.some((s) => s.family === "beauty");
  const [family, setFamily] = useState<"photo" | "beauty">(hasPhoto ? "photo" : "beauty");
  const shown = styles.filter((s) => s.family === family);

  return (
    <>
      {hasPhoto && hasBeauty ? (
        <div className="chips" role="group" aria-label={copy.families} style={{ marginBottom: 20 }}>
          <Chip pressed={family === "photo"} onClick={() => setFamily("photo")}>
            {copy.photo}
          </Chip>
          <Chip pressed={family === "beauty"} onClick={() => setFamily("beauty")}>
            {copy.beauty}
          </Chip>
        </div>
      ) : null}
      <ul className="srow" tabIndex={0} aria-label={copy.families}>
        {shown.map((s) => (
          <li key={s.slug} className="scard frame" style={{ background: s.art }}>
            {s.href ? (
              <Link
                className="absolute inset-0 z-[2]"
                href={s.href}
                aria-label={`${s.name}. ${copy.explore}`}
              />
            ) : (
              <button
                type="button"
                className="absolute inset-0 z-[2] cursor-pointer"
                aria-label={copy.preview.replace("{name}", s.name)}
                onClick={() => {
                  window.dispatchEvent(new CustomEvent("framesetu:style-preview", { detail: s.slug }));
                  document.getElementById("top")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              />
            )}
            <div className="tcap">
              <span className="nm">{s.name}</span>
              {s.href ? copy.explore : copy.previewCaption}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
