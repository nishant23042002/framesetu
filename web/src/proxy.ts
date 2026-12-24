import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isProduction } from "@/config/env";
import { HOME_VARIANTS } from "@/config/home";
import { loginForPrivatePath, securityHeaders } from "@/lib/security/headers";
import { defaultLocale, locales } from "@/i18n/config";
import {
  SESSION_UNTIL_COOKIE,
  authCookieOptions,
  effectiveCookieMaxAge,
  isSupabaseAuthCookie,
} from "@/lib/supabase/cookie-options";

/**
 * Runs before every page request. Two jobs:
 *
 * 1. Language URLs. The default language (English) has no prefix: "/about" is served from
 *    app/[lang]/about with lang = "en". Other languages are prefixed ("/mr/about") once they ship.
 *      - "/en/about" is not the canonical address, so it redirects to "/about" (one address per page).
 *      - "/about" is rewritten to "/en/about" inside Next.js; the address bar keeps "/about".
 *      - Files (anything with a dot), "/api" and "/_next" are left alone.
 *
 * 2. Sessions. A person who is signed in has Supabase's session cookies. Here the session's end time
 *    is enforced (customers 30 days, staff 12 hours, see src/lib/auth/session.ts) and the short-lived
 *    access token is refreshed, so pages always see a valid one. Visitors with no session cookie cost
 *    nothing: this step is skipped.
 */
type CookieToSet = { name: string; value: string; options: Parameters<NextResponse["cookies"]["set"]>[2] };

async function refreshSession(request: NextRequest): Promise<CookieToSet[]> {
  const authCookies = request.cookies.getAll().filter((c) => isSupabaseAuthCookie(c.name));
  if (authCookies.length === 0) return [];

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return [];

  const nowSeconds = Math.floor(Date.now() / 1000);
  const until = Number(request.cookies.get(SESSION_UNTIL_COOKIE)?.value);

  // No end time, or the end time has passed: the session is over. Remove every sign-in cookie.
  if (!Number.isFinite(until) || until <= nowSeconds) {
    const removals: CookieToSet[] = [...authCookies.map((c) => c.name), SESSION_UNTIL_COOKIE].map((name) => ({
      name,
      value: "",
      options: { ...authCookieOptions(), maxAge: 0 },
    }));
    for (const { name } of removals) request.cookies.delete(name);
    return removals;
  }

  // Refresh the access token if it is close to ending. New cookies keep the same end time.
  const toSet: CookieToSet[] = [];
  const supabase = createServerClient(url, anonKey, {
    cookieOptions: authCookieOptions(until - nowSeconds),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies) => {
        for (const { name, value, options } of cookies) {
          request.cookies.set(name, value);
          const maxAge = effectiveCookieMaxAge({
            requested: options.maxAge,
            explicit: until - nowSeconds,
            nowSeconds,
          });
          toSet.push({ name, value, options: { ...options, ...authCookieOptions(), maxAge } });
        }
      },
    },
  });
  await supabase.auth.getSession();
  return toSet;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1];

  // The prebuilt home variants are an implementation detail: "/h/3" and "/en/h/3" go to "/".
  if (/^\/(en\/)?h(\/|$)/.test(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url, 307);
  }

  if (first === defaultLocale) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(defaultLocale.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }

  const sessionCookies = await refreshSession(request);

  // The team's console and the creator area need a session before anything is even rendered. (Each page then
  // checks the person's role; this only turns a signed-out visitor away early, to the area's own sign-in page.)
  const bare = first && (locales as readonly string[]).includes(first) ? pathname.slice(first.length + 1) || "/" : pathname;
  const login = loginForPrivatePath(bare);
  if (login && !request.cookies.getAll().some((c) => isSupabaseAuthCookie(c.name))) {
    const url = request.nextUrl.clone();
    url.pathname = login;
    url.search = `?next=${encodeURIComponent(bare + request.nextUrl.search)}`;
    const redirect = NextResponse.redirect(url, 307);
    for (const [k, v] of Object.entries(securityHeaders({ production: isProduction, pathname: bare }))) redirect.headers.set(k, v);
    for (const { name, value, options } of sessionCookies) redirect.cookies.set(name, value, options);
    return redirect;
  }

  let response: NextResponse;
  if (first && (locales as readonly string[]).includes(first)) {
    response = NextResponse.next({ request });
  } else {
    const url = request.nextUrl.clone();
    // The home page is one of HOME_VARIANTS prebuilt pages, picked at random for every visit, so the
    // first style card differs from visit to visit and each page is still static and fast (BRIEF 8.7).
    url.pathname =
      pathname === "/"
        ? `/${defaultLocale}/h/${Math.floor(Math.random() * HOME_VARIANTS)}`
        : `/${defaultLocale}${pathname}`;
    response = NextResponse.rewrite(url, { request });
  }

  for (const { name, value, options } of sessionCookies) response.cookies.set(name, value, options);
  for (const [k, v] of Object.entries(securityHeaders({ production: isProduction, pathname: bare }))) response.headers.set(k, v);
  return response;
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
