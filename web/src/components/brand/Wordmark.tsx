import { useId, type CSSProperties } from "react";
import {
  WORDMARK_BRACKET_COLOUR,
  WORDMARK_BRACKET_PATHS,
  WORDMARK_BRACKET_STROKE,
  WORDMARK_LETTER_PATHS,
  WORDMARK_VIEWBOX,
} from "./wordmark-data";
import { CRAFT_FRAMES, CRAFT_ICON_STROKE } from "./wordmark-crafts";

/**
 * The strip of the animated logo, in the wordmark's own coordinates. Everything is derived from the letters'
 * footprint (x 247 to 1364, capitals y 350 to 455, so the centre is 805.5, 402.5) and from the two corners
 * (their arms are at x 178 and 1422, y 300 and 505, each 12 thick), so nothing is placed by eye:
 *  - each craft (icon and label together) is centred on that point by its visible ink, see wordmark-crafts.ts;
 *  - the strip moves one pitch (140) per step, so the neighbouring crafts wait outside the window (the nearest
 *    ink is 8 units clear of it, where the fade has already taken it to nothing);
 *  - the window is the space between the corners' arms, 6 units clear of each, and it fades to nothing at its
 *    top and bottom fifth, so a craft slides in and out of view instead of being cut off by an edge.
 */
const FILM = {
  left: 247,
  right: 1364,
  centreY: 402.5,
  pitch: 140,
  window: { x: 188, y: 312, w: 1224, h: 181 }, // between the arms, 6 units clear of each
  fade: 0.2, // the fraction of the window's height that fades at each end
} as const;

/**
 * The wordmark (the original logo kit, assets/brand/logo-v1), inlined so it takes the theme colours:
 * letters use currentColor (set the text colour on a parent) and the corner brackets keep the kit's gold.
 * The artwork comes from the kit via scripts/build-wordmark.mjs.
 *
 * `animated` makes it a living logo (the moves are in styles/logo.css): the name types itself out letter by
 * letter while the corners draw in, and every 16 seconds the corners click like a shutter, the letters black
 * out, and a strip steps through the four crafts of the site (they come from wordmark-crafts.ts) before
 * another click brings the name back. Each letter is its own path with `--i` (its place), and the
 * letters sit in one group (`wm-letters`) so the blackout can dim them all at once. Without `animated` the
 * same markup is the plain static mark (the footer). Width: 244px in the header, 200px in the footer.
 */
export function Wordmark({
  label,
  className,
  animated = false,
}: {
  label: string;
  className?: string;
  animated?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const maskId = `wm-mask-${uid}`;
  const fadeId = `wm-fade-${uid}`;
  const flashId = `wm-flash-${uid}`;
  const clipId = `wm-clip-${uid}`;
  const glintId = `wm-glint-${uid}`;
  const accent = WORDMARK_BRACKET_COLOUR ?? "currentColor";

  return (
    <svg
      viewBox={WORDMARK_VIEWBOX}
      role="img"
      aria-label={label}
      focusable="false"
      className={className}
      data-wm={animated ? "" : undefined}
    >
      {animated ? (
        <defs>
          {/* The window the strip runs in: solid in the middle, fading to nothing at the top and bottom. */}
          <linearGradient
            id={fadeId}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1={FILM.window.y}
            x2="0"
            y2={FILM.window.y + FILM.window.h}
          >
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset={FILM.fade} stopColor="#fff" />
            <stop offset={1 - FILM.fade} stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask
            id={maskId}
            maskUnits="userSpaceOnUse"
            x={FILM.window.x}
            y={FILM.window.y}
            width={FILM.window.w}
            height={FILM.window.h}
          >
            <rect
              x={FILM.window.x}
              y={FILM.window.y}
              width={FILM.window.w}
              height={FILM.window.h}
              fill={`url(#${fadeId})`}
            />
          </mask>
          {/* The glint is cut to the letters' own shapes, so light only ever lands on the name. */}
          <clipPath id={clipId}>
            {WORDMARK_LETTER_PATHS.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </clipPath>
          <linearGradient id={glintId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#f7dca6" stopOpacity="0" />
            <stop offset="0.42" stopColor="#f7dca6" stopOpacity="0.3" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.75" />
            <stop offset="0.58" stopColor="#f2a65e" stopOpacity="0.3" />
            <stop offset="1" stopColor="#f2a65e" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={flashId}>
            <stop offset="0" stopColor="#f7dca6" stopOpacity="0.95" />
            <stop offset="0.6" stopColor="#f2a65e" stopOpacity="0.4" />
            <stop offset="1" stopColor="#f2a65e" stopOpacity="0" />
          </radialGradient>
        </defs>
      ) : null}

      <g
        stroke={WORDMARK_BRACKET_COLOUR ?? "var(--bracket)"}
        strokeWidth={WORDMARK_BRACKET_STROKE}
        strokeLinejoin="miter"
        strokeMiterlimit={10}
        fill="none"
      >
        {WORDMARK_BRACKET_PATHS.map((d, i) => (
          // pathLength lets the corners draw in; the class and data-b let them move.
          <path key={i} d={d} pathLength={1} className="wm-b" data-b={i === 0 ? "tl" : "br"} />
        ))}
      </g>

      <g className="wm-letters">
        {WORDMARK_LETTER_PATHS.map((d, i) => (
          <path
            key={i}
            fill="currentColor"
            d={d}
            className="wm-l"
            data-w={i < 5 ? "light" : "bold"}
            style={{ "--i": i } as CSSProperties}
          />
        ))}
      </g>

      {animated ? (
        <>
          <g clipPath={`url(#${clipId})`} aria-hidden="true">
            <g className="wm-glint-intro">
              <rect x="0" y="330" width="260" height="150" fill={`url(#${glintId})`} transform="skewX(-22)" />
            </g>
            <g className="wm-glint">
              <rect x="0" y="330" width="260" height="150" fill={`url(#${glintId})`} transform="skewX(-22)" />
            </g>
          </g>
          <g className="wm-film" mask={`url(#${maskId})`} aria-hidden="true">
            <g className="wm-reel">
              {CRAFT_FRAMES.map((frame, i) => (
                <g
                  key={frame.key}
                  className="wm-craft"
                  data-craft={frame.key}
                  transform={`translate(0 ${i * FILM.pitch})`}
                >
                  <g
                    transform={frame.iconTransform}
                    fill="none"
                    stroke={accent}
                    strokeWidth={CRAFT_ICON_STROKE}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    dangerouslySetInnerHTML={{ __html: frame.icon }}
                  />
                  <path d={frame.outline} fill="currentColor" />
                </g>
              ))}
            </g>
          </g>
          <ellipse
            className="wm-flash"
            cx={(FILM.left + FILM.right) / 2}
            cy={FILM.centreY}
            rx="720"
            ry="120"
            fill={`url(#${flashId})`}
            aria-hidden="true"
          />
        </>
      ) : null}
    </svg>
  );
}
