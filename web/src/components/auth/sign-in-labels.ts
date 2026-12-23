import type { Translate } from "@/i18n/translator";
import type { SignInErrorCode } from "@/app/[lang]/sign-in/state";

export type SignInLabels = {
  welcome: string;
  panelLead: string;
  points: string[];
  close: string;
  /** Contains {n}. */
  stepOf: string;
  title: string;
  lead: string;
  reauthNotice: string;
  phoneLabel: string;
  phonePrefix: string;
  phoneHint: string;
  emailLabel: string;
  emailHint: string;
  emailOptLabel: string;
  emailOptHint: string;
  phoneHintEmail: string;
  sendCode: string;
  sending: string;
  codeLabel: string;
  /** Contains {target}. */
  codeHint: string;
  /** Contains {target}. */
  codeSent: string;
  verify: string;
  verifying: string;
  /** Contains {seconds}. */
  resendIn: string;
  resendReady: string;
  resend: string;
  changePhone: string;
  changeEmail: string;
  successTitle: string;
  /** Contains {who}. */
  signedInAs: string;
  /** Contains {roles}. */
  roles: string;
  demoNotice: string;
  continue: string;
  signOut: string;
  devHelp: string;
  devHelpText: string;
  devInbox: string;
  errors: Record<SignInErrorCode, string>;
};

const ERROR_CODES: SignInErrorCode[] = [
  "phoneEmpty",
  "phoneInvalid",
  "emailInvalid",
  "tooMany",
  "sendFailed",
  "codeInvalid",
  "codeWrong",
  "tooManyTries",
  "generic",
];

/** The words of the sign-in modal, resolved on the server so the browser gets plain strings. */
export function buildSignInLabels(t: Translate): SignInLabels {
  return {
    welcome: t("signIn.welcome"),
    panelLead: t("signIn.panelLead"),
    points: [t("signIn.p1"), t("signIn.p2"), t("signIn.p3")],
    close: t("signIn.close"),
    stepOf: t("signIn.stepOf", { n: "{n}" }),
    title: t("signIn.title"),
    lead: t("signIn.lead"),
    reauthNotice: t("signIn.reauthNotice"),
    phoneLabel: t("signIn.phoneLabel"),
    phonePrefix: t("signIn.phonePrefix"),
    phoneHint: t("signIn.phoneHint"),
    emailLabel: t("signIn.emailLabel"),
    emailOptLabel: t("signIn.emailOptLabel"),
    emailOptHint: t("signIn.emailOptHint"),
    phoneHintEmail: t("signIn.phoneHintEmail"),
    emailHint: t("signIn.emailHint"),
    sendCode: t("signIn.sendCode"),
    sending: t("signIn.sending"),
    codeLabel: t("signIn.codeLabel"),
    codeHint: t("signIn.codeHint", { target: "{target}" }),
    codeSent: t("signIn.codeSent", { target: "{target}" }),
    verify: t("signIn.verify"),
    verifying: t("signIn.verifying"),
    resendIn: t("signIn.resendIn", { seconds: "{seconds}" }),
    resendReady: t("signIn.resendReady"),
    resend: t("signIn.resend"),
    changePhone: t("signIn.changePhone"),
    changeEmail: t("signIn.changeEmail"),
    successTitle: t("signIn.successTitle"),
    signedInAs: t("signIn.signedInAs", { who: "{who}" }),
    roles: t("signIn.roles", { roles: "{roles}" }),
    demoNotice: t("signIn.demoNotice"),
    continue: t("signIn.continue"),
    signOut: t("signIn.signOut"),
    devHelp: t("signIn.devHelp"),
    devHelpText: t("signIn.devHelpText"),
    devInbox: t("signIn.devInbox"),
    errors: Object.fromEntries(ERROR_CODES.map((code) => [code, t(`signIn.errors.${code}`)])) as Record<
      SignInErrorCode,
      string
    >,
  };
}
