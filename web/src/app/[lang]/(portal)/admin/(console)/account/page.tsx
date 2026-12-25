import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { SessionCard } from "@/components/admin/SessionCard";
import { Card, Chip, PageHead } from "@/components/admin/ui";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { ROLE_LABEL } from "@/lib/admin/labels";
import { requireStaff } from "@/lib/auth/guards";
import { SESSION_UNTIL_COOKIE } from "@/lib/supabase/cookie-options";
import { saveOwnNameAction } from "./actions";

export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };

export default function AccountPage() {
  return (
    <div className="pt-page">
      <Suspense fallback={null}>
        <Body />
      </Suspense>
    </div>
  );
}

async function Body() {
  const locale = await getLocale();
  const user = await requireStaff(localizedPath(locale, "/admin/account"), locale);
  const until = Number((await cookies()).get(SESSION_UNTIL_COOKIE)?.value);

  return (
    <>
      <PageHead eyebrow="Team console" title="My account" />
      <Card title="You">
        <dl className="pt-facts">
          <div>
            <dt>Email</dt>
            <dd>{user.email ?? "None"}</dd>
          </div>
          <div>
            <dt>Mobile</dt>
            <dd>{user.phone ?? "None"}</dd>
          </div>
          <div>
            <dt>Roles</dt>
            <dd>
              <span className="pt-row">
                {user.roles
                  .filter((r) => r !== "customer")
                  .map((r) => (
                    <Chip key={r} tone="ok">
                      {ROLE_LABEL[r] ?? r}
                    </Chip>
                  ))}
              </span>
            </dd>
          </div>
        </dl>
        <ActionForm action={saveOwnNameAction} className="pt-form" label="Your display name">
          <label className="pt-field">
            <span>Display name</span>
            <input name="full_name" defaultValue={user.fullName ?? ""} maxLength={80} />
          </label>
          <div className="pt-row">
            <button type="submit" className="pt-btn pt-btn-quiet">
              Save name
            </button>
          </div>
        </ActionForm>
      </Card>
      <Card title="Security">
        <SessionCard until={Number.isFinite(until) && until > 0 ? until * 1000 : null} />
      </Card>
    </>
  );
}
