import { site } from "@/config/site";

/**
 * The words of the help and legal pages (English). Trust levels are not here: the trust page reads the same
 * messages as the home page, so the two cannot disagree.
 *
 * Terms, privacy and the cookie notice are DRAFTS. They describe what the website does today and must be
 * checked by a lawyer before launch; until then those pages say so and ask search engines not to list them.
 */
export type Block = { heading: string; text?: string[]; list?: string[] };

export type InfoPage = { title: string; intro: string; description: string; draft?: boolean; blocks: Block[] };

export type InfoSlug = "trust" | "faq" | "contact" | "report" | "terms" | "privacy" | "cookies";

export const LEGAL_UPDATED = "25 December 2026";

export const infoPages: Record<InfoSlug, InfoPage> = {
  trust: {
    title: "Trust and verification",
    intro: "What the badge on a creator's page means, what we check, and what we do when something is wrong.",
    description: "How FRAMESETU checks creators, what Listed and Verified mean, and how to report a problem.",
    blocks: [
      {
        heading: "What a badge does not mean",
        text: [
          "A badge says what we checked on the date of the check. It is not a promise about how a job will go, and it is not insurance. Agree the date, the price and what you will receive with the creator, in writing.",
        ],
      },
      {
        heading: "When something is wrong",
        text: [
          "Every creator page has a Report this page button, and every photo has its own. Reports go to the FRAMESETU team, not to the creator. We can hide a photo, pause a page or remove a creator.",
        ],
      },
    ],
  },
  faq: {
    title: "Questions and answers",
    intro: "Short answers about finding a creator and about being listed.",
    description: "Answers about finding photographers, film makers, makeup artists and salons on FRAMESETU.",
    blocks: [
      {
        heading: "Do I pay FRAMESETU as a customer?",
        text: [
          "No. Looking, saving and reporting are free, and the website takes no money from customers. The price of a job is agreed between you and the creator.",
        ],
      },
      {
        heading: "Do I need an account?",
        text: ["No. You can browse and save creators without one. An account is needed to join as a creator."],
      },
      {
        heading: "How do I contact a creator?",
        text: [
          "Enquiries open soon. Until then, save the creators you like with the bookmark on their card, and write to us if you need help finding someone.",
        ],
      },
      {
        heading: "What does Verified mean?",
        text: [
          "The team has checked who the creator is and that the work is theirs. Listed means the team approved the page. The Trust and verification page lists every check.",
        ],
      },
      {
        heading: "Where are your creators?",
        text: ["We start with Raigad and the towns around it. Each creator's page names the places they work in."],
      },
      {
        heading: "How do I get listed?",
        text: [
          "Apply on the Join as a Creator page. The team reviews your application. After approval you build your page in the creator studio, and it goes on the website once your subscription is active.",
        ],
      },
      {
        heading: "A photo of me, or my photo, is on the website. What can I do?",
        text: ["Open the photo and choose Report this photo, or use the Report and takedown page."],
      },
    ],
  },
  contact: {
    title: "Contact us",
    intro: "Call or write to the FRAMESETU team.",
    description: `Contact FRAMESETU by phone on ${site.phone} or by email.`,
    blocks: [],
  },
  report: {
    title: "Report and takedown",
    intro: "Tell us about a page or photo that is wrong, not allowed or not the creator's own work. You do not need an account.",
    description: "Report a page or photo on FRAMESETU.",
    blocks: [
      {
        heading: "To report one photo",
        text: ["Open it on the creator's page and choose Report this photo. That tells us exactly which one you mean."],
      },
      {
        heading: "What happens next",
        text: [
          "We aim to look at every report within 2 working days. The creator does not see who sent it. If you gave a phone number or email, we may use it to ask about this report.",
        ],
      },
    ],
  },
  terms: {
    title: "Terms of use",
    intro: "The rules for using this website.",
    description: "The terms for using the FRAMESETU website.",
    draft: true,
    blocks: [
      {
        heading: "What FRAMESETU is",
        text: [
          "FRAMESETU lists photographers, film makers, makeup artists and salons so that people can find them and send an enquiry. Creators are independent businesses. They are not our employees or agents.",
        ],
      },
      {
        heading: "Agreements and money",
        text: [
          "The price, date, work and payment for a job are agreed between you and the creator. The website takes no payment from customers and is not a party to that agreement.",
        ],
      },
      {
        heading: "Using the website",
        list: [
          "Give correct details about yourself.",
          "Do not copy creators' photos, videos or text without their permission.",
          "Do not send false reports or enquiries, or try to break or overload the website.",
        ],
      },
      {
        heading: "If you are a creator",
        list: [
          "Put up only work that is yours, or that you have permission to show.",
          "Have the permission of the people who appear in your pictures and videos, and of a parent for any child.",
          "Keep your prices, areas and details correct.",
          "A subscription keeps your page on the website. The amount and what it covers are shown before you pay.",
          "We may hide content, pause a page or remove a creator who breaks these terms or misleads customers.",
        ],
      },
      {
        heading: "Changes and contact",
        text: [
          `We may change these terms and will change the date above when we do. Questions: ${site.email} or ${site.phone}.`,
          "The registered business name, address, governing law and grievance officer will be added before launch.",
        ],
      },
    ],
  },
  privacy: {
    title: "Privacy",
    intro: "What we keep about you, why, and what you can ask for.",
    description: "How FRAMESETU uses personal information.",
    draft: true,
    blocks: [
      {
        heading: "When you only look",
        text: [
          "You need no account. Your saved creators and your light or dark choice stay in your own browser. We use no advertising or third-party tracking tools.",
        ],
      },
      {
        heading: "What we keep when you give it to us",
        list: [
          "Signing in: your mobile number, and your email address if you give it.",
          "Applying as a creator: your name, business details, contact details, the work you do, your places, prices, pictures and links.",
          "Reporting: what you write, and your phone or email if you add it.",
          "Protecting the website: a scrambled form of your network address, to limit repeated requests.",
        ],
      },
      {
        heading: "What others can see",
        text: [
          "A creator's page shows what the creator chose to publish. A creator's sign-in number, email address and application papers are not shown on it. The team can see what is needed to review applications and reports.",
        ],
      },
      {
        heading: "Videos from other services",
        text: [
          "A YouTube or Vimeo video loads only when you press play, and then that service's own privacy rules apply. Instagram opens on Instagram.",
        ],
      },
      {
        heading: "Your choices",
        text: [
          `You can ask to see, correct or delete what we hold about you by writing to ${site.email}.`,
          "How long each kind of record is kept, the companies that host the website for us and the grievance officer will be added before launch.",
        ],
      },
    ],
  },
  cookies: {
    title: "Cookie notice",
    intro: "The website uses only what it needs to work. There are no advertising or tracking cookies.",
    description: "The cookies and browser storage FRAMESETU uses.",
    draft: true,
    blocks: [
      {
        heading: "Cookies, only when you sign in",
        list: [
          "Sign-in cookies keep you signed in. Scripts on the page cannot read them.",
          "One more cookie remembers when your sign-in ends.",
        ],
      },
      {
        heading: "Kept in your browser",
        list: [
          "The creators you saved.",
          "Light or dark, and how you like the style list laid out.",
          "The mobile number and email you signed in with, to fill in forms for you. Signing out removes them.",
          "A half-filled creator application, so you can carry on later.",
        ],
      },
      {
        heading: "Removing them",
        text: ["Clearing this website's data in your browser removes all of it. You will be signed out and your saved creators will be gone."],
      },
    ],
  },
};
