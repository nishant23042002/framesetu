"use client";

import { useEffect } from "react";

/**
 * Page motion, started after the page has loaded. Two things:
 *
 * 1. Reveal: one fade-and-rise per block. Blocks remain visible without JavaScript and with reduced
 *    motion. Web Animations do not change React-owned HTML attributes, so streamed blocks can hydrate
 *    after this component without a server/client attribute mismatch.
 * 2. Smooth scroll: Lenis, on large screens with a mouse only (hover, fine pointer, wide, motion
 *    allowed), loaded late. Phones and tablets keep their own scrolling.
 */
export function MotionInit() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let observer: IntersectionObserver | undefined;
    let additions: MutationObserver | undefined;
    let lenisStop: (() => void) | undefined;
    let cancelled = false;
    const held = new Map<Element, Animation[]>();

    if (!reduced && "IntersectionObserver" in window) {
      const registered = new WeakSet<HTMLElement>();
      const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
      // Each block gets its animation up front, held at its first frame (invisible), and the observer only
      // presses play. Starting an animation late made a block show for a moment and then jump to
      // invisible before fading in, which read as a flash while scrolling on a phone.
      const hold = (element: HTMLElement) => {
        const targets =
          element.dataset.reveal === "stagger"
            ? Array.from(element.querySelectorAll<HTMLElement>(":scope > li"))
            : [element];
        const animations = targets.map((target, index) => {
          const a = target.animate(
            [
              { opacity: 0, transform: "translateY(26px)" },
              { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: 760, delay: Math.min(index, 5) * 70, easing: EASE, fill: "both" },
          );
          a.pause();
          // Once it has played, let go of it: a held transform would trap fixed children inside the block.
          a.onfinish = () => a.cancel();
          return a;
        });
        held.set(element, animations);
      };
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            observer?.unobserve(entry.target);
            held.get(entry.target)?.forEach((a) => a.play());
            held.delete(entry.target);
          }
        },
        // Start a little before the block is on screen, so it is already rising as it arrives.
        { rootMargin: "0px 0px 6% 0px" },
      );
      const register = (el: HTMLElement) => {
        if (registered.has(el)) return;
        registered.add(el);
        // Keep the first screen visible; it must never disappear after first paint.
        if (el.getBoundingClientRect().top >= window.innerHeight * 0.98) {
          hold(el);
          observer?.observe(el);
        }
      };
      document.querySelectorAll<HTMLElement>("[data-reveal]").forEach(register);
      additions = new MutationObserver((records) => {
        for (const record of records) {
          for (const node of record.addedNodes) {
            if (!(node instanceof HTMLElement)) continue;
            if (node.matches("[data-reveal]")) register(node);
            node.querySelectorAll<HTMLElement>("[data-reveal]").forEach(register);
          }
        }
      });
      additions.observe(document.body, { childList: true, subtree: true });
    }

    const wide = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (min-width: 1024px) and (prefers-reduced-motion: no-preference)",
    );
    if (wide.matches) {
      const start = async () => {
        const { default: Lenis } = await import("lenis");
        if (cancelled) return;
        const lenis = new Lenis({ anchors: { offset: -88 } });
        let raf = 0;
        const loop = (time: number) => {
          lenis.raf(time);
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        lenisStop = () => {
          cancelAnimationFrame(raf);
          lenis.destroy();
        };
      };
      const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number })
        .requestIdleCallback;
      if (idle) idle(() => void start());
      else window.setTimeout(() => void start(), 800);
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      additions?.disconnect();
      // Never leave a block held invisible.
      held.forEach((list) => list.forEach((a) => a.cancel()));
      held.clear();
      lenisStop?.();
    };
  }, []);

  return null;
}
