import type { PageSection } from "@/lib/creators/page-layout";

/** What the studio calls each part, where it is edited, and what it says while there is nothing in it. */
export const PARTS: Record<PageSection, { edit: string; invite: string; icon: string }> = {
  about: { edit: "/creator/profile#about", invite: "Write a few lines about you", icon: "M5 6h14M5 10h14M5 14h9M5 18h6" },
  services: { edit: "/creator/profile#services", invite: "Choose what you do", icon: "M4 12l5 5L20 6" },
  portfolio: { edit: "/creator/photos", invite: "Add your best photos", icon: "M4 6h16v12H4zM4 15l5-4 4 3 3-2 4 3" },
  packages: { edit: "/creator/packages", invite: "Add your prices", icon: "M7 5h10M7 9h10M7 5c7 0 7 8 0 8l7 6" },
  courses: { edit: "/creator/profile#courses", invite: "Do you teach? Add your classes", icon: "M3 9l9-4 9 4-9 4zM7 11v5c3 2 7 2 10 0v-5" },
  gear: { edit: "/creator/profile#gear", invite: "Add your cameras, lenses or kit", icon: "M4 8h4l2-3h4l2 3h4v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" },
  experience: { edit: "/creator/profile#experience", invite: "Add your years and places", icon: "M12 21s-7-6-7-11.5a7 7 0 0 1 14 0C19 15 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" },
  links: { edit: "/creator/profile#links", invite: "Add Instagram, YouTube or Facebook", icon: "M10 14l4-4M9 11l-2.5 2.5a3.5 3.5 0 0 0 5 5L14 16M15 13l2.5-2.5a3.5 3.5 0 0 0-5-5L10 8" },
};

/** Everything the preview draws, already in words. */
export type Preview = {
  name: string;
  logoUrl: string | null;
  coverUrl: string | null;
  line: string;
  price: string | null;
  enquire: string;
  about: string;
  aboutMr: string;
  services: string[];
  styles: string[];
  photos: string[];
  packages: { id: string; name: string; price: string }[];
  courses: string[];
  teachNote: string;
  gear: string[];
  facts: { label: string; value: string }[];
  links: string[];
};
