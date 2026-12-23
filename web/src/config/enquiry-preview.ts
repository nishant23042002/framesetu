/**
 * The steps of the enquiry preview on the home page (How it works). FRAMESETU is an enquiry marketplace for
 * now: a visitor picks a kind of service (the same four as the site's categories, never a single occasion such as weddings), says when, where and roughly what they can spend, and the enquiry goes to
 * the creator they chose, who then contacts them directly. Each service type is a short run of steps, so a
 * visitor answers a few related things at a time. The words are plain English here because this is a
 * preview; when the real enquiry form is built (M4a, feature switch `enquiries`) these move to
 * messages/en.json with the rest of the copy.
 */

export type FieldKind = "choice" | "multi" | "text" | "textarea" | "date" | "tel" | "town";

export type EnquiryField = {
  id: string;
  label: string;
  kind: FieldKind;
  options?: string[];
  placeholder?: string;
  /** Short help under the question. */
  hint?: string;
  optional?: boolean;
};

export type EnquiryStep = { title: string; lead: string; fields: EnquiryField[] };

export type EnquiryFlow = {
  id: "photography" | "films" | "makeup" | "salon";
  /** One line under the type's name on its card. */
  tag: string;
  steps: EnquiryStep[];
};

const BUDGET = [
  "Under ₹25,000",
  "₹25,000 – ₹60,000",
  "₹60,000 – ₹1,25,000",
  "Above ₹1,25,000",
  "Not sure yet",
];

const NEEDS: EnquiryField = {
  id: "requirements",
  label: "Anything the creator should know?",
  kind: "textarea",
  optional: true,
  placeholder: "Your ideas, references, special requests…",
};

export const FLOWS: EnquiryFlow[] = [
  {
    id: "photography",
    tag: "Portraits, events, weddings and more",
    steps: [
      {
        title: "What and when",
        lead: "Tell us what the shoot is for and the day you would like.",
        fields: [
          {
            id: "occasion",
            label: "What is it for?",
            kind: "choice",
            options: [
              "Wedding",
              "Pre-wedding shoot",
              "Engagement or reception",
              "Birthday or family event",
              "Portrait or personal shoot",
              "Business or product shoot",
              "Something else",
            ],
          },
          { id: "date", label: "Preferred date", kind: "date" },
        ],
      },
      {
        title: "Where",
        lead: "Pick your town. A venue or area is optional, and you can add it when the creator calls.",
        fields: [
          { id: "town", label: "Town", kind: "town" },
          {
            id: "venue",
            label: "Venue or area",
            kind: "text",
            optional: true,
            placeholder: "Hall, studio, outdoors or area",
          },
        ],
      },
      {
        title: "Budget and needs",
        lead: "All optional. They help the creator talk to you about the right plan.",
        fields: [
          { id: "budget", label: "Rough budget", kind: "choice", optional: true, options: BUDGET },
          {
            id: "cover",
            label: "What would you like?",
            kind: "multi",
            optional: true,
            options: ["Edited photos", "Printed album", "Drone shots", "Reels or short clips"],
          },
          NEEDS,
        ],
      },
    ],
  },
  {
    id: "films",
    tag: "Wedding films, events, brands and reels",
    steps: [
      {
        title: "What and when",
        lead: "Tell us what the film is for and the day you would like.",
        fields: [
          {
            id: "occasion",
            label: "What is it for?",
            kind: "choice",
            options: [
              "Wedding film",
              "Pre-wedding film",
              "Event video",
              "Brand or business film",
              "Reel or social video",
              "Something else",
            ],
          },
          { id: "date", label: "Preferred date", kind: "date" },
        ],
      },
      {
        title: "Where",
        lead: "Pick your town. A venue or area is optional.",
        fields: [
          { id: "town", label: "Town", kind: "town" },
          {
            id: "venue",
            label: "Venue or area",
            kind: "text",
            optional: true,
            placeholder: "Hall, studio, outdoors or area",
          },
        ],
      },
      {
        title: "Budget and needs",
        lead: "All optional. They help the creator talk to you about the right plan.",
        fields: [
          { id: "budget", label: "Rough budget", kind: "choice", optional: true, options: BUDGET },
          {
            id: "cover",
            label: "What would you like?",
            kind: "multi",
            optional: true,
            options: ["Highlight film", "Full-length film", "Drone shots", "Reels or short clips"],
          },
          NEEDS,
        ],
      },
    ],
  },
  {
    id: "makeup",
    tag: "Bridal, party and everyday looks",
    steps: [
      {
        title: "What and when",
        lead: "What is the makeup for, and on which day?",
        fields: [
          {
            id: "occasion",
            label: "What is it for?",
            kind: "choice",
            options: [
              "Wedding day",
              "Engagement or reception",
              "Sangeet or Mehendi",
              "Party or event",
              "Photoshoot",
              "Everyday or casual",
              "Something else",
            ],
          },
          { id: "date", label: "Preferred date", kind: "date" },
        ],
      },
      {
        title: "Where",
        lead: "Where would you like to get ready?",
        fields: [
          {
            id: "where",
            label: "At",
            kind: "choice",
            options: ["My venue", "My home", "The artist's studio"],
          },
          { id: "town", label: "Town", kind: "town" },
        ],
      },
      {
        title: "The look and budget",
        lead: "Tell us who needs makeup and the look you want. Budget and notes are optional.",
        fields: [
          {
            id: "who",
            label: "Who needs makeup?",
            kind: "choice",
            options: ["Just me", "Me and others", "A group"],
          },
          {
            id: "look",
            label: "Makeup style",
            kind: "choice",
            options: ["Natural", "HD makeup", "Airbrush", "Party or glam", "Traditional bridal", "Not sure"],
          },
          { id: "budget", label: "Rough budget", kind: "choice", optional: true, options: BUDGET },
          NEEDS,
        ],
      },
    ],
  },
  {
    id: "salon",
    tag: "Skin, hair, nails and spa",
    steps: [
      {
        title: "What do you need?",
        lead: "Choose one or more services.",
        fields: [
          {
            id: "service",
            label: "Services",
            kind: "multi",
            options: ["Skin care", "Hair treatments", "Nail art", "Spa services"],
          },
        ],
      },
      {
        title: "When and budget",
        lead: "Pick the day you would like. The salon will agree a time with you.",
        fields: [
          { id: "date", label: "Preferred day", kind: "date" },
          { id: "budget", label: "Rough budget", kind: "choice", optional: true, options: BUDGET },
        ],
      },
      {
        title: "Where",
        lead: "At the salon, or at your door?",
        fields: [
          { id: "where", label: "Where?", kind: "choice", options: ["At the salon", "At my home"] },
          { id: "town", label: "Town", kind: "town" },
          NEEDS,
        ],
      },
    ],
  },
];

export const CONTACT_STEP: EnquiryStep = {
  title: "How can they reach you?",
  lead: "Shared only with the creator you choose, so they can call or message you.",
  fields: [
    { id: "name", label: "Your name", kind: "text", placeholder: "Full name" },
    {
      id: "mobile",
      label: "Mobile number",
      kind: "tel",
      placeholder: "10-digit number",
      hint: "The creator will call or message you on this number.",
    },
    { id: "email", label: "Email (optional)", kind: "text", optional: true, placeholder: "name@example.com" },
  ],
};
