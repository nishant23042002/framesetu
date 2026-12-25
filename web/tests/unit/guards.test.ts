import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CurrentUser } from "@/lib/auth/user";

const mocks = vi.hoisted(() => ({
  user: null as CurrentUser | null,
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT ${to}`);
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
  notFound: () => {
    throw new Error("NOT FOUND");
  },
}));
vi.mock("@/lib/auth/user", () => ({ getCurrentUser: async () => mocks.user }));

import { staffForSensitive } from "@/lib/auth/fresh";
import { requireFresh, requireRole, requireStaff, requireUser } from "@/lib/auth/guards";

function person(overrides: Partial<CurrentUser> = {}): CurrentUser {
  return {
    id: "u1",
    phone: "+919876543210",
    phoneVerified: true,
    email: null,
    emailVerified: false,
    contactPhone: null,
    locale: "en",
    createdAt: new Date(0).toISOString(),
    fullName: null,
    roles: ["customer"],
    isStaff: false,
    isDemo: false,
    lastSignInAt: Date.now(),
    ...overrides,
  };
}

beforeEach(() => {
  mocks.user = null;
  mocks.redirect.mockClear();
});

describe("route guards", () => {
  it("send a visitor to the sign-in page and bring them back", async () => {
    await expect(requireUser("/about")).rejects.toThrow("REDIRECT /sign-in?next=%2Fabout");
  });

  it("send a visitor to the team's own page for the console, and to the one sign-in for everything else", async () => {
    // Creators have no sign-in of their own: the Creator Studio uses the website's.
    await expect(requireUser("/creator/profile")).rejects.toThrow("REDIRECT /sign-in?next=%2Fcreator%2Fprofile");
    await expect(requireUser("/admin/photos")).rejects.toThrow("REDIRECT /admin/login?next=%2Fadmin%2Fphotos");
  });

  it("let a signed-in person through", async () => {
    mocks.user = person();
    await expect(requireUser("/x")).resolves.toMatchObject({ id: "u1" });
  });

  it("show anyone who is not on the team a plain 404 for the console, and point a non-creator to the application", async () => {
    mocks.user = person({ roles: ["customer"] });
    await expect(requireRole("admin", "/admin")).rejects.toThrow("NOT FOUND");
    await expect(requireStaff("/admin")).rejects.toThrow("NOT FOUND");
    await expect(requireRole("creator", "/creator")).rejects.toThrow("REDIRECT /join");
    mocks.user = person({ roles: ["customer", "creator"] });
    await expect(requireStaff("/admin")).rejects.toThrow("NOT FOUND");
    mocks.user = person({ roles: ["customer", "admin"], isStaff: true });
    await expect(requireRole("admin", "/admin")).resolves.toBeDefined();
    mocks.user = person({ roles: ["customer", "moderator"], isStaff: true });
    await expect(requireStaff("/admin")).resolves.toBeDefined();
  });

  it("ask staff for a fresh code when the last one is older than 5 minutes", async () => {
    mocks.user = person({
      roles: ["customer", "admin"],
      isStaff: true,
      lastSignInAt: Date.now() - 10 * 60_000,
    });
    await expect(requireFresh("admin", "/admin/settings")).rejects.toThrow(
      "REDIRECT /admin/login?next=%2Fadmin%2Fsettings&reauth=1",
    );
    mocks.user = person({ roles: ["customer", "admin"], isStaff: true, lastSignInAt: Date.now() - 60_000 });
    await expect(requireFresh("admin", "/admin/settings")).resolves.toBeDefined();
  });

  it("tell an action a fresh code is needed without sending the person away, so nothing typed is lost", async () => {
    mocks.user = person({ roles: ["customer", "admin"], isStaff: true, lastSignInAt: Date.now() - 10 * 60_000 });
    await expect(staffForSensitive("admin", "/admin/applications")).resolves.toMatchObject({ fresh: false });
    expect(mocks.redirect).not.toHaveBeenCalled();
    mocks.user = person({ roles: ["customer", "admin"], isStaff: true, lastSignInAt: Date.now() - 60_000 });
    await expect(staffForSensitive("admin", "/admin/applications")).resolves.toMatchObject({ fresh: true });
    mocks.user = person({ roles: ["customer"] });
    await expect(staffForSensitive("admin", "/admin/applications")).rejects.toThrow("NOT FOUND");
  });

  it("keep the account page for signed-in people, through the website's sign-in", async () => {
    await expect(requireUser("/account")).rejects.toThrow("REDIRECT /sign-in?next=%2Faccount");
  });

  it("use no language prefix for English", async () => {
    await expect(requireUser("/x", "en")).rejects.toThrow("REDIRECT /sign-in");
  });
});
