/**
 * The steps of the booking preview on the home page (How it works). FRAMESETU is a place to book services,
 * not only to ask about them: a visitor picks a service, chooses when and where, and confirms. Each service
 * type is a short run of steps, so a visitor answers a few related things at a time. The words are plain
 * English here because this is a preview; when the real booking flow is built (M4a, feature switch
 * `bookings`) these move to messages/en.json with the rest of the copy. The package names are generic
 * stand-ins: the real packages and prices come from each creator's own listing.
 */

export type FieldKind = "choice" | "multi" | "text" | "date" | "tel" | "town";

export type BookingField = {
  id: string;
  label: string;
  kind: FieldKind;
  options?: string[];
  placeholder?: string;
  /** Short help under the question. */
  hint?: string;
  optional?: boolean;
};

export type BookingStep = { title: string; lead: string; fields: BookingField[] };

export type BookingFlow = {
  id: "wedding" | "bridal" | "salon";
  /** One line under the type's name on its card. */
  tag: string;
  steps: BookingStep[];
};

export const FLOWS: BookingFlow[] = [
  {
    id: "wedding",
    tag: "Photos and films for your day",
    steps: [
      {
        title: "What and when",
        lead: "Tell us what you are celebrating and the day you need us.",
        fields: [
          {
            id: "event",
            label: "Occasion",
            kind: "choice",
            options: [
              "Wedding",
              "Pre-wedding shoot",
              "Engagement",
              "Reception",
              "Haldi or Sangeet",
              "Something else",
            ],
          },
          { id: "date", label: "Date", kind: "date" },
          {
            id: "time",
            label: "Start time",
            kind: "choice",
            options: ["Morning", "Afternoon", "Evening", "Full day"],
          },
        ],
      },
      {
        title: "Where",
        lead: "Pick your town. The creator comes to you.",
        fields: [
          { id: "town", label: "Town", kind: "town" },
          {
            id: "venue",
            label: "Venue or area",
            kind: "text",
            optional: true,
            placeholder: "Hall, resort or area",
          },
        ],
      },
      {
        title: "Choose your package",
        lead: "What do you want to take home? Prices come from the creator's own packages.",
        fields: [
          {
            id: "package",
            label: "Package",
            kind: "choice",
            options: ["Photos", "Photos and film", "Full coverage with album"],
          },
          {
            id: "extras",
            label: "Add-ons",
            kind: "multi",
            optional: true,
            options: ["Drone shots", "Reels", "An extra hour"],
          },
          {
            id: "style",
            label: "A style you like",
            kind: "choice",
            optional: true,
            options: ["Candid", "Cinematic", "Traditional", "Editorial", "Not sure"],
          },
        ],
      },
    ],
  },
  {
    id: "bridal",
    tag: "Makeup for the bride or the family",
    steps: [
      {
        title: "What and when",
        lead: "What is the makeup for, and when should the artist start?",
        fields: [
          {
            id: "occasion",
            label: "Occasion",
            kind: "choice",
            options: [
              "Wedding day",
              "Engagement",
              "Reception",
              "Sangeet or Mehendi",
              "Photoshoot",
              "Something else",
            ],
          },
          { id: "date", label: "Date", kind: "date" },
          {
            id: "time",
            label: "Start time",
            kind: "choice",
            options: ["Early morning", "Morning", "Afternoon", "Evening"],
          },
        ],
      },
      {
        title: "Where",
        lead: "Where will you get ready?",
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
        title: "Choose your package",
        lead: "Pick who is getting ready and the look you want.",
        fields: [
          {
            id: "package",
            label: "Package",
            kind: "choice",
            options: ["Bride only", "Bride and hair", "Bride and family"],
          },
          {
            id: "look",
            label: "Makeup style",
            kind: "choice",
            options: ["HD makeup", "Airbrush", "Traditional bridal", "Minimal bridal", "Not sure"],
          },
          {
            id: "extras",
            label: "Add-ons",
            kind: "multi",
            optional: true,
            options: ["Saree draping", "A trial session"],
          },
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
        title: "When",
        lead: "Pick a day and a time that suit you.",
        fields: [
          { id: "date", label: "Day", kind: "date" },
          { id: "time", label: "Time of day", kind: "choice", options: ["Morning", "Afternoon", "Evening"] },
        ],
      },
      {
        title: "Where",
        lead: "At the salon, or at your door?",
        fields: [
          { id: "where", label: "Where?", kind: "choice", options: ["At the salon", "At my home"] },
          { id: "town", label: "Town", kind: "town" },
          {
            id: "notes",
            label: "Anything we should know?",
            kind: "text",
            optional: true,
            placeholder: "Allergies, references…",
          },
        ],
      },
    ],
  },
];

export const CONTACT_STEP: BookingStep = {
  title: "How can they reach you?",
  lead: "Shared only with the creator you book, and only once they confirm.",
  fields: [
    { id: "name", label: "Your name", kind: "text", placeholder: "Full name" },
    {
      id: "mobile",
      label: "Mobile number",
      kind: "tel",
      placeholder: "10-digit number",
      hint: "We confirm it with a one-time code.",
    },
  ],
};
