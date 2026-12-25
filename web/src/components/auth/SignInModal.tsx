"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { safeNextPath } from "@/lib/auth/next-path";
import type { SignInLabels } from "./sign-in-labels";
import type { SignInContext } from "./SignInForm";

/** The window's code (and its styles) are fetched only when someone is about to sign in, not with every page. */
const loadDialog = () => import("./SignInDialog");
const SignInDialog = dynamic(() => loadDialog().then((m) => m.SignInDialog), { ssr: false });

/** True for "/sign-in" and "/mr/sign-in": any language prefix is allowed. */
const isSignInPath = (pathname: string) => /^(\/[a-z]{2})?\/sign-in\/?$/.test(pathname);

/**
 * Sign in, as a modal. It opens (a) when any link to /sign-in is clicked, (b) when the address has
 * ?signin=1 (the old /sign-in page and the "please sign in" redirects send people there, with ?next= for
 * where to go afterwards and &reauth=1 when a fresh code is needed), and (c) on the event
 * "framesetu:signin". It is the one sign-in for everyone who is not on the team: a customer, an applicant and a
 * creator all sign in the same way (a creator is simply someone whose application was approved). Nobody picks a
 * role here. The FRAMESETU team has its own, unlinked page.
 */
export function SignInModal({
  labels,
  lang,
  channels,
}: {
  labels: SignInLabels;
  lang: string;
  channels: { phone: boolean; email: boolean };
}) {
  const [opened, setOpened] = useState<(SignInContext & { round: number }) | null>(null);

  const here = useCallback(
    () => safeNextPath(`${window.location.pathname}${window.location.search}`, "/"),
    [],
  );
  const open = useCallback((ctx: SignInContext) => setOpened((cur) => ({ ...ctx, round: (cur?.round ?? 0) + 1 })), []);

  // Links to /sign-in open the modal where the person is, instead of leaving the page.
  useEffect(() => {
    const signInLink = (e: Event) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.origin !== window.location.origin) return null;
      return isSignInPath(a.pathname) ? a : null;
    };
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = signInLink(e);
      if (!a) return;
      e.preventDefault();
      const query = new URL(a.href).searchParams;
      open({
        next: safeNextPath(query.get("next"), isSignInPath(window.location.pathname) ? "/" : here()),
        reauth: query.get("reauth") === "1",
      });
    };
    // A pointer, a finger or the keyboard on a sign-in link means it will be needed: fetch it then.
    const warm = (e: Event) => {
      if (signInLink(e)) void loadDialog();
    };
    const onEvent = () => open({ next: here(), reauth: false });
    // In the capture phase: it runs before the framework's own link handling, which would otherwise navigate.
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerover", warm, { passive: true });
    document.addEventListener("touchstart", warm, { passive: true });
    document.addEventListener("focusin", warm);
    window.addEventListener("framesetu:signin", onEvent);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerover", warm);
      document.removeEventListener("touchstart", warm);
      document.removeEventListener("focusin", warm);
      window.removeEventListener("framesetu:signin", onEvent);
    };
  }, [here, open]);

  // ?signin=1 in the address opens it. Read once the page is live (and on back/forward), straight from the
  // address bar: reading it through the router would let a server answer swap the whole modal for its
  // loading state and wipe what the person has typed.
  useEffect(() => {
    const read = () => {
      const q = new URLSearchParams(window.location.search);
      if (q.get("signin") !== "1") return;
      setOpened((cur) => cur ?? { next: safeNextPath(q.get("next"), "/"), reauth: q.get("reauth") === "1", round: 1 });
    };
    const id = window.requestAnimationFrame(read);
    window.addEventListener("popstate", read);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener("popstate", read);
    };
  }, []);

  const onClosed = useCallback(() => {
    setOpened(null);
    // Take ?signin=1 (and its friends) out of the address, without adding a history entry.
    const url = new URL(window.location.href);
    if (url.searchParams.has("signin")) {
      for (const k of ["signin", "next", "reauth"]) url.searchParams.delete(k);
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);

  // Nothing is drawn while it is closed, so the page carries no empty dialog.
  if (!opened) return null;
  return <SignInDialog labels={labels} lang={lang} channels={channels} ctx={opened} round={opened.round} onClosed={onClosed} />;
}
