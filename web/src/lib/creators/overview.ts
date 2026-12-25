import type { Profile } from "@/config/creator-studio";
import type { PageSection } from "./page-layout";
import { pageLinks } from "./social-links";

/** The words the studio says about a creator's page. Pure, so they are tested without a database. */

const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

export type PageFacts = {
  profile: Profile;
  services: string[];
  styles: string[];
  approved: number;
  pending: number;
  rejected: number;
  total: number;
  minItems: number;
  /** Approved video links. */
  videos?: number;
  packages: number;
  hasLogo: boolean;
  emailVerified: boolean;
};

/** One line under each part of the page, saying what is in it now. */
export function sectionSummaries(f: PageFacts): Record<PageSection, string> {
  const p = f.profile;
  const en = p.about.en.trim().length > 0;
  const mr = p.about.mr.trim().length > 0;
  const gear = [...p.gear.cameras, ...p.gear.lenses, ...p.gear.lights];
  const courses = p.teaches ? p.courses.filter((c) => c.name.trim()).length : 0;
  const experience = [p.since ? `Since ${p.since}` : "", p.areas.length ? many(p.areas.length, "area") : "", p.languages.length ? many(p.languages.length, "language") : ""].filter(Boolean).join(", ") || (p.speciality.trim() || p.team.trim() ? "Added" : "");
  const links = pageLinks(p).map((l) => l.label.split(" @")[0]);
  return {
    about: en && mr ? "English and Marathi" : en ? "English added, Marathi empty" : mr ? "Marathi added, English empty" : "Not written yet",
    services: f.services.length ? [many(f.services.length, "service"), f.styles.length ? many(f.styles.length, "style") : ""].filter(Boolean).join(", ") : "None chosen",
    portfolio:
      [f.approved ? many(f.approved, "photo") : "", f.videos ? many(f.videos, "video") : ""].filter(Boolean).join(", ") ||
      (f.pending ? `${many(f.pending, "photo")} waiting for the team` : "No photos yet"),
    packages: f.packages ? many(f.packages, "package") : "You have not added any",
    courses: courses ? many(courses, "course") : p.teaches ? "Teaching is on, no courses yet" : "You have not added any",
    gear: gear.length ? `${gear.slice(0, 2).join(", ")}${gear.length > 2 ? ` and ${gear.length - 2} more` : ""}` : "Not added",
    experience: experience || "Not added",
    links: links.length ? links.join(", ") : "Not added",
  };
}

/** Whether each part has something in it. The public page shows a part only then (see PublicProfile). */
export function filledParts(f: PageFacts): Record<PageSection, boolean> {
  const p = f.profile;
  return {
    about: Boolean(p.about.en.trim() || p.about.mr.trim()),
    services: f.services.length > 0,
    portfolio: f.approved > 0 || (f.videos ?? 0) > 0,
    packages: f.packages > 0,
    courses: p.teaches,
    gear: p.gear.cameras.length + p.gear.lenses.length + p.gear.lights.length > 0,
    experience: Boolean(p.speciality.trim() || p.since || p.team.trim() || p.areas.length || p.languages.length),
    links: pageLinks(p).length > 0,
  };
}

export type ToDo = { key: string; title: string; why: string; action: string; href: string };

/** How complete the page is, and what to do next, most important first. */
export function pageStrength(f: PageFacts): { done: number; total: number; todo: ToDo[] } {
  const p = f.profile;
  const profileDone = p.business.trim().length > 1 && p.crafts.length > 0 && f.services.length > 0 && p.areas.length > 0;
  const photosDone = f.total >= f.minItems;
  const en = p.about.en.trim().length > 0;
  const mr = p.about.mr.trim().length > 0;
  const checks = [profileDone, f.hasLogo, en || mr, mr, photosDone, f.packages > 0, f.emailVerified];

  const todo: ToDo[] = [];
  const add = (when: boolean, t: ToDo) => when && todo.push(t);
  // A minute's job, and the team needs it, so it comes first.
  add(!f.emailVerified, { key: "email", title: "Confirm your email", why: "The team uses it to reach you about your page.", action: "Confirm", href: "/creator#email" });
  add(f.rejected > 0, { key: "rejected", title: f.rejected === 1 ? "1 photo came back" : `${f.rejected} photos came back`, why: "Read the team's note and replace them.", action: "See them", href: "/creator/photos" });
  add(!profileDone, { key: "profile", title: "Finish your profile", why: "Your name, what you do, your services and places.", action: "Fill it in", href: "/creator/profile" });
  add(!photosDone, { key: "photos", title: `Add ${many(f.minItems - f.total, "more photo")}`, why: `A page needs ${f.minItems} photos before it can be sent.`, action: "Add photos", href: "/creator/photos" });
  add(!en && !mr, { key: "about", title: "Write your About", why: "A few lines about you and your work.", action: "Write it", href: "/creator/profile" });
  add(!f.hasLogo, { key: "logo", title: "Add your photo or logo", why: "Customers recognise you by it.", action: "Add it", href: "/creator/profile" });
  add(f.packages === 0, { key: "packages", title: "Add a package", why: "Customers like to know what it costs.", action: "Add one", href: "/creator/packages" });
  add(en && !mr, { key: "marathi", title: "Write your About in Marathi", why: "Customers can read your page in Marathi.", action: "Write it", href: "/creator/profile" });
  add(f.pending > 0, { key: "pending", title: f.pending === 1 ? "1 photo is in review" : `${f.pending} photos are in review`, why: "The team checks each photo before customers see it.", action: "See them", href: "/creator/photos" });

  return { done: checks.filter(Boolean).length, total: checks.length, todo };
}
