import type { Translate } from "@/i18n/translator";
import type { SignInErrorCode } from "@/app/[lang]/(site)/sign-in/state";

/** The words of the welcome view (messages "welcome.*"). */
export type WelcomeLabels = Record<
  "morning"
  | "afternoon"
  | "evening"
  | "hello"
  | "titleNew"
  | "titleBack"
  | "titleBackNoName"
  | "titleTeam"
  | "lineCreator"
  | "lineTeam"
  | "verifiedPhone"
  | "verifiedEmail"
  | "nameLabel"
  | "nameHint"
  | "nameSave"
  | "nameSaving"
  | "nameSaved"
  | "nameError"
  | "statusSubmitted"
  | "statusChanges"
  | "statusDeclined"
  | "quickTitle"
  | "shortlist"
  | "shortlistCount"
  | "account"
  | "accountNote"
  | "browse"
  | "browseNote",
  string
>;

export type SignInLabels = {
  welcomeCard: WelcomeLabels;
  mobileOptLabel: string;
  mobileOptHint: string;
  emailPrimaryHint: string;
  close: string;
  title: string;
  lead: string;
  leadEmail: string;
  codeTitle: string;
  reauthNotice: string;
  phoneLabel: string;
  phonePrefix: string;
  emailLabel: string;
  emailOptLabel: string;
  emailOptHint: string;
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
  openAdmin: string;
  openCreator: string;
  applyCreator: string;
  viewApplication: string;
  signOut: string;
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
  "useStaffPortal",
  "notStaff",
  "generic",
];

/** The words of the sign-in modal, resolved on the server so the browser gets plain strings. */
export function buildSignInLabels(t: Translate): SignInLabels {
  return {
    welcomeCard: {
      morning: t("welcome.morning"),
      afternoon: t("welcome.afternoon"),
      evening: t("welcome.evening"),
      hello: t("welcome.hello"),
      titleNew: t("welcome.titleNew"),
      titleBack: t("welcome.titleBack", { greeting: "{greeting}", name: "{name}" }),
      titleBackNoName: t("welcome.titleBackNoName"),
      titleTeam: t("welcome.titleTeam"),
      lineCreator: t("welcome.lineCreator"),
      lineTeam: t("welcome.lineTeam"),
      verifiedPhone: t("welcome.verifiedPhone"),
      verifiedEmail: t("welcome.verifiedEmail"),
      nameLabel: t("welcome.nameLabel"),
      nameHint: t("welcome.nameHint"),
      nameSave: t("welcome.nameSave"),
      nameSaving: t("welcome.nameSaving"),
      nameSaved: t("welcome.nameSaved", { name: "{name}" }),
      nameError: t("welcome.nameError"),
      statusSubmitted: t("welcome.statusSubmitted"),
      statusChanges: t("welcome.statusChanges"),
      statusDeclined: t("welcome.statusDeclined"),
      quickTitle: t("welcome.quickTitle"),
      shortlist: t("welcome.shortlist"),
      shortlistCount: t("welcome.shortlistCount", { n: "{n}" }),
      account: t("welcome.account"),
      accountNote: t("welcome.accountNote"),
      browse: t("welcome.browse"),
      browseNote: t("welcome.browseNote"),
    },
    mobileOptLabel: t("signIn.mobileOptLabel"),
    mobileOptHint: t("signIn.mobileOptHint"),
    emailPrimaryHint: t("signIn.emailPrimaryHint"),
    close: t("signIn.close"),
    title: t("signIn.title"),
    lead: t("signIn.lead"),
    leadEmail: t("signIn.leadEmail"),
    codeTitle: t("signIn.codeTitle"),
    reauthNotice: t("signIn.reauthNotice"),
    phoneLabel: t("signIn.phoneLabel"),
    phonePrefix: t("signIn.phonePrefix"),
    emailLabel: t("signIn.emailLabel"),
    emailOptLabel: t("signIn.emailOptLabel"),
    emailOptHint: t("signIn.emailOptHint"),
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
    openAdmin: t("signIn.openAdmin"),
    openCreator: t("signIn.openCreator"),
    applyCreator: t("signIn.applyCreator"),
    viewApplication: t("signIn.viewApplication"),
    signOut: t("signIn.signOut"),
    errors: Object.fromEntries(ERROR_CODES.map((code) => [code, t(`signIn.errors.${code}`)])) as Record<
      SignInErrorCode,
      string
    >,
  };
}
