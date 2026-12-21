import {
  WORDMARK_BRACKET_COLOUR,
  WORDMARK_BRACKET_PATHS,
  WORDMARK_BRACKET_STROKE,
  WORDMARK_LETTER_PATHS,
  WORDMARK_VIEWBOX,
} from "./wordmark-data";

/**
 * The finished wordmark (the original logo kit, assets/brand/logo-v1), inlined so it takes the theme
 * colours: letters use currentColor (set the text colour on a parent) and the corner brackets keep the
 * kit's gold (or the --bracket token when the kit gives none). The artwork comes from the kit via
 * scripts/build-wordmark.mjs.
 * Width: about 190px on desktop, 148px on phones, 200px in the footer; below 120px use the mark.
 */
export function Wordmark({ label, className }: { label: string; className?: string }) {
  return (
    <svg viewBox={WORDMARK_VIEWBOX} role="img" aria-label={label} focusable="false" className={className}>
      <g
        stroke={WORDMARK_BRACKET_COLOUR ?? "var(--bracket)"}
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
