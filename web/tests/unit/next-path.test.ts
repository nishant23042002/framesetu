import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/auth/next-path";

describe("safeNextPath", () => {
  it("keeps a path on this site, with its query and hash", () => {
    expect(safeNextPath("/my-enquiries")).toBe("/my-enquiries");
    expect(safeNextPath("/creator/profile?step=2#top")).toBe("/creator/profile?step=2#top");
  });

  it("sends anything else to the fallback", () => {
    for (const bad of [
      "https://evil.example/",
      "//evil.example/path",
      "/\\evil.example",
      "javascript:alert(1)",
      "evil.example",
      "/api/hooks/send-sms",
      "/ok\nLocation: https://evil.example",
      "",
      null,
      undefined,
      "/" + "a".repeat(400),
    ]) {
      expect(safeNextPath(bad as string | null | undefined), String(bad)).toBe("/");
    }
  });

  it("uses the fallback given by the caller", () => {
    expect(safeNextPath("https://evil.example", "/sign-in")).toBe("/sign-in");
  });
});
