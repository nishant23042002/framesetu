import { describe, expect, it } from "vitest";
import { BLANK, SAMPLE } from "@/config/creator-studio";
import { applicationSchema, areaSlug, hasPublicWork, isPublicLink, looksLikeAadhaar, slugify, submissionSchema, toRow } from "@/lib/creators/application";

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

  const sending = () => ({ ...good(), type: "individual" as const, deliveryModes: ["on_location" as const] });

  it("still reads an application saved before the newer questions", () => {
    const old = applicationSchema.parse(good());
    expect(old.deliveryModes).toEqual([]);
    expect(old.proof).toEqual({ idType: "", idLast4: "", businessRef: "" });
    expect(old.type).toBeUndefined();
  });

  it("asks a new application for the kind of business, where the work is done and something to look at", () => {
    expect(submissionSchema.safeParse(sending()).success).toBe(true);
    expect(submissionSchema.safeParse(good()).success).toBe(false);
    const p = sending();
    const noWork = { ...p, workLinks: [], profile: { ...p.profile, instagram: "", youtube: "", facebook: "" } };
    expect(submissionSchema.safeParse(noWork).success).toBe(false);
    expect(submissionSchema.safeParse({ ...noWork, workLinks: ["example.com/portfolio"] }).success).toBe(true);
    expect(submissionSchema.safeParse({ ...p, workLinks: ["not a link"] }).success).toBe(false);
  });

  it("accepts a salon", () => {
    const p = sending();
    const salon = { ...p, type: "salon_parlour" as const, services: ["Hair treatments"], profile: { ...p.profile, crafts: ["salon" as const] } };
    expect(submissionSchema.safeParse(salon).success).toBe(true);
    expect(toRow(submissionSchema.parse(salon)).crafts).toEqual(["salon"]);
  });

  it("takes an ID type only with its last 4, and never an Aadhaar number", () => {
    const p = sending();
    expect(submissionSchema.safeParse({ ...p, proof: { idType: "passport", idLast4: "", businessRef: "" } }).success).toBe(false);
    expect(submissionSchema.safeParse({ ...p, proof: { idType: "passport", idLast4: "4411", businessRef: "Shop Act 22/114" } }).success).toBe(true);
    expect(submissionSchema.safeParse({ ...p, proof: { idType: "aadhaar", idLast4: "4411", businessRef: "" } }).success).toBe(false);
    expect(submissionSchema.safeParse({ ...p, note: "my number is 1234 5678 9012" }).success).toBe(false);
    expect(looksLikeAadhaar("123456789012")).toBe(true);
    expect(looksLikeAadhaar("2110200310123456")).toBe(false);
  });

  it("knows a public link from anything else", () => {
    for (const ok of ["https://instagram.com/x", "youtu.be/abc", "www.studio.in"]) expect(isPublicLink(ok), ok).toBe(true);
    for (const bad of ["", "hello", "javascript:alert(1)", "http://127.0.0.1", "ftp://a.b", "a b.com", "https://user@evil.example"]) expect(isPublicLink(bad), bad).toBe(false);
    expect(hasPublicWork({ instagram: "@asha.frames", youtube: "", facebook: "" }, [])).toBe(true);
    expect(hasPublicWork({ instagram: "", youtube: "", facebook: "" }, [])).toBe(false);
  });

  it("makes slugs the database accepts", () => {
    expect(slugify("Sahyadri Frames & Co.")).toBe("sahyadri-frames-co");
    expect(areaSlug("T:Alibag")).toBe("alibag");
    expect(areaSlug("D:Navi Mumbai")).toBe("navi-mumbai");
  });
});
