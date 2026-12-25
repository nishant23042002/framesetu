/**
 * Creator Studio: the data and wording behind the design preview of the creator's own page (/dev/creator-studio).
 * It is built from the "Creator Portfolio Guide" PDF, which is a guide, not a final specification. Nothing here is
 * saved: the page is a design with the real layout and behaviour of editing, shown with sample content.
 * Real saving, uploads and review arrive with the creator area (M3a) and the enquiry core (E1).
 */

export type Craft = "photography" | "videography" | "makeup" | "salon";
/** Which set of package and album questions to use. A mix that includes makeup and anything else uses the photographer set. */
export type CreatorType = "photographer" | "makeup";

export const CRAFTS: { id: Craft; label: string; hint: string }[] = [
  { id: "photography", label: "Photography", hint: "Stills of people, events and products" },
  { id: "videography", label: "Videography", hint: "Films, reels and highlights" },
  { id: "makeup", label: "Makeup and hair", hint: "Makeup, hairstyling, saree draping" },
  { id: "salon", label: "Salon and parlour", hint: "Skin, hair, nails and spa" },
];
export const CRAFT_LABEL: Record<Craft, string> = {
  photography: "Photographer",
  videography: "Videographer",
  makeup: "Makeup artist",
  salon: "Salon",
};
export const TYPE_LABEL: Record<CreatorType, string> = { photographer: "Photographer", makeup: "Makeup artist" };

export function kindOf(crafts: Craft[]): CreatorType {
  return (crafts.includes("makeup") || crafts.includes("salon")) && !crafts.includes("photography") && !crafts.includes("videography")
    ? "makeup"
    : "photographer";
}
export const headline = (crafts: Craft[]) =>
  crafts.length === 0 ? "Creator" : crafts.map((c) => CRAFT_LABEL[c]).join(" and ");

const PHOTO_SERVICES = [
  "Wedding",
  "Pre-wedding",
  "Engagement",
  "Baby shower",
  "Maternity",
  "Birthday",
  "Pre-birthday",
  "Baby and kids",
  "Model or portfolio shoot",
  "Product",
  "Corporate",
  "Events",
  "Drone",
];
const FILM_SERVICES = ["Wedding film", "Pre-wedding film", "Event film", "Reels and short films", "Product film"];
const MAKEUP_SERVICES = [
  "Bridal makeup",
  "HD makeup",
  "Airbrush makeup",
  "Engagement makeup",
  "Reception makeup",
  "Party makeup",
  "Haldi makeup",
  "Mehendi makeup",
  "Maternity makeup",
  "Hairstyling",
  "Saree draping and pre-pleating",
  "Groom makeup",
];
// The first four are the services the website already lists; the rest are added by the team when they are common.
const SALON_SERVICES = [
  "Skin care",
  "Hair treatments",
  "Nail art",
  "Spa services",
  "Haircut and styling",
  "Hair colour",
  "Facial",
  "Waxing and threading",
  "Manicure and pedicure",
];
/** What you shoot or do. None is chosen for you. A creator can also type their own. */
export function servicesFor(crafts: Craft[]): string[] {
  const out: string[] = [];
  if (crafts.includes("photography")) out.push(...PHOTO_SERVICES);
  if (crafts.includes("videography")) out.push(...FILM_SERVICES);
  if (crafts.includes("makeup")) out.push(...MAKEUP_SERVICES);
  if (crafts.includes("salon")) out.push(...SALON_SERVICES);
  return Array.from(new Set(out));
}
/** How you work: the look and feel, separate from the event. */
export function stylesFor(crafts: Craft[]): string[] {
  const out: string[] = [];
  if (crafts.includes("photography") || crafts.includes("videography"))
    out.push("Candid", "Traditional", "Cinematic", "Documentary", "Fashion and editorial");
  if (crafts.includes("makeup")) out.push("Natural", "Glam", "Traditional Maharashtrian", "Minimal");
  return Array.from(new Set(out));
}
export function albumCategoriesFor(crafts: Craft[]): string[] {
  const out: string[] = [];
  if (crafts.includes("photography")) out.push("Wedding", "Pre-wedding", "Candid", "Engagement", "Baby and maternity", "Events", "Portraits", "Product");
  if (crafts.includes("videography")) out.push("Films", "Reels");
  if (crafts.includes("makeup")) out.push("Bridal", "HD makeup", "Airbrush", "Party", "Traditional", "Hairstyling");
  if (crafts.includes("salon")) out.push("Hair", "Skin", "Nails", "Spa");
  return Array.from(new Set(out));
}

/** Places a creator can serve: districts and cities, with towns where it helps. Picked from, or typed in. */
export const PLACES: Record<string, string[]> = {
  Raigad: ["Alibag", "Roha", "Pen", "Mahad", "Panvel", "Murud", "Karjat", "Khopoli", "Uran", "Shrivardhan", "Mangaon", "Kashid", "Poladpur", "Mhasla", "Tala", "Pali Sudhagad"],
  Ratnagiri: ["Ratnagiri", "Chiplun", "Khed", "Dapoli", "Guhagar", "Mandangad"],
  Mumbai: [],
  "Navi Mumbai": [],
  Thane: ["Thane", "Kalyan", "Dombivli", "Bhiwandi"],
  Palghar: ["Palghar", "Vasai", "Virar"],
  Pune: ["Pune", "Lonavala", "Mulshi", "Pimpri-Chinchwad"],
  Satara: ["Satara", "Mahabaleshwar", "Panchgani"],
  Nashik: [],
  Nagpur: [],
};
/**
 * Every place name once. A district and its main town often share a name (Ratnagiri, Thane, Palghar, Pune, Satara),
 * and lists built from this are keyed by the name, so it must not repeat. Searching a shared name selects the
 * whole district (see AreaPicker); the town is still its own choice under its district.
 */
export const ALL_PLACES = [...new Set(Object.entries(PLACES).flatMap(([d, towns]) => [d, ...towns]))];
export const TOWN_DISTRICT: Record<string, string> = Object.fromEntries(
  Object.entries(PLACES).flatMap(([d, towns]) => towns.map((t) => [t, d] as const)),
);

/** Picked areas are stored as "D:Raigad" (the whole district or city) or "T:Roha" (one town). */
export function groupAreas(tokens: string[]): string[] {
  const whole = tokens.filter((t) => t.startsWith("D:")).map((t) => t.slice(2));
  const towns = tokens.filter((t) => t.startsWith("T:")).map((t) => t.slice(2));
  const by: Record<string, string[]> = {};
  for (const t of towns) {
    const d = TOWN_DISTRICT[t];
    if (d && whole.includes(d)) continue;
    (by[d ?? "Other places"] ??= []).push(t);
  }
  return [...whole.map((d) => (PLACES[d]?.length ? `All of ${d}` : d)), ...Object.entries(by).map(([d, ts]) => `${d}: ${ts.join(", ")}`)];
}

export type FieldDef = {
  id: string;
  label: string;
  kind: "text" | "toggle" | "choice";
  options?: string[];
  placeholder?: string;
};

/** What a package asks for, by creator type. Name and price are common to both. */
export const PACKAGE_FIELDS: Record<CreatorType, FieldDef[]> = {
  photographer: [
    { id: "duration", label: "Coverage", kind: "text", placeholder: "4 hours, or full day" },
    { id: "team", label: "Team", kind: "text", placeholder: "2 photographers, 1 videographer" },
    { id: "photos", label: "Edited photos", kind: "text", placeholder: "About 400" },
    { id: "video", label: "Video included", kind: "toggle" },
    { id: "album", label: "Album included", kind: "toggle" },
    { id: "delivery", label: "Delivery", kind: "text", placeholder: "30 to 45 days" },
    { id: "travel", label: "Travel", kind: "choice", options: ["Included", "Extra"] },
  ],
  makeup: [
    { id: "kind", label: "Makeup type", kind: "choice", options: ["HD", "Airbrush", "Traditional"] },
    { id: "looks", label: "Number of looks", kind: "text", placeholder: "1" },
    { id: "duration", label: "Time needed", kind: "text", placeholder: "About 2 hours" },
    { id: "hair", label: "Hairstyling", kind: "choice", options: ["Included", "Extra"] },
    { id: "saree", label: "Saree draping", kind: "choice", options: ["Included", "Extra"] },
    { id: "lashes", label: "False lashes", kind: "choice", options: ["Included", "Extra"] },
    { id: "travel", label: "Travel", kind: "choice", options: ["Included", "Extra"] },
  ],
};

/** Optional extras about you, by what you do. */
export function extrasFor(crafts: Craft[]): FieldDef[] {
  const out: FieldDef[] = [];
  if (crafts.includes("photography") || crafts.includes("videography")) {
    out.push({ id: "studio", label: "Studio address", kind: "text", placeholder: "Optional" });
    out.push({ id: "travel", label: "Travels to the customer", kind: "toggle" });
  }
  if (crafts.includes("makeup") || crafts.includes("salon")) {
    out.push({ id: "training", label: "Training or certificate", kind: "text", placeholder: "Optional. A claim can be checked." });
    out.push({ id: "brands", label: "Products and brands you use", kind: "text", placeholder: "Optional" });
    out.push({ id: "home", label: "Home service", kind: "toggle" });
    out.push({ id: "studioMk", label: "Studio available", kind: "toggle" });
  }
  return out;
}

export const LANGUAGES = ["Marathi", "Hindi", "English", "Konkani", "Gujarati"];
export const GEAR_SUGGEST = {
  cameras: ["Sony A7 IV", "Sony A7 III", "Sony A7R V", "Nikon Z6 II", "Nikon Z5 II", "Canon R6"],
  lenses: ["Sigma 35mm f1.4", "Sigma 85mm f1.4", "Sony 24-70mm f2.8", "Nikon 85mm"],
  lights: ["Godox AD200", "Godox V1 flash", "LC light"],
};
/** The enquiry statuses a creator moves an enquiry through (docs/ENQUIRY-TRACKING-DECISIONS.md, decision 6). */
export const STATUSES = [
  "New enquiry",
  "Contacted",
  "Meeting scheduled",
  "Quotation sent",
  "Negotiation",
  "Booking confirmed",
  "Completed",
  "Cancelled",
  "Lost",
] as const;
export type Status = (typeof STATUSES)[number];

/** Only these moves are allowed from each status. */
export const NEXT: Record<Status, Status[]> = {
  "New enquiry": ["Contacted", "Lost"],
  Contacted: ["Meeting scheduled", "Quotation sent", "Lost"],
  "Meeting scheduled": ["Quotation sent", "Negotiation", "Lost"],
  "Quotation sent": ["Negotiation", "Booking confirmed", "Lost"],
  Negotiation: ["Booking confirmed", "Lost"],
  "Booking confirmed": ["Completed", "Cancelled"],
  Completed: [],
  Cancelled: [],
  Lost: [],
};
export const REASONS = ["Budget", "Date not free", "Chose someone else", "No reply", "Changed plans", "Other"];

export type Album = {
  id: string;
  name: string;
  category: string;
  place: string;
  month: string;
  featured: boolean;
  consent: boolean;
  photos: number;
  tone: number;
};
export type Pack = {
  id: string;
  name: string;
  price: string;
  quote: boolean;
  enabled: boolean;
  terms: string;
  values: Record<string, string | boolean>;
};
export type Enquiry = {
  id: string;
  name: string;
  service: string;
  date: string;
  place: string;
  budget: string;
  note: string;
  phone: string;
  sent: string;
  status: Status;
  amount?: string;
  reason?: string;
};

export const TONES = [
  ["#f2a65e", "#8a3b4a"],
  ["#9fb6e6", "#3c4f8f"],
  ["#e8a0b4", "#5b3f8f"],
  ["#c9d6a8", "#4c7a63"],
  ["#f7dca6", "#e8708a"],
  ["#9fd0e6", "#3c6ea0"],
] as const;

export type Phone = { number: string; call: boolean; whatsapp: boolean };
export type Course = { id: string; name: string; length: string; fee: string };
export type Profile = {
  crafts: Craft[];
  business: string;
  owner: string;
  email: string;
  phones: Phone[];
  /** Up to two towns or cities the creator is based in. */
  bases: string[];
  /** "D:Raigad" for a whole district or city, "T:Roha" for one town. */
  areas: string[];
  /** Year the creator started working, as typed. */
  since: string;
  speciality: string;
  /** Starting price exactly as typed ("30k", "5,000 per day"), read by parseAmount. */
  price: string;
  unit: string;
  quoteOnly: boolean;
  languages: string[];
  about: { en: string; mr: string };
  story: string;
  team: string;
  instagram: string;
  youtube: string;
  facebook: string;
  gear: { cameras: string[]; lenses: string[]; lights: string[] };
  teaches: boolean;
  teachNote: string;
  courses: Course[];
  extras: Record<string, string | boolean>;
};

export const BLANK: Profile = {
  crafts: [],
  business: "",
  owner: "",
  email: "",
  phones: [{ number: "", call: true, whatsapp: true }],
  bases: [],
  areas: [],
  since: "",
  speciality: "",
  price: "",
  unit: "per event",
  quoteOnly: false,
  languages: [],
  about: { en: "", mr: "" },
  story: "",
  team: "",
  instagram: "",
  youtube: "",
  facebook: "",
  gear: { cameras: [], lenses: [], lights: [] },
  teaches: false,
  teachNote: "",
  courses: [],
  extras: {},
};

/** Made-up sample answers, shaped like the real ones we received. Not a real person or business. */
export const SAMPLE = {
  profile: {
    ...BLANK,
    crafts: ["photography", "videography"] as Craft[],
    business: "Sahyadri Frames Photography and Videography",
    owner: "Vijay Patil",
    email: "",
    phones: [
      { number: "9000000001", call: true, whatsapp: true },
      { number: "9000000002", call: true, whatsapp: false },
    ],
    bases: ["Roha", "Mumbai"],
    areas: ["D:Raigad", "D:Mumbai", "D:Navi Mumbai", "D:Pune", "T:Chiplun", "T:Dapoli", "T:Mahabaleshwar"],
    since: "2021",
    speciality: "Candid weddings and baby showers",
    price: "5k per day",
    unit: "per day",
    languages: ["Marathi", "Hindi"],
    about: {
      en: "I photograph weddings the way they feel: quiet moments, big laughs, family in the frame. Based in Roha, travelling across Maharashtra.",
      mr: "लग्न जसं अनुभवलं जातं तसंच मी टिपतो: शांत क्षण, मनमोकळं हसू आणि कुटुंबाची साथ.",
    },
    story: "",
    team: "5",
    instagram: "sahyadri.frames",
    gear: {
      cameras: ["Nikon Z6 II", "Sony A7 III"],
      lenses: ["85mm f1.8", "24-70mm f2.8", "50mm f1.8"],
      lights: ["Godox V1 flash"],
    },
  } as Profile,
  services: ["Wedding", "Baby shower", "Pre-wedding", "Wedding film"],
  styles: ["Candid", "Traditional"],
  albums: [
    { id: "a1", name: "Aditi and Rohan", category: "Wedding", place: "Alibag", month: "2026-02", featured: true, consent: true, photos: 9, tone: 0 },
    { id: "a2", name: "Sunset couple shoot", category: "Pre-wedding", place: "Kashid", month: "2026-01", featured: false, consent: true, photos: 6, tone: 1 },
    { id: "a3", name: "Mehendi moments", category: "Candid", place: "Roha", month: "2025-12", featured: false, consent: false, photos: 4, tone: 2 },
  ] as Album[],
  videos: ["https://youtu.be/sample-highlight"],
  packs: [
    { id: "p1", name: "Basic", price: "15000", quote: false, enabled: true, terms: "30% advance. Balance on the event day.", values: { duration: "4 hours", team: "1 photographer", photos: "About 250", video: false, album: false, delivery: "30 days", travel: "Included" } },
    { id: "p2", name: "Standard", price: "30000", quote: false, enabled: true, terms: "40% advance. Overtime is charged per hour.", values: { duration: "Full day", team: "2 photographers", photos: "About 500", video: true, album: true, delivery: "45 days", travel: "Extra" } },
  ] as Pack[],
  enquiries: [
    { id: "e1", name: "Sneha K.", service: "Wedding", date: "2027-02-14", place: "Alibag", budget: "Rs 30,000 to 50,000", note: "Two-day wedding, about 300 guests.", phone: "98XXXXXX21", sent: "Today, 9:40", status: "New enquiry" },
    { id: "e2", name: "Rahul M.", service: "Pre-wedding", date: "2027-01-20", place: "Kashid", budget: "Rs 15,000", note: "Beach shoot at sunrise.", phone: "97XXXXXX08", sent: "Yesterday", status: "Contacted" },
    { id: "e3", name: "Pooja D.", service: "Events", date: "2026-12-30", place: "Roha", budget: "Not shared", note: "Housewarming for 80 people.", phone: "99XXXXXX67", sent: "3 days ago", status: "Quotation sent" },
  ] as Enquiry[],
};
