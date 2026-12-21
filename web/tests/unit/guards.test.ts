import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CurrentUser } from "@/lib/auth/user";

const mocks = vi.hoisted(() => ({
  user: null as CurrentUser | null,
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT ${to}`);
  }),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/auth/user", () => ({ getCurrentUser: async () => mocks.user }));

import { requireFresh, requireRole, requireUser } from "@/lib/auth/guards";

function person(overrides: Partial<CurrentUser> = {}): CurrentUser {
  return {
    id: "u1",
    phone: "+919876543210",
    phoneVerified: true,
    email: null,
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
    await expect(requireUser("/creator/profile")).rejects.toThrow(
      "REDIRECT /sign-in?next=%2Fcreator%2Fprofile",
    );
  });

  it("let a signed-in person through", async () => {
    mocks.user = person();
    await expect(requireUser("/x")).resolves.toMatchObject({ id: "u1" });
  });

  it("send someone without the role home", async () => {
    mocks.user = person({ roles: ["customer"] });
    await expect(requireRole("admin", "/admin")).rejects.toThrow("REDIRECT /");
    mocks.user = person({ roles: ["customer", "admin"], isStaff: true });
    await expect(requireRole("admin", "/admin")).resolves.toBeDefined();
  });

  it("ask staff for a fresh code when the last one is older than 5 minutes", async () => {
    mocks.user = person({
      roles: ["customer", "admin"],
      isStaff: true,
      lastSignInAt: Date.now() - 10 * 60_000,
    });
    await expect(requireFresh("admin", "/admin/settings")).rejects.toThrow(
      "REDIRECT /sign-in?next=%2Fadmin%2Fsettings&reauth=1",
    );
    mocks.user = person({ roles: ["customer", "admin"], isStaff: true, lastSignInAt: Date.now() - 60_000 });
    await expect(requireFresh("admin", "/admin/settings")).resolves.toBeDefined();
  });

  it("use no language prefix for English", async () => {
    await expect(requireUser("/x", "en")).rejects.toThrow("REDIRECT /sign-in");
  });
});
