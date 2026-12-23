/**
 * What a person gave when they signed in (mobile number and optional email), kept in this browser only so the
 * enquiry form can fill them in. Nothing here is a secret from the person it belongs to; it is cleared on sign out.
 */
const KEY = "framesetu.contact";
export const CONTACT_EVENT = "framesetu:contact";

export type RememberedContact = { phone: string; email: string };

export function readContact(): RememberedContact | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<RememberedContact>;
    return {
      phone: typeof v.phone === "string" ? v.phone : "",
      email: typeof v.email === "string" ? v.email : "",
    };
  } catch {
    return null;
  }
}

export function rememberContact(contact: RememberedContact | null) {
  try {
    if (contact && (contact.phone || contact.email))
      window.localStorage.setItem(KEY, JSON.stringify(contact));
    else window.localStorage.removeItem(KEY);
  } catch {
    /* private mode: the form simply stays empty */
  }
  window.dispatchEvent(new Event(CONTACT_EVENT));
}
