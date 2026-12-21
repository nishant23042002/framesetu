/**
 * Shared by the sign-in action (server) and the form (browser). Kept free of server code so the form
 * can import its types and starting state.
 */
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
  | "generic";

export type SignInState = {
  step: "ask" | "code";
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
};

export const initialSignInState: SignInState = {
  step: "ask",
  channel: "phone",
  target: "",
  maskedTarget: "",
  resendAt: 0,
  error: null,
  sentCount: 0,
};
