// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Link from "next/link";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { HeaderBar, type HeaderCopy } from "@/components/layout/HeaderBar";

const push = vi.hoisted(() => vi.fn());

// next/link needs the app router; a plain anchor is enough to test the header itself.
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
        e.preventDefault(); // jsdom cannot navigate; the header only needs the click
      }}
      {...rest}
    >
      {children}
    </a>
  ),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/about", useRouter: () => ({ push }) }));
beforeAll(() => {
  // jsdom has no modal dialogs, observers or media queries.
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
  Element.prototype.scrollIntoView = function scrollIntoView() {};
  class Observer {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", Observer);
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
});

beforeEach(() => {
  push.mockClear();
  // The page the menu must make unreachable while it is open (a direct child of <body>, as in the app).
  document.body.insertAdjacentHTML("beforeend", '<main id="page">page</main>');
});

afterEach(() => {
  cleanup();
  document.getElementById("page")?.remove();
});

const copy: HeaderCopy = {
  home: "FRAMESETU home",
  wordmark: "FRAMESETU",
  nav: "Main",
  menu: "Menu",
  closeMenu: "Close menu",
  toDark: "Switch to dark theme",
  toLight: "Switch to light theme",
  join: "Join as a Creator",
  shortlist: "Shortlist",
  search: "Search",
  searchDialog: "Search FRAMESETU",
  searchPlaceholder: "Search styles, services or towns",
  searchClose: "Close search",
  searchTry: "Try “{q}”",
  jumpTo: "Jump to",
  groupPopular: "Popular",
  groupServices: "Services",
  groupStyles: "Styles",
  groupPlaces: "Places",
  noMatch: "No match yet.",
  soon: "Search results are built in the next update.",
  statement: "Every moment deserves its *frame.*",
  desc: { inspiration: "Fresh work from creators near you" },
  discover: "Discover",
  craftsTitle: "Browse by craft",
  craftPhoto: "Photography",
  craftFilm: "Films",
  craftBeauty: "Makeup",
  craftSalon: "Salon",
  themeLabel: "Appearance",
  kbdNavigate: "Navigate",
  kbdSelect: "Select",
  kbdClose: "Close",
};
const links = [
  { id: "inspiration", label: "Inspiration", href: "/#feed" },
  { id: "our-story", label: "Our Story", href: "/about" },
];

// What the server draws in the app: the logo, the links with their Discover button, and the panel.
const logo = (
  <Link href="/" className="hdr-logo" data-hdr-logo="" aria-label="FRAMESETU home">
    <svg role="img" aria-label="FRAMESETU" />
  </Link>
);
const nav = (
  <nav aria-label="Main" className="hdr-nav">
    <ul className="hdr-links">
      <li className="hdr-spot" aria-hidden="true" />
      <li className="hdr-drop">
        <button
          type="button"
          className="hdr-link"
          data-drop-trigger=""
          aria-expanded="false"
          aria-controls="mega"
        >
          Discover
        </button>
      </li>
      <li>
        <Link className="hdr-link" data-link-id="our-story" href="/about">
          Our Story
        </Link>
      </li>
    </ul>
  </nav>
);
const mega = (
  <div id="mega" className="hdr-mega" data-mega="" inert>
    <Link className="hdr-tile" data-link-id="inspiration" href="/#feed">
      Inspiration
    </Link>
    <button type="button" className="hdr-pop" data-popular="Wedding in Alibag">
      Wedding in Alibag
    </button>
  </div>
);

const suggestions = [
  { group: "services" as const, label: "Bridal Makeup" },
  { group: "places" as const, label: "Alibag" },
];

function bar(props: Partial<React.ComponentProps<typeof HeaderBar>> = {}) {
  return (
    <HeaderBar
      logo={logo}
      nav={nav}
      mega={mega}
      cta={
        <Link href="/join" className="hdr-cta">
          Join as a Creator
        </Link>
      }
      searchIcon={<svg aria-hidden="true" />}
      links={links}
      joinHref="/join"
      shortlistHref="/#creators"
      craftHref={null}
      copy={copy}
      suggestions={suggestions}
      popular={["Wedding in Alibag"]}
      {...props}
    />
  );
}
const setup = (props: Partial<React.ComponentProps<typeof HeaderBar>> = {}) => render(bar(props));

const menuButton = () => screen.getByRole("button", { name: /^(Menu|Close menu)$/ });
const sheet = () => document.getElementById("hdr-sheet") as HTMLElement;
const trigger = () => screen.getByRole("button", { name: "Discover" });
const panel = () => document.getElementById("mega") as HTMLElement;

describe("header menu", () => {
  it("starts closed, and the menu is not in the page until it is first used", () => {
    setup();
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
    expect(sheet()).toBeNull();
  });

  it("opens, lists the links and the call to action, renames the button and takes focus into the menu", async () => {
    setup();
    await userEvent.click(menuButton());
    await waitFor(() => expect(sheet()).not.toBeNull());
    expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
    const inside = within(sheet());
    expect(inside.getAllByRole("link").map((l) => l.getAttribute("href"))).toEqual([
      "/#feed",
      "/about",
      "/join",
    ]);
    expect(inside.getByRole("link", { name: "Join as a Creator" })).toBeInTheDocument();
    await waitFor(() => expect(inside.getByRole("link", { name: "Inspiration" })).toHaveFocus());
    expect(sheet()).not.toHaveAttribute("inert");
  });

  it("offers the four crafts as tiles when there is a Categories section to send them to", async () => {
    setup({ craftHref: "/#categories" });
    await userEvent.click(menuButton());
    await waitFor(() => expect(sheet()).not.toBeNull());
    const group = within(sheet()).getByRole("group", { name: "Browse by craft" });
    expect(
      within(group)
        .getAllByRole("link")
        .map((l) => l.textContent),
    ).toEqual(["Photography", "Films", "Makeup", "Salon"]);
  });

  it("makes the page behind inert while open, and reachable again after", async () => {
    setup();
    await userEvent.click(menuButton());
    await waitFor(() => expect(document.getElementById("page")).toHaveAttribute("inert"));
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(document.getElementById("page")).not.toHaveAttribute("inert"));
  });

  it("closes with Escape and returns focus to the menu button", async () => {
    setup();
    await userEvent.click(menuButton());
    await waitFor(() => expect(sheet()).not.toBeNull());
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(menuButton()).toHaveAttribute("aria-expanded", "false"));
    expect(menuButton()).toHaveFocus();
    expect(sheet()).toHaveAttribute("inert"); // closed and out of reach
  });

  it("closes when a link is tapped", async () => {
    setup();
    await userEvent.click(menuButton());
    await waitFor(() => expect(sheet()).not.toBeNull());
    await userEvent.click(within(sheet()).getByRole("link", { name: "Our Story" }));
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("has no menu button when there is nothing to put in it", () => {
    setup({
      links: [],
      joinHref: null,
      cta: null,
      shortlistHref: null,
      nav: null,
      mega: null,
      suggestions: [],
      popular: [],
    });
    expect(screen.queryByRole("button", { name: "Menu" })).toBeNull();
  });
});

describe("header links", () => {
  it("marks the page being viewed on the server-drawn links (read after mount, so the server HTML stays stable)", async () => {
    setup();
    const nav = screen.getByRole("navigation", { name: "Main" });
    await waitFor(() =>
      expect(within(nav).getByRole("link", { name: "Our Story" })).toHaveAttribute("aria-current", "page"),
    );
    expect(within(panel()).getByText("Inspiration")).not.toHaveAttribute("aria-current");
  });

  it("flags the call-to-action so the bar can tell it is there", () => {
    const { container, rerender } = setup();
    expect(container.querySelector(".hdr-bar")).toHaveAttribute("data-cta");
    rerender(bar({ joinHref: null, cta: null }));
    expect(container.querySelector(".hdr-bar")).not.toHaveAttribute("data-cta");
  });
});

describe("Discover panel", () => {
  it("starts closed and out of reach", () => {
    setup();
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(panel()).toHaveAttribute("inert");
  });

  it("opens on a click, stays open when hovered away, and closes on a second click", async () => {
    const { container } = setup();
    await userEvent.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(panel()).not.toHaveAttribute("inert");
    expect(container.querySelector(".hdr-bar")).toHaveAttribute("data-drop");
    await userEvent.hover(screen.getByRole("link", { name: "Our Story" }));
    await new Promise((r) => setTimeout(r, 220));
    expect(trigger()).toHaveAttribute("aria-expanded", "true"); // a click pins it
    await userEvent.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(panel()).toHaveAttribute("inert");
  });

  it("opens when hovered and closes when the pointer moves on", async () => {
    setup();
    await userEvent.hover(trigger());
    await waitFor(() => expect(trigger()).toHaveAttribute("aria-expanded", "true"));
    await userEvent.hover(screen.getByRole("link", { name: "Our Story" }));
    await waitFor(() => expect(trigger()).toHaveAttribute("aria-expanded", "false"), { timeout: 1500 });
  });

  it("opens with the arrow key, moves focus into the panel, and Escape closes it and returns focus", async () => {
    setup();
    trigger().focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(within(panel()).getByRole("link", { name: "Inspiration" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(trigger()).toHaveFocus();
  });

  it("closes on a click elsewhere in the page", async () => {
    setup();
    await userEvent.click(trigger());
    fireEvent.pointerDown(document.body);
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
  });

  it("sends a popular search to the palette, filled in", async () => {
    setup();
    await userEvent.click(trigger());
    await userEvent.click(screen.getByRole("button", { name: "Wedding in Alibag" }));
    const input = await screen.findByRole("combobox", { name: "Search" });
    expect(input).toHaveValue("Wedding in Alibag");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
  });
});

describe("search palette", () => {
  it("opens from the keyboard, filters real names, shows the honest note, and closes with Escape", async () => {
    setup();
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    const input = await screen.findByRole("combobox", { name: "Search" });
    const dialog = document.querySelector("dialog") as HTMLDialogElement;
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAttribute("data-instant"); // no animation for a keyboard-opened palette
    expect(within(dialog).getByRole("option", { name: "Inspiration" })).toBeInTheDocument(); // Jump to
    expect(within(dialog).getByRole("option", { name: "Wedding in Alibag" })).toBeInTheDocument(); // Popular

    await userEvent.type(input, "bri");
    expect(
      within(dialog)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Bridal Makeup"]);
    await userEvent.keyboard("{Enter}");
    expect(input).toHaveValue("Bridal Makeup");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Search results are built in the next update.",
    );

    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    await waitFor(() => expect(document.querySelector("dialog")).toBeNull());
  });

  it("cycles an example search in the empty box, and drops it once something is typed", async () => {
    setup();
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    const input = await screen.findByRole("combobox", { name: "Search" });
    const dialog = document.querySelector("dialog") as HTMLDialogElement;
    expect(dialog.querySelector(".hdr-pal-ph")).toHaveTextContent("Try “Wedding in Alibag”");
    await userEvent.type(input, "a");
    expect(dialog.querySelector(".hdr-pal-ph")).toBeNull();
  });

  it("opens from the button, not instantly animated away", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Search" }));
    await screen.findByRole("combobox");
    expect(document.querySelector("dialog")).not.toHaveAttribute("data-instant");
  });

  it("does not steal the slash key while typing in a field", () => {
    setup();
    document.body.insertAdjacentHTML("beforeend", '<input id="field" />');
    const field = document.getElementById("field") as HTMLInputElement;
    field.focus();
    fireEvent.keyDown(field, { key: "/" });
    expect(document.querySelector("dialog")).toBeNull();
    field.remove();
    fireEvent.keyDown(document.body, { key: "/" });
    return waitFor(() => expect(document.querySelector("dialog")).not.toBeNull());
  });

  it("jumps to a section or page from the list and closes", async () => {
    setup();
    fireEvent.keyDown(document, { key: "k", metaKey: true });
    const option = await screen.findByRole("option", { name: "Our Story" });
    await userEvent.click(option);
    expect(push).toHaveBeenCalledWith("/about");
    await waitFor(() => expect(document.querySelector("dialog")).toBeNull());
  });
});
