import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { isDevLike } from "@/config/env";
import { site } from "@/config/site";
import { getTranslator } from "@/i18n/messages";
import { localizedPath, type Locale } from "@/i18n/config";
import { buttonClass } from "@/components/ui/Button";
import { safeNextPath } from "@/lib/auth/next-path";
import { maskEmail, maskPhone } from "@/lib/auth/phone";
import { getCurrentUser } from "@/lib/auth/user";
import { availableChannels } from "@/lib/otp/channels";
import { signOutAction } from "./actions";
import { SignInForm, type SignInLabels } from "./SignInForm";
import type { Translate } from "@/i18n/translator";
import type { SignInErrorCode } from "./state";

export const metadata: Metadata = {
  title: "Sign in",
  // Private page: never in search results, in every environment (robots.txt also disallows it).
  robots: { index: false, follow: false },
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

function buildLabels(t: Translate): SignInLabels {
  return {
    phoneLabel: t("signIn.phoneLabel"),
    phonePrefix: t("signIn.phonePrefix"),
    phoneHint: t("signIn.phoneHint"),
    emailLabel: t("signIn.emailLabel"),
    emailHint: t("signIn.emailHint"),
    sendCode: t("signIn.sendCode"),
    sending: t("signIn.sending"),
    useEmail: t("signIn.useEmail"),
    usePhone: t("signIn.usePhone"),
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
    errors: Object.fromEntries(ERROR_CODES.map((code) => [code, t(`signIn.errors.${code}`)])) as Record<
      SignInErrorCode,
      string
    >,
  };
}

export default async function SignInPage({ searchParams }: PageProps<"/[lang]/sign-in">) {
  const { t, locale } = await getTranslator();

  return (
    <div className="wrap py-12 sm:py-20">
      <div className="mx-auto w-full max-w-[440px]">
        <p className="type-eyebrow">{t("signIn.eyebrow")}</p>
        <h1 className="mt-3 type-h2 text-balance">{t("signIn.title")}</h1>
        <p className="mt-4 text-muted">{t("signIn.lead")}</p>

        <div className="mt-8 rounded-panel border border-line bg-card p-5 sm:p-7">
          {/* The form is static; who is signed in is read from the request's cookies, so it streams in. */}
          <Suspense fallback={<div className="min-h-[220px]" aria-busy="true" />}>
            <SignInPanel searchParams={searchParams} t={t} locale={locale} />
          </Suspense>
        </div>

        {isDevLike ? <DevHelp locale={locale} /> : null}
      </div>
    </div>
  );
}

async function SignInPanel({
  searchParams,
  t,
  locale,
}: {
  searchParams: PageProps<"/[lang]/sign-in">["searchParams"];
  t: Translate;
  locale: Locale;
}) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const next = safeNextPath(first(params.next), "/sign-in");
  const reauth = first(params.reauth) === "1";
  const user = await getCurrentUser();

  if (user && !reauth) {
    const who =
      user.fullName ?? (user.phone ? maskPhone(user.phone) : user.email ? maskEmail(user.email) : "");
    return (
      <div className="flex flex-col gap-5" data-testid="signed-in">
        <h2 className="type-h3-card">{t("signIn.signedInTitle")}</h2>
        <div className="flex flex-col gap-1 text-sm text-muted">
          <p>{t("signIn.signedInAs", { who })}</p>
          <p>{t("signIn.roles", { roles: user.roles.join(", ") })}</p>
          {user.isDemo ? <p>{t("signIn.demoNotice")}</p> : null}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href={localizedPath(locale, next === "/sign-in" ? "/" : next)}
            className={buttonClass("primary", "w-full sm:w-auto")}
          >
            {t("signIn.continue")}
          </Link>
          <form action={signOutAction}>
            <input type="hidden" name="lang" value={locale} />
            <button type="submit" className={buttonClass("outline", "w-full sm:w-auto")}>
              {t("signIn.signOut")}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {reauth ? (
        <p role="status" className="rounded-card border border-line bg-surface-2 p-3 text-sm">
          {t("signIn.reauthNotice")}
        </p>
      ) : null}
      <SignInForm labels={buildLabels(t)} next={next} lang={locale} channels={availableChannels()} />
    </div>
  );
}

/** Developer help (local and staging only): where the codes appear and which demo numbers exist. */
function DevHelp({ locale }: { locale: Locale }) {
  const demo = [
    ["Customer", "00000 00001"],
    ["Admin", "00000 00002"],
    ["Creator (photography)", "00000 00101"],
    ["Creator (beauty)", "00000 00107"],
  ] as const;
  return (
    <aside
      aria-label="Developer help"
      className="mt-8 rounded-card border border-line bg-surface-2 p-4 text-sm text-muted"
    >
      <p className="mb-2 type-label text-accent">Developer help (not shown on the real site)</p>
      <p>
        No text message is sent here. The code appears on the{" "}
        <Link
          href={localizedPath(locale, "/dev/outbox")}
          className="text-ink underline underline-offset-4 hover:text-accent"
          target="_blank"
        >
          developer code inbox
        </Link>
        . Demo accounts (type the number after +91):
      </p>
      <ul className="mt-2 list-disc pl-5">
        {demo.map(([who, number]) => (
          <li key={who}>
            {who}: <span className="text-ink">{number}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2">{site.name} demo data is removed before launch.</p>
    </aside>
  );
}
