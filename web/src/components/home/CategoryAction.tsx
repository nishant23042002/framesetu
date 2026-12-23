"use client";

import type { ReactNode } from "react";
import { useExplore } from "./ExploreContext";

/** Shows one category in the inspiration feed: sets the feed's filter and scrolls down to it. */
export function CategoryAction({
  slug,
  className,
  children,
}: {
  slug: string;
  className?: string;
  children: ReactNode;
}) {
  const { setCategory } = useExplore();
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        setCategory(slug);
        document.getElementById("feed")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }}
    >
      {children}
    </button>
  );
}
