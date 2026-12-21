import type { AboutContent } from "./schema";

/**
 * The client's Our Story copy, word for word (inputs/item-07-about-and-founders.md; prompt Appendix A).
 * Only three changes were approved by the owner on 2026-12-20: FRAMESETU in capitals where the client
 * typed "FrameSetu", surnames capitalised, and the second role split over two lines. A test
 * (tests/unit/about-copy.test.ts) compares this file with the client's text.
 * Asterisks mark the italic word of a headline.
 */
export const aboutEn: Omit<AboutContent, "founders"> & {
  founders: Omit<AboutContent["founders"], "people">;
} = {
  seo: {
    title: { en: "Our Story – Bringing Stories Together | FRAMESETU" },
    description: {
      en: "FRAMESETU began with three friends and a simple idea: help photographers and customers find each other. Meet the founders and see what we believe.",
    },
  },
  story: {
    label: { en: "Our Story" },
    headline: { en: "Bringing Stories *Together.*" },
    subline: { en: "A simple idea. Three friends. One vision." },
    paragraphs: {
      en: [
        "FRAMESETU started with a simple observation: photographers often struggle to reach the right customers, while customers find it difficult to discover the right photographers for their needs.",
        "We saw an opportunity to bring both sides together through one platform.",
        "Our goal is to make discovering and connecting with photographers easier, more accessible and more meaningful.",
      ],
    },
    background: { slotId: "about.story.background", status: "placeholder", showsPeople: false },
  },
  beginning: {
    label: { en: "The Beginning – How FRAMESETU Started" },
    headline: { en: "It Started With An *Idea.*" },
    paragraphs: {
      en: [
        "Photography is more than just capturing pictures. It is about preserving memories, emotions and special moments.",
        "We noticed a gap between talented photographers looking for opportunities and customers searching for the right photography professionals.",
        "This inspired us to create FRAMESETU – a platform designed to connect photographers with people who value their work.",
        "What started as an idea among three friends is now taking shape as a shared vision.",
      ],
    },
    candid: { slotId: "about.beginning.candid", status: "placeholder", showsPeople: true },
  },
  vision: {
    label: { en: "Our Vision" },
    headline: { en: "More Than Just A *Platform.*" },
    paragraphs: {
      en: [
        "We want to build a platform where photographers can showcase their talent and customers can discover the right creative professionals with ease.",
        "Our vision is to create meaningful connections and opportunities within the photography industry.",
      ],
    },
    points: [
      { title: { en: "Discover" }, text: { en: "Find the right photography professionals." } },
      {
        title: { en: "Connect" },
        text: { en: "Make communication between customers and photographers easier." },
      },
      {
        title: { en: "Create Memories" },
        text: { en: "Help people find the right professionals to capture their important moments." },
      },
    ],
  },
  founders: {
    label: { en: "Meet The Founders" },
    headline: { en: "The People Behind *FRAMESETU.*" },
    subline: { en: "Three friends. Different perspectives. One shared vision." },
    closingLine: { en: "Three Different Strengths. *One Shared Vision.*" },
    groupPhoto: { slotId: "about.founders.group", status: "placeholder", showsPeople: true },
  },
  beliefs: {
    headline: { en: "What We *Believe*" },
    items: [
      {
        title: { en: "People First" },
        text: { en: "We believe great connections create great experiences." },
      },
      {
        title: { en: "Creativity Matters" },
        text: { en: "Every moment deserves to be captured beautifully." },
      },
      {
        title: { en: "Built Together" },
        text: { en: "We believe better opportunities come from bringing people together." },
      },
    ],
  },
};
