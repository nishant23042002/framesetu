import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { localizedPath } from "@/i18n/config";
import { getTranslator } from "@/i18n/messages";
import { safeNextPath } from "@/lib/auth/next-path";

export const metadata: Metadata = {
  title: "Sign in",
  // Private: never in search results, in every environment (robots.txt also disallows it).
  robots: { index: false, follow: false },
};

/**
 * Signing in is a modal now, not a page. This address stays because the "please sign in" redirects
 * (src/lib/auth/guards.ts) and old links point here: it sends the visitor to the home page with the modal
 * open (?signin=1), keeping where they were going (?next=) and the "fresh code" request (?reauth=1).
 */
export default function SignInPage({ searchParams }: PageProps<"/[lang]/sign-in">) {
  return (
    <Suspense fallback={null}>
      <GoHome searchParams={searchParams} />
    </Suspense>
  );
}

async function GoHome({
  searchParams,
}: {
  searchParams: PageProps<"/[lang]/sign-in">["searchParams"];
}): Promise<null> {
  const { locale } = await getTranslator();
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

  const query = new URLSearchParams({ signin: "1" });
  const next = safeNextPath(first(params.next), "/");
  if (next !== "/") query.set("next", next);
  if (first(params.reauth) === "1") query.set("reauth", "1");
  redirect(`${localizedPath(locale, "/")}?${query}`);
  return null;
}
