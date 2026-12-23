/**
 * Feature switches, one per page or feature that a later pass builds.
 * A link to a page that does not exist yet must never be visible, so the header, footer, menu and
 * tab bar only show items whose feature is on. tests/unit/nav-links.test.ts checks that every
 * visible link points at a page that exists.
 *
 * Which pass switches what on (docs/BLUEPRINT.md section 9):
 *   homeSections, ourStory, shortlist  M2a   (home page sections, /about, shortlist tray)
 *   discover                           M2b   (/discover, search, category, style and place pages)
 *   creatorSignup                      M3a   (/join and the creator area)
 *   enquiries                          M4a   (Compare, Enquire, the enquiry flow and tracking)
 *   legalPages                         M5b   (terms, privacy, cookies, trust, report, contact, faq)
 *
 * /sign-in (built in M1b) has no switch because it has no menu link: nobody needs an account to
 * browse. Later flows send people there (Join as a Creator in M3a, sending an enquiry in M4a, My
 * enquiries in M4b), and in development the home page's developer panel links to it.
 */
export const features = {
  homeSections: true,
  ourStory: true,
  shortlist: true,
  discover: false,
  creatorSignup: false,
  enquiries: false,
  legalPages: false,
} as const;

export type FeatureKey = keyof typeof features;
export type Features = Record<FeatureKey, boolean>;

/** Everything on: used by the developer-only style guide to show the complete header and footer. */
export const allFeaturesOn: Features = {
  homeSections: true,
  ourStory: true,
  shortlist: true,
  discover: true,
  creatorSignup: true,
  enquiries: true,
  legalPages: true,
};
