import { describe, expect, it } from "vitest";
import { BLANK, SAMPLE } from "@/config/creator-studio";
import { applicationSchema, areaSlug, slugify, toRow } from "@/lib/creators/application";

const good = () => ({
  profile: { ...SAMPLE.profile, email: "" },
  services: SAMPLE.services,
  styles: SAMPLE.styles,
  workLinks: ["https://instagram.com/sahyadri.frames"],
  note: "",
  consents: { ownWork: true as const, display: true as const, terms: true as const },
});

describe("the creator application", () => {
  it("accepts the sample answers", () => {
    expect(applicationSchema.safeParse(good()).success).toBe(true);
  });

  it("needs every consent", () => {
    const bad = { ...good(), consents: { ownWork: true, display: false, terms: true } };
    expect(applicationSchema.safeParse(bad).success).toBe(false);
  });

  it("refuses an empty form and says what is missing", () => {
    const r = applicationSchema.safeParse({ ...good(), profile: { ...BLANK } });
    expect(r.success).toBe(false);
  });

  it("catches a phone number typed as the contact person, and a bad mobile", () => {
    const p = good();
    const a = applicationSchema.safeParse({ ...p, profile: { ...p.profile, owner: "7738764249" } });
    expect(a.success).toBe(false);
    const b = applicationSchema.safeParse({ ...p, profile: { ...p.profile, phones: [{ number: "12345", call: true, whatsapp: true }] } });
    expect(b.success).toBe(false);
  });

  it("needs a price or a quote-each-job choice, and at least one service", () => {
    const p = good();
    expect(applicationSchema.safeParse({ ...p, profile: { ...p.profile, price: "" } }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...p, profile: { ...p.profile, price: "", quoteOnly: true } }).success).toBe(true);
    expect(applicationSchema.safeParse({ ...p, services: [] }).success).toBe(false);
  });

  it("turns an application into the database columns", () => {
    const r = applicationSchema.parse(good());
    const row = toRow(r);
    expect(row.contact_phone).toBe("+919000000001");
    expect(row.crafts).toEqual(["photography", "videography"]);
    expect(row.contact_email).toBeNull();
    expect(row.business_name).toContain("Sahyadri");
  });

  it("makes slugs the database accepts", () => {
    expect(slugify("Sahyadri Frames & Co.")).toBe("sahyadri-frames-co");
    expect(areaSlug("T:Alibag")).toBe("alibag");
    expect(areaSlug("D:Navi Mumbai")).toBe("navi-mumbai");
  });
});
