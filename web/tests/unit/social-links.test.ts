import { describe, expect, it } from "vitest";
import { pageLinks } from "@/lib/creators/social-links";

describe("pageLinks", () => {
  it("shows a handle and full links on the right sites", () => {
    expect(
      pageLinks({ instagram: "@sahyadri.frames", youtube: "youtube.com/@sahyadri", facebook: "http://www.facebook.com/sahyadri" }),
    ).toEqual([
      { label: "Instagram @sahyadri.frames", href: "https://instagram.com/sahyadri.frames" },
      { label: "YouTube", href: "https://youtube.com/@sahyadri" },
      { label: "Facebook", href: "https://www.facebook.com/sahyadri" },
    ]);
  });

  it("leaves out anything that points somewhere else or is not a link", () => {
    for (const bad of ["javascript:alert(1)", "https://evil.example/youtube.com", "https://youtube.com.evil.example/x", "https://me@youtube.com/x", "youtube.com", "my channel"])
      expect(pageLinks({ youtube: bad })).toEqual([]);
    expect(pageLinks({ instagram: "https://evil.example/x" })).toEqual([]);
    expect(pageLinks({ instagram: "   " })).toEqual([]);
  });
});
