# FRAMESETU web app

Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS 4. Read `../BRIEF.md` first, then
`../docs/BLUEPRINT.md`. **Read `AGENTS.md` in this folder before writing code:** this Next.js has changes
that older documentation does not cover, and the current guides are in `node_modules/next/dist/docs/`.

Status: **M2a, home and Our Story** (on top of M1a and M1b). The real home page, `/about`, a browser shortlist,
themes, local catalog data, and sign-in by code are built. Search and browse pages arrive in M2b. The home
search box previews suggestions but tells visitors that results are not available yet. Demo creator art is
labelled in local and staging builds; it is not a real photograph.

## Run it

Needs Node 24 and pnpm 10. From this folder:

```powershell
pnpm install
pnpm dev:setup                   # makes web/.env.local and the hook secret (keeps APP_ENV=local)
pnpm db:start                    # local database in Docker (Docker Desktop must be running); first run is slow
pnpm dev:setup                   # again, now it copies the database keys into web/.env.local
pnpm dev                         # http://localhost:3000
```

To check the pages on a phone, connect the phone and computer to the same local network. On the computer,
run `ipconfig` and use the active Wi-Fi or Ethernet IPv4 address in place of `localhost`; for example,
`http://192.168.0.101:3000/` and `/about`. Keep `pnpm dev` running. If the phone cannot connect, allow Node.js
through Windows Firewall on **Private** networks and check that the phone is not on a guest Wi-Fi network.
The address can change when the computer reconnects.

Sign in at `/sign-in` with a demo number (the code appears at `/dev/outbox`): customer `00000 00001`,
admin `00000 00002`, creators `00000 00101` to `00000 00112`. See `../supabase/README.md`.

Open `/dev/styleguide` (developer only; it returns 404 in production) to see the tokens, type scale,
controls, and the complete header, footer and phone tab bar with every link switched on.

## Check everything

```powershell
pnpm check          # lint, typecheck, unit tests, production build
pnpm test:e2e       # Playwright in Microsoft Edge; needs the local database running and a build made with APP_ENV=local
pnpm db:test        # database tests (pgTAP) against the local database
pnpm format         # Prettier
```

`pnpm test:e2e` starts the built app itself on port 3000 (so close `pnpm dev` first). Run `pnpm build` first, with `APP_ENV=local`
(from `.env.local`) so the style guide page exists.

A production build with catalog data needs the local Supabase database running. If Supabase variables are absent,
the data sections render empty. For M2a screenshots and local page measurements, start the built app on port 3100
with `pnpm exec next start --port 3100`, then run `node scripts/capture-m2a.mjs` or
`node scripts/measure-m2a.mjs`. The 16 captures are saved under `../docs/m2a-screenshots/`.

## Where things are

| Path                                 | What                                                                                                                 |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `src/app/[lang]/`                    | Pages. English has no URL prefix: `src/proxy.ts` serves `/about` from `/en/about`                                    |
| `src/app/global-not-found.tsx`       | 404 for addresses that match no page                                                                                 |
| `src/components/`                    | `brand/` (wordmark), `layout/` (header, footer, menu, tab bar, theme), `ui/` (button, chip, field, card, icons)      |
| `src/lib/supabase/`, `auth/`, `otp/` | Supabase clients (browser, server, service key), sessions and roles, sign-in codes and the Send SMS hook             |
| `src/app/api/hooks/send-sms`         | The signed hook Supabase calls to deliver a code                                                                     |
| `src/config/`                        | `site.ts` (every placeholder), `flags.ts` (which later pages are switched on), `nav.ts`, `env.ts`, `placeholders.ts` |
| `src/i18n/`                          | Languages, message lookup (no library). Words are in `messages/en.json`                                              |
| `src/lib/`                           | `money/` (integer paise, Indian grouping), `color/` (contrast maths), `fonts.ts`                                     |
| `src/styles/`                        | `tokens.css` (Midnight Platinum, light and dark), `type.css` (type scale), `globals.css`                             |
| `scripts/`                           | `sync-brand` (copies the finished logo kit), `build-wordmark`, `build-og`, `print-placeholders`                      |
| `tests/unit`, `tests/e2e`            | Vitest and Playwright                                                                                                |

## Rules the build keeps

- A link to a page that does not exist is never visible. Header, footer, menu and tab bar items appear only when
  their switch in `src/config/flags.ts` is on, and a test fails if a visible link has no page.
- Colours are the tokens in `src/styles/tokens.css`. A test measures every text pair (4.5:1) and every edge (3:1)
  from that file, in both themes.
- All client-supplied stand-ins are in `src/config/` and listed in `../PLACEHOLDERS.md`; a test keeps the two in step.
  `APP_ENV=production pnpm build` prints the ones still open.
- `APP_ENV` is `local`, `staging` or `production`. If it is missing, a production build behaves as production
  (no style guide, indexable). Local and staging builds are `noindex`.
- The logo is the original kit in `../assets/brand/logo-v1` (gold brackets), used as it is. `pnpm brand:sync`
  copies it in, `pnpm brand:wordmark` and `pnpm brand:og` rebuild the inline wordmark and share image; the
  wordmark letters take the theme colours. `BRAND_KIT=logo` (the Maison kit, still in `../assets/brand/logo`)
  switches all three scripts back.
