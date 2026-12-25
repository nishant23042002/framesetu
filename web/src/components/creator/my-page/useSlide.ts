import { useLayoutEffect, useRef, type RefObject } from "react";

/** When a list is reordered, each item glides from where it was to where it is now, so the eye can follow it. */
export function useSlide(listRef: RefObject<HTMLElement | null>, key: string, skipRef?: RefObject<boolean>) {
  const spots = useRef(new Map<string, { top: number; left: number }>());
  useLayoutEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || skipRef?.current;
    for (const el of Array.from(listRef.current?.querySelectorAll<HTMLElement>(":scope > [data-flip]") ?? [])) {
      const id = el.dataset.flip!;
      const now = { top: el.offsetTop, left: el.offsetLeft };
      const was = spots.current.get(id);
      if (!still && was !== undefined && (was.top !== now.top || was.left !== now.left))
        el.animate([{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` }, { transform: "none" }], {
          duration: 280,
          easing: "cubic-bezier(0.32, 0.72, 0, 1)",
        });
      spots.current.set(id, now);
    }
    if (skipRef) skipRef.current = false;
  }, [listRef, key, skipRef]);
}
