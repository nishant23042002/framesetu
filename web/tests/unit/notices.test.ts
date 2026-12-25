import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cleanName, dayPartInIndia, initialsOf } from "@/lib/auth/person";
import { applicationRef, istDateTime, startOfMonthIst } from "@/lib/dates";
import { NOTICE_TEMPLATES, noticeHref, noticeText } from "@/lib/notice-copy";

const migrations = join(__dirname, "..", "..", "..", "supabase", "migrations");

describe("notifications", () => {
  it("has words for every template the database writes", () => {
    const sql = readdirSync(migrations).map((f) => readFileSync(join(migrations, f), "utf8")).join("\n");
    const written = new Set<string>();
    for (const m of sql.matchAll(/notify_(?:user|admins)\([^;]*?'((?:application|page|photo|logo|subscription)_[a-z_]+)'/g)) written.add(m[1]!);
    for (const m of sql.matchAll(/then '((?:page|photo|subscription)_[a-z_]+)'(?: else '([a-z_]+)')?/g)) {
      written.add(m[1]!);
      if (m[2]) written.add(m[2]);
    }
    expect(written.size).toBeGreaterThan(10);
    for (const template of written) expect(NOTICE_TEMPLATES, template).toContain(template);
  });

  it("builds a title and a body without leftover blanks", () => {
    for (const template of NOTICE_TEMPLATES) {
      const { title, body } = noticeText(template, { businessName: "Asha Studio", note: "Add links", count: 3, revision: 2, until: "2027-01-01T00:00:00Z" });
      expect(title.length, template).toBeGreaterThan(3);
      expect(body, template).not.toMatch(/\{\w+\}/);
    }
    expect(noticeText("something_else", {}).title).toBe("An update");
  });

  it("only ever links inside the site, using checked ids", () => {
    const id = "11111111-2222-3333-4444-555555555555";
    expect(noticeHref("application_new", { applicationId: id })).toBe(`/admin/applications/${id}`);
    expect(noticeHref("application_new", { applicationId: "//evil.example" })).toBe("/admin/applications");
    for (const template of [...NOTICE_TEMPLATES, "unknown"]) {
      expect(noticeHref(template, { applicationId: "https://evil.example", creatorId: "x" })).toMatch(/^\/(admin|creator|join|account)/);
    }
  });
});

describe("people and dates", () => {
  it("shows initials from a name, and nothing from a masked number", () => {
    expect(initialsOf("Nisha Sapkal")).toBe("NS");
    expect(initialsOf("  asha  ")).toBe("A");
    expect(initialsOf("+91 ••••• ••001")).toBe("");
    expect(initialsOf(null)).toBe("");
  });

  it("accepts a real name and refuses an empty or number-only one", () => {
    expect(cleanName("  Asha   Patil ")).toBe("Asha Patil");
    expect(cleanName("आशा पाटील")).toBe("आशा पाटील");
    expect(cleanName("a")).toBeNull();
    expect(cleanName("12345")).toBeNull();
    expect(cleanName("x".repeat(81))).toBeNull();
  });

  it("greets by the time in India", () => {
    expect(dayPartInIndia(new Date("2026-12-24T02:00:00Z"))).toBe("morning"); // 07:30 IST
    expect(dayPartInIndia(new Date("2026-12-24T08:00:00Z"))).toBe("afternoon"); // 13:30 IST
    expect(dayPartInIndia(new Date("2026-12-24T13:00:00Z"))).toBe("evening"); // 18:30 IST
    expect(dayPartInIndia(new Date("2026-12-24T20:00:00Z"))).toBe("hello"); // 01:30 IST
  });

  it("writes times in Indian time and the start of the month from it", () => {
    expect(istDateTime("2026-12-31T20:00:00Z")).toContain("1 Jan 2027");
    expect(startOfMonthIst(new Date("2026-12-31T20:00:00Z"))).toBe("2026-12-31T18:30:00.000Z");
    expect(applicationRef("a1b2c3d4-0000-0000-0000-000000000000")).toBe("FSA-A1B2C3D4");
  });
});
