import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { SignInForm } from "@/components/auth/SignInModal";
import { buildSignInLabels } from "@/components/auth/sign-in-labels";
import { getTranslator } from "@/i18n/messages";
import { availableChannels } from "@/lib/otp/channels";

/**
 * The team's own sign-in page (/admin/login). It is not linked from the public website. The same code check as
 * everywhere, but this door admits only the team: anyone else is refused after the code, and no session is left
 * behind. (Creators have no door of their own: they use the website's sign-in.)
 */
export async function PortalLogin({
  next,
  reauth,
  title,
  lead,
}: {
  next: string;
  reauth: boolean;
  title: string;
  lead: string;
}) {
  const { t, locale } = await getTranslator();
  return (
    <div className="pt-login">
      <div className="pt-login-card si-card-flat">
        <Link className="pt-login-brand" href="/" aria-label="FRAMESETU, the website">
          <span className="pt-wm"><Wordmark label="FRAMESETU" className="block h-auto w-full" /></span>
        </Link>
        <div className="si-main si-main-flat">
          <SignInForm
            portal="staff"
            labels={buildSignInLabels(t)}
            lang={locale}
            channels={availableChannels()}
            ctx={{ next, reauth }}
            title={title}
            lead={lead}
          />
        </div>
      </div>
      <p className="pt-login-note">Authorised use only. Every sign-in to this console is recorded.</p>
    </div>
  );
}
