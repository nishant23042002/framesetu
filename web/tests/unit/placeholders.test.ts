import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PLACEHOLDERS } from "@/config/placeholders";
import { site } from "@/config/site";

const md = readFileSync(join(__dirname, "..", "..", "..", "PLACEHOLDERS.md"), "utf8");

describe("PLACEHOLDERS.md stays current", () => {
  it("lists every placeholder id from the code registry", () => {
    for (const p of PLACEHOLDERS)
      expect(md, `${p.id} is missing from PLACEHOLDERS.md`).toContain(`\`${p.id}\``);
  });

  it("does not list an id the code does not know", () => {
    const ids = new Set(PLACEHOLDERS.map((p) => p.id));
    const inMd = [...md.matchAll(/^\|\s*`((?:site|legal|provider|taxonomy|demo|about)\.[\w.-]+)`/gm)].map(
      (m) => m[1]!,
    );
    for (const id of inMd)
      expect(ids.has(id), `${id} is in PLACEHOLDERS.md but not in placeholders.ts`).toBe(true);
  });

  it("has unique ids", () => {
    expect(new Set(PLACEHOLDERS.map((p) => p.id)).size).toBe(PLACEHOLDERS.length);
  });
});

describe("site config", () => {
  it("writes the brand name in capitals", () => {
    expect(site.name).toBe("FRAMESETU");
    expect(site.legalEntity.startsWith("FRAMESETU")).toBe(true);
  });

  it("uses the client's real contact details", () => {
    expect(site.email).toBe("admin@velocityventuresgroup.in");
    expect(site.phone).toBe("+91 77439 31331");
    expect(site.phoneHref).toBe("tel:+917743931331");
    expect(PLACEHOLDERS.find((p) => p.id === "site.email")?.placeholder).toBe(false);
    expect(PLACEHOLDERS.find((p) => p.id === "site.phone")?.placeholder).toBe(false);
  });

  it("uses the reserved example domain until the client supplies one", () => {
    const stillPlaceholder = PLACEHOLDERS.find((p) => p.id === "site.domain")?.placeholder;
    if (stillPlaceholder) expect(site.domain).toBe("framesetu.example");
  });
});
