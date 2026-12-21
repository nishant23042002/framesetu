import type { ResolvedAbout, ResolvedFounder } from "@content/about";
import { plain } from "@content/about";

/**
 * Structured data for the Our Story page (prompt 6A.7): the site Organization with a `founder` Person for
 * each approved record (name and jobTitle only), and an AboutPage that points at it. Nothing else is
 * published: no founding date, address, employee count, award or rating (none was supplied).
 * A Person gets a `url` only when their own story page exists, and `sameAs` only from links they supplied.
 */
export function buildAboutJsonLd({
  about,
  people,
  siteUrl,
  siteName,
  storyUrl,
}: {
  about: ResolvedAbout;
  people: ResolvedFounder[];
  siteUrl: string;
  siteName: string;
  /** Address of a founder's story page, for founders who have one. */
  storyUrl?: (slug: string) => string;
}) {
  const origin = siteUrl.replace(/\/$/, "");
  const founder = people
    .filter((p) => p.approved)
    .map((p) => ({
      "@type": "Person",
      name: p.name,
      jobTitle: [p.roleTitle, p.roleFocus].filter(Boolean).join(", "),
      ...(p.bio && storyUrl ? { url: `${origin}${storyUrl(p.slug)}` } : {}),
      ...(p.links && p.links.length ? { sameAs: p.links.map((l) => l.url) } : {}),
    }));

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${origin}/#organization`,
        name: siteName,
        url: `${origin}/`,
        ...(founder.length ? { founder } : {}),
      },
      {
        "@type": "AboutPage",
        "@id": `${origin}/about#page`,
        url: `${origin}/about`,
        name: about.seo.title,
        description: about.seo.description,
        headline: plain(about.story.headline),
        mainEntity: { "@id": `${origin}/#organization` },
      },
    ],
  };
}

/** JSON for a <script type="application/ld+json"> tag, safe against a "</script>" inside a value. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
