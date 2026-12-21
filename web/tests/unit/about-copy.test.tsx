// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AboutView, type AboutLabels } from "@/components/about/AboutView";
import { buildAboutJsonLd } from "@/lib/about/jsonld";
import { aboutContent, plain, resolveAbout, visibleFounders } from "@content/about";
import type { ResolvedFounder } from "@content/about";

const client = readFileSync(
  join(__dirname, "..", "..", "..", "inputs", "item-07-about-and-founders.md"),
  "utf8",
);
const about = resolveAbout(aboutContent, "en");
const clientLine = (s: string) => expect(client).toContain(s);

const labels: AboutLabels = {
  placeholderPhoto: "Placeholder photo",
  unconfirmed: "Unconfirmed",
  readStory: "Read story",
  portraitOf: "Portrait of {name}",
  placeholderFor: "Placeholder for {what}",
  founderNumber: "N° {n}",
  foundersList: "Founders",
  socialLinks: "Links for {name}",
  slotBackground: "the background",
  slotCandid: "the candid photograph",
  slotGroup: "the group photograph",
  slotPortrait: "the portrait of {name}",
  specBackground: "16:9",
  specCandid: "3:2",
  specGroup: "3:2",
  specPortrait: "4:5",
};

function documentFor(people: ResolvedFounder[], isProduction = false, storyHref?: (slug: string) => string) {
  return new DOMParser().parseFromString(
    renderToStaticMarkup(
      <AboutView
        about={about}
        people={visibleFounders(people, isProduction)}
        labels={labels}
        mode={{ isProduction, storyHref }}
      />,
    ),
    "text/html",
  );
}

describe("Our Story client copy", () => {
  it("keeps every client sentence, with only the approved brand capitalisation", () => {
    const parts = [
      ...about.story.paragraphs,
      ...about.beginning.paragraphs,
      ...about.vision.paragraphs,
      ...about.vision.points.flatMap((p) => [p.title, p.text]),
      ...about.beliefs.items.flatMap((p) => [p.title, p.text]),
      about.story.subline,
      about.founders.subline,
    ];
    for (const part of parts) clientLine(part.replaceAll("FRAMESETU", "FrameSetu"));
    for (const h of [
      about.story.headline,
      about.beginning.headline,
      about.vision.headline,
      about.founders.headline,
      about.beliefs.headline,
      about.founders.closingLine,
    ]) {
      clientLine(plain(h).replaceAll("FRAMESETU", "FrameSetu"));
    }
    expect(about.beginning.label).toBe("The Beginning – How FRAMESETU Started");
    expect(client).toContain("The Beginning – How FrameSetu Started");
    expect(about.seo.description).toBe(
      "FRAMESETU began with three friends and a simple idea: help photographers and customers find each other. Meet the founders and see what we believe.",
    );
    expect(about.founders.people.map((p) => p.name)).toEqual([
      "Vijay More",
      "Bharat Thakre",
      "Nishant Sapkal",
    ]);
    expect(client).toContain("Bharat thakre");
    expect(client).toContain("Nishant sapkal");
    for (const f of about.founders.people) clientLine(f.intro.replaceAll("FRAMESETU", "FrameSetu"));
    expect(about.founders.people[1]?.roleTitle).toBe("Co-Founder");
    expect(about.founders.people[1]?.roleFocus).toBe("Photography & Creator Partnerships");
    expect(client).toContain("Co-Founder | Photography & Creator Partnerships");
  });
});

describe("Our Story component fixtures", () => {
  const base = about.founders.people[0]!;
  for (const count of [1, 2, 3, 4]) {
    it(`renders ${count} founder cards from records`, () => {
      const people = Array.from({ length: count }, (_, i) => ({
        ...base,
        slug: `founder-${i}`,
        name: `Founder ${i} With A Very Long Family Name`,
        order: i,
      }));
      const doc = documentFor(people);
      expect(doc.querySelectorAll('[data-testid="founder-card"]')).toHaveLength(count);
      expect(doc.querySelectorAll("h1")).toHaveLength(1);
      expect(doc.querySelectorAll("h2")).toHaveLength(4);
      expect(doc.querySelectorAll("h3")).toHaveLength(3 + count + 3);
      expect(doc.querySelector("h3.fname")?.textContent).toBe(people[0]?.name);
    });
  }
  it("uses initials with a missing portrait, and hides unconfirmed records in production", () => {
    const people = [
      {
        ...base,
        approved: false,
        name: "A Very Long Name",
        photo: { ...base.photo, status: "placeholder" as const },
      },
    ];
    expect(documentFor(people).querySelector(".ini")?.textContent).toBe("AN");
    expect(documentFor(people).querySelector(".unconfirmed")?.textContent).toBe("Unconfirmed");
    expect(documentFor(people, true).querySelectorAll('[data-testid="founder-card"]')).toHaveLength(0);
  });
  it("offers a story only when its biography and route both exist", () => {
    const withBio = { ...base, bio: ["A supplied story."] };
    expect(documentFor([base], false, (slug) => `/about/${slug}`).querySelector(".fstory")).toBeNull();
    expect(documentFor([withBio]).querySelector(".fstory")).toBeNull();
    expect(
      documentFor([withBio], false, (slug) => `/about/${slug}`)
        .querySelector(".fstory")
        ?.getAttribute("href"),
    ).toBe("/about/vijay-more");
  });
  it("does not write the client's paragraphs inside the view component", () => {
    const source = readFileSync(
      join(__dirname, "..", "..", "src", "components", "about", "AboutView.tsx"),
      "utf8",
    );
    for (const paragraph of [...about.story.paragraphs, ...about.beginning.paragraphs]) {
      expect(source).not.toContain(paragraph);
    }
  });
  it("publishes only approved founders in structured data", () => {
    const json = buildAboutJsonLd({
      about,
      people: [{ ...base, approved: false }, about.founders.people[1]!],
      siteUrl: "https://framesetu.example",
      siteName: "FRAMESETU",
    });
    const org = json["@graph"][0] as { founder?: { name: string; jobTitle: string }[] };
    expect(org.founder).toEqual([
      {
        "@type": "Person",
        name: "Bharat Thakre",
        jobTitle: "Co-Founder, Photography & Creator Partnerships",
      },
    ]);
  });
});
