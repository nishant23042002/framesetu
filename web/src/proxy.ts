import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, locales } from "@/i18n/config";

/**
 * Language URLs. The default language (English) has no prefix: "/about" is served from
 * app/[lang]/about with lang = "en". Other languages are prefixed ("/mr/about") once they ship.
 *
 *  - "/en/about" is not the canonical address, so it redirects to "/about" (one address per page).
 *  - "/about" is rewritten to "/en/about" inside Next.js; the address bar keeps "/about".
 *  - Files (anything with a dot), "/api" and "/_next" are left alone.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1];

  if (first === defaultLocale) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(defaultLocale.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }

  if (first && (locales as readonly string[]).includes(first)) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
