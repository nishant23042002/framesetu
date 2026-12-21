"use client";

import { useExplore } from "./ExploreContext";

export function CategoryAction({ slug, label }: { slug: string; label: string }) {
  const { setCategory } = useExplore();
  return (
    <button
      type="button"
      className="absolute inset-0 z-[3] cursor-pointer"
      aria-label={label}
      onClick={() => {
        setCategory(slug);
        document.getElementById("feed")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }}
    />
  );
}
