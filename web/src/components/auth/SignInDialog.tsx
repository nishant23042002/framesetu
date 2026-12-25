"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { currentUserAction, signOutAction } from "@/app/[lang]/(site)/sign-in/actions";
import type { SignedInInfo } from "@/app/[lang]/(site)/sign-in/state";
import { CloseIcon } from "@/components/ui/icons";
import { announceSessionChange } from "@/lib/auth/use-session";
import { rememberContact } from "@/lib/contact-memory";
import { destinationAfterSignIn } from "@/lib/auth/role-home";
import type { SignInLabels } from "./sign-in-labels";
import { SignInSteps, type SignInContext } from "./SignInForm";
import { Welcome } from "./Welcome";

const CLOSE_MS = 200;

/**
 * The window itself. A real <dialog>, so the page behind it is inert and Escape closes it: a card in the middle
 * on a wide screen, a sheet from the bottom on a phone.
 */
export function SignInDialog({
  labels,
  lang,
  channels,
  ctx,
  round,
  onClosed,
}: {
  labels: SignInLabels;
  lang: string;
  channels: { phone: boolean; email: boolean };
  ctx: SignInContext;
  /** Counts openings, so each one starts with a clean form. */
  round: number;
  onClosed: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [closing, setClosing] = useState(false);

  // Show the real dialog, and keep the page behind it from scrolling.
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (!el.open) el.showModal();
    document.documentElement.classList.add("scroll-locked");
    requestAnimationFrame(() => el.querySelector<HTMLElement>("[data-autofocus]")?.focus());
  }, [round]);
  useEffect(() => () => document.documentElement.classList.remove("scroll-locked"), []);

  // A phone keyboard covers the bottom of the page without resizing it, which hid the sheet. While the modal
  // is open, fit it to the part of the screen that is really visible (the visual viewport), compact it when
  // the keyboard is up, and keep the field being typed in on screen.
  useEffect(() => {
    const el = dialog.current;
    const vv = window.visualViewport;
    if (!el || !vv) return;
    const fit = () => {
      el.style.setProperty("--si-h", `${vv.height}px`);
      el.style.setProperty("--si-top", `${vv.offsetTop}px`);
      const keyboard = vv.height < window.innerHeight * 0.78;
      if (keyboard) el.setAttribute("data-kb", "");
      else el.removeAttribute("data-kb");
    };
    const reveal = (e: FocusEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && t.matches("input, textarea")) {
        window.setTimeout(() => t.scrollIntoView({ block: "center", behavior: "smooth" }), 320);
      }
    };
    fit();
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    el.addEventListener("focusin", reveal);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
      el.removeEventListener("focusin", reveal);
    };
  }, [round]);

  const requestClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(onClosed, CLOSE_MS);
  }, [closing, onClosed]);

  return (
    <dialog
      ref={dialog}
      className="si"
      data-lenis-prevent=""
      data-closing={closing ? "true" : undefined}
      aria-labelledby="si-title"
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div className="si-card">
        <div className="si-bar">
          <span className="si-mark" aria-hidden="true">
            FRAMESETU
          </span>
          <button type="button" className="si-x" aria-label={labels.close} onClick={requestClose}>
            <CloseIcon />
          </button>
        </div>
        <div className="si-main">
          <Body key={round} labels={labels} lang={lang} channels={channels} ctx={ctx} />
        </div>
      </div>
    </dialog>
  );
}

function Body({
  labels,
  lang,
  channels,
  ctx,
}: {
  labels: SignInLabels;
  lang: string;
  channels: { phone: boolean; email: boolean };
  ctx: SignInContext;
}) {
  const [user, setUser] = useState<SignedInInfo | null>(null);
  const [formKey, setFormKey] = useState(0);

  // Already signed in? Say so (unless a fresh code was asked for).
  useEffect(() => {
    if (ctx.reauth) return;
    let live = true;
    currentUserAction()
      .then((u) => live && setUser(u))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [ctx.reauth]);

  if (user) {
    return (
      <Welcome
        labels={labels}
        info={user}
        goTo={destinationAfterSignIn(user.roles, ctx.next === "/sign-in" ? "/" : ctx.next)}
        lang={lang}
        onSignOut={async () => {
          await signOutAction();
          rememberContact(null);
          announceSessionChange();
          setUser(null);
          setFormKey((k) => k + 1);
        }}
      />
    );
  }

  return <SignInSteps key={formKey} labels={labels} lang={lang} channels={channels} ctx={ctx} portal="public" />;
}
