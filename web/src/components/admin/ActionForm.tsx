"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import type { ActionResult } from "@/lib/admin/result";
import { useConsole } from "./ConsoleProvider";

/**
 * A console form that keeps what was typed. It calls the server action itself (no page navigation), asks for a new
 * sign-in code in place when the action says one is needed, and then sends the same answers again.
 *
 * A submit button with data-confirm="…" asks before anything happens (data-confirm-title, data-confirm-label and
 * data-danger are optional).
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnDone,
  label,
}: {
  action: (formData: FormData) => Promise<ActionResult>;
  children: ReactNode;
  className?: string;
  /** For "add new" forms: clear the fields after it worked. */
  resetOnDone?: boolean;
  label?: string;
}) {
  const router = useRouter();
  const { requestReauth, confirm, notify } = useConsole();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const data = new FormData(form);
    if (submitter?.name) data.set(submitter.name, submitter.value);

    if (submitter?.dataset.confirm) {
      const yes = await confirm({
        title: submitter.dataset.confirmTitle ?? "Are you sure?",
        text: submitter.dataset.confirm,
        confirmLabel: submitter.dataset.confirmLabel ?? submitter.textContent?.trim() ?? "Yes",
        danger: submitter.dataset.danger !== undefined,
      });
      if (!yes) return;
    }

    setBusy(true);
    setError(null);
    try {
      let result = await action(data);
      if (!result.ok && result.reauth) {
        if (!(await requestReauth())) return setError("Nothing was changed. A new code is needed for this.");
        result = await action(data);
      }
      if (!result.ok) return setError(result.error);
      notify(result.message);
      if (resetOnDone) form.reset();
      if (result.goTo) router.push(result.goTo);
      else router.refresh();
    } catch (problem) {
      unstable_rethrow(problem);
      setError("That did not work. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={className} onSubmit={onSubmit} aria-label={label} aria-busy={busy || undefined}>
      <fieldset className="pt-fieldset" disabled={busy}>
        {children}
      </fieldset>
      {error ? (
        <p className="pt-err" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
