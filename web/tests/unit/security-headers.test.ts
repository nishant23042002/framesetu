import { describe, expect, it } from "vitest";
import { isPrivateArea, loginForPrivatePath, securityHeaders } from "@/lib/security/headers";

describe("private areas", () => {
  it("knows which paths are private", () => {
    for (const p of ["/admin", "/admin/photos", "/creator", "/creator/profile", "/admin/login", "/account"]) expect(isPrivateArea(p), p).toBe(true);
    for (const p of ["/", "/about", "/creators/alibag/x", "/administrator", "/join", "/accounts"]) expect(isPrivateArea(p), p).toBe(false);
  });

  it("points a signed-out visitor to the sign-in page of the area, but never loops on a login page", () => {
    expect(loginForPrivatePath("/admin/photos")).toBe("/admin/login");
    // The team has its own page; creators use the website's one sign-in.
    expect(loginForPrivatePath("/creator")).toBe("/sign-in");
    expect(loginForPrivatePath("/creator/photos")).toBe("/sign-in");
    expect(loginForPrivatePath("/account")).toBe("/sign-in");
    expect(loginForPrivatePath("/admin/login")).toBeNull();
    expect(loginForPrivatePath("/admin/login/")).toBeNull();
    expect(loginForPrivatePath("/about")).toBeNull();
    expect(loginForPrivatePath("/creators/alibag/x")).toBeNull();
  });
});

describe("response headers", () => {
  it("gives every page the safe basics", () => {
    const h = securityHeaders({ production: false, pathname: "/about" });
    expect(h["X-Content-Type-Options"]).toBe("nosniff");
    expect(h["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["Content-Security-Policy"]).toContain("object-src 'none'");
    expect(h["Cache-Control"]).toBeUndefined();
    expect(h["X-Frame-Options"]).toBeUndefined();
  });

  it("forbids framing and forces https in production", () => {
    const h = securityHeaders({ production: true, pathname: "/about" });
    expect(h["X-Frame-Options"]).toBe("DENY");
    expect(h["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
    expect(h["Strict-Transport-Security"]).toContain("max-age=");
  });

  it("keeps the private areas out of caches and search engines", () => {
    const h = securityHeaders({ production: false, pathname: "/admin/photos" });
    expect(h["Cache-Control"]).toContain("no-store");
    expect(h["X-Robots-Tag"]).toContain("noindex");
  });
});
