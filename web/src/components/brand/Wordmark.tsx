import {
  WORDMARK_BRACKET_PATHS,
  WORDMARK_BRACKET_STROKE,
  WORDMARK_LETTER_PATHS,
  WORDMARK_VIEWBOX,
} from "./wordmark-data";

/**
 * The finished Maison wordmark, inlined so it takes the theme colours: letters use currentColor
 * (set the text colour on a parent) and the corner brackets use the --bracket token (steel on
 * light, platinum on dark). The artwork comes from assets/brand/logo via scripts/build-wordmark.mjs.
 * Width: about 190px on desktop, 148px on phones, 200px in the footer; below 120px use the mark.
 */
export function Wordmark({ label, className }: { label: string; className?: string }) {
  return (
    <svg viewBox={WORDMARK_VIEWBOX} role="img" aria-label={label} focusable="false" className={className}>
      <g
        stroke="var(--bracket)"
        strokeWidth={WORDMARK_BRACKET_STROKE}
        strokeLinejoin="miter"
        strokeMiterlimit={10}
        fill="none"
      >
        {WORDMARK_BRACKET_PATHS.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      {WORDMARK_LETTER_PATHS.map((d, i) => (
        <path key={i} fill="currentColor" d={d} />
      ))}
    </svg>
  );
}
