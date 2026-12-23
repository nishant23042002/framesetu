/**
 * How each style looks, as three marks from 1 to 5: [light, contrast, warmth]. They feed the little tone bars
 * in the "all at once" layout of Discover by style. The three feel-words for each style are in
 * messages/en.json (home.styles.traits). A style that is not listed here simply shows no bars or words.
 */
export const STYLE_TONES: Record<string, [number, number, number]> = {
  cinematic: [2, 4, 3],
  traditional: [3, 3, 5],
  candid: [4, 2, 4],
  editorial: [3, 5, 2],
  minimal: [5, 1, 2],
  luxury: [2, 5, 2],
  creative: [3, 4, 3],
  natural: [4, 2, 3],
  "natural-makeup": [4, 1, 3],
  "glam-makeup": [3, 5, 4],
  "hd-bridal": [4, 3, 3],
  airbrush: [5, 2, 3],
  "traditional-bridal": [3, 4, 5],
  "minimal-bridal": [5, 1, 2],
};
