import { describe, expect, it } from "vitest";
import { creatorStatus, destinationAfterSignIn, loginPathFor, readPortal, roleHome } from "@/lib/auth/role-home";

describe("where each kind of person lands", () => {
  it("knows each person's own area", () => {
    expect(roleHome(["customer", "admin"])).toBe("/admin");
    expect(roleHome(["customer", "moderator"])).toBe("/admin");
    expect(roleHome(["customer", "creator"])).toBe("/creator");
    expect(roleHome(["customer"])).toBe("/");
  });

  it("keeps staff in the console, whatever page they were on", () => {
    expect(destinationAfterSignIn(["admin"], "/")).toBe("/admin");
    expect(destinationAfterSignIn(["admin"], "/about")).toBe("/admin");
    expect(destinationAfterSignIn(["admin"], "/admin/photos")).toBe("/admin/photos");
    expect(destinationAfterSignIn(["admin"], "/admin/login")).toBe("/admin");
    expect(destinationAfterSignIn(["admin"], "/administrator")).toBe("/admin");
  });

  it("brings a creator back to the page they were on: signing in never throws them out of what they were reading", () => {
    expect(destinationAfterSignIn(["customer", "creator"], "/")).toBe("/");
    expect(destinationAfterSignIn(["customer", "creator"], "/about")).toBe("/about");
    expect(destinationAfterSignIn(["customer", "creator"], "/creators/alibag/x")).toBe("/creators/alibag/x");
    expect(destinationAfterSignIn(["customer", "creator"], "/creator/photos")).toBe("/creator/photos");
    expect(destinationAfterSignIn(["customer", "creator"], "/join")).toBe("/join");
  });

  it("never leads anyone but the team into the console", () => {
    for (const roles of [["customer"], ["customer", "creator"]]) {
      expect(destinationAfterSignIn(roles, "/admin/photos")).toBe("/");
      expect(destinationAfterSignIn(roles, "/admin/login")).toBe("/");
    }
  });

  it("sends someone who is not a creator, and asked for the Creator Studio, to the application (the only way in)", () => {
    expect(destinationAfterSignIn(["customer"], "/creator")).toBe("/join");
    expect(destinationAfterSignIn(["customer"], "/creator/photos")).toBe("/join");
    expect(destinationAfterSignIn(["customer"], "/creators/alibag/x")).toBe("/creators/alibag/x");
    expect(destinationAfterSignIn(["customer"], "/about")).toBe("/about");
  });

  it("has two doors only: the team's own page, and the website's sign-in for everyone else", () => {
    expect(loginPathFor("/admin/photos")).toBe("/admin/login");
    expect(loginPathFor("/creator")).toBe("/sign-in");
    expect(loginPathFor("/creators/alibag/x")).toBe("/sign-in");
    expect(loginPathFor("/administrator")).toBe("/sign-in");
    expect(loginPathFor("/")).toBe("/sign-in");
  });

  it("treats an unknown portal, and the retired creator one, as the public door", () => {
    expect(readPortal("staff")).toBe("staff");
    expect(readPortal("creator")).toBe("public");
    expect(readPortal("admin")).toBe("public");
    expect(readPortal(null)).toBe("public");
  });
});

describe("how far a person is on the way to being a creator", () => {
  it("is a creator only because the team approved an application (the role), never by choosing it", () => {
    expect(creatorStatus(["customer", "creator"], null)).toBe("creator");
    expect(creatorStatus(["customer", "creator"], "declined")).toBe("creator");
    expect(creatorStatus(["customer"], null)).toBe("none");
  });

  it("follows the latest application", () => {
    expect(creatorStatus(["customer"], "submitted")).toBe("submitted");
    expect(creatorStatus(["customer"], "changes_requested")).toBe("changes_requested");
    expect(creatorStatus(["customer"], "declined")).toBe("declined");
    // An approved application with no creator role yet (a moment between the two writes) is not a creator.
    expect(creatorStatus(["customer"], "approved")).toBe("none");
    expect(creatorStatus(["customer"], "withdrawn")).toBe("none");
  });
});
