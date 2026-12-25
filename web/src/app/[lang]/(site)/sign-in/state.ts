/**
 * Shared by the sign-in action (server) and the form (browser). Kept free of server code so the form
 * can import its types and starting state.
 */
import type { CreatorStatus } from "@/lib/auth/role-home";

export type SignInChannel = "phone" | "email";

export type SignInErrorCode =
  | "phoneEmpty"
  | "phoneInvalid"
  | "emailInvalid"
  | "tooMany"
  | "sendFailed"
  | "codeInvalid"
  | "codeWrong"
  | "tooManyTries"
  | "useStaffPortal"
  | "notStaff"
  | "generic";

/** Who has just signed in (or is already signed in), for the confirmation view. Nothing private: the contact is masked. */
export type SignedInInfo = {
  /** The name when given, otherwise the masked mobile number or email. */
  who: string;
  /** The full name, or null when the person has not told us yet. */
  name: string | null;
  /** True in the first few minutes of a new account, for "welcome" instead of "welcome back". */
  firstTime: boolean;
  /** The contact that was proven with a code. */
  verified: "phone" | "email" | null;
  /** Unread notifications. */
  unread: number;
  roles: string[];
  /** Where this person's own area is ("/admin", "/creator" or "/"), so the window can offer the right next step. */
  home: string;
  /** Where this person is on the way to being a creator (never chosen at sign-in): none, applied, or a creator. */
  creator: CreatorStatus;
  isDemo: boolean;
  /** The person's own details, handed back to them so the enquiry form can fill itself in. "" when not given. */
  phone: string;
  email: string;
};

export type SignInState = {
  step: "ask" | "code" | "done";
  channel: SignInChannel;
  /** The normalised number (E.164) or email the code went to. */
  target: string;
  /** The same, partly hidden, for display. */
  maskedTarget: string;
  /** When a new code may be asked for, in milliseconds since 1970 (browser clock). */
  resendAt: number;
  error: SignInErrorCode | null;
  /** True once a code was sent (also after "send again"), so the page can announce it. */
  sentCount: number;
  /** Set when the step is "done": who signed in, and where "Continue" goes. */
  signedIn: SignedInInfo | null;
  goTo: string;
  /** Counts the server's answers, so the form can react to each one (clear the code, shake the boxes). */
  tick: number;
  /** What was typed on the first step (national 10 digits, and the optional email), carried to the next steps. */
  phone: string;
  email: string;
};

export const initialSignInState: SignInState = {
  step: "ask",
  channel: "phone",
  target: "",
  maskedTarget: "",
  resendAt: 0,
  error: null,
  sentCount: 0,
  signedIn: null,
  goTo: "/",
  tick: 0,
  phone: "",
  email: "",
};
