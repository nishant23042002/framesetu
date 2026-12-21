/**
 * How many prebuilt home pages exist (src/app/[lang]/h/[variant]). The proxy sends every visit to "/"
 * to one of them at random, so the first style card differs from visit to visit while each page is
 * still prerendered. One per style card in the seed (14 styles), so each style is first once.
 */
export const HOME_VARIANTS = 14;
