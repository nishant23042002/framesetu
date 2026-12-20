// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MobileMenu } from "@/components/layout/MobileMenu";

// next/link needs the app router; a plain anchor is enough to test the menu itself.
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    onClick,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    onClick?: (e: React.MouseEvent) => void;
  }) => (
    <a
      href={href}
      onClick={(e) => {
        onClick?.(e);
        e.preventDefault(); // jsdom cannot navigate; the menu only needs the click
      }}
      {...rest}
    >
      {children}
    </a>
  ),
}));

afterEach(cleanup);

const links = [
  { id: "a", label: "Inspiration", href: "/#feed" },
  { id: "b", label: "Our Story", href: "/about" },
];

function setup() {
  return render(<MobileMenu links={links} openLabel="Menu" closeLabel="Close menu" navLabel="Main" />);
}

describe("MobileMenu", () => {
  it("starts closed with the links hidden", () => {
    setup();
    const button = screen.getByRole("button", { name: "Menu" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Our Story" })).toBeNull();
  });

  it("opens, lists the links and renames the button", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Menu" }));
    const button = screen.getByRole("button", { name: "Close menu" });
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(button.getAttribute("aria-controls")).toBe(
      screen.getByRole("navigation", { name: "Main" }).parentElement!.id,
    );
    expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual(["Inspiration", "Our Story"]);
  });

  it("closes with Escape and returns focus to the button", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Menu" }));
    fireEvent.keyDown(document, { key: "Escape" });
    const button = screen.getByRole("button", { name: "Menu" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
  });

  it("closes when a link is tapped", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Menu" }));
    await userEvent.click(screen.getByRole("link", { name: "Our Story" }));
    expect(screen.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false");
  });

  it("closes on a tap outside, but not on a tap inside", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Menu" }));
    fireEvent.pointerDown(screen.getByRole("navigation", { name: "Main" }));
    expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
    fireEvent.pointerDown(document.body);
    expect(screen.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false");
  });
});
