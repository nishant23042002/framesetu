/**
 * What every team action answers. `reauth` means "a fresh sign-in code is needed": the page keeps what was typed,
 * asks for the code in place and sends the same answers again.
 */
export type ActionResult =
  | { ok: true; message: string; goTo?: string }
  | { ok: false; error: string; reauth?: boolean };

export const done = (message: string, goTo?: string): ActionResult => ({ ok: true, message, ...(goTo ? { goTo } : {}) });
export const refused = (error: string): ActionResult => ({ ok: false, error });
export const needsFreshCode = (): ActionResult => ({ ok: false, reauth: true, error: "Enter a new sign-in code to confirm this." });
