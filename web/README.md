# FRAMESETU web app

Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS 4. Read `../BRIEF.md` first, then
`../docs/BLUEPRINT.md`. **Read `AGENTS.md` in this folder before writing code:** this Next.js has changes
that older documentation does not cover, and the current guides are in `node_modules/next/dist/docs/`.

Status: **M1b, data and sign-in** (on top of M1a, foundations). The app shell, themes, tokens, brand wiring,
a developer style guide, the local database (`../supabase`), and sign-in by code: `/sign-in`, the signed Send SMS
hook, a developer code inbox at `/dev/outbox`, roles and sessions. There is no real home page yet (M2a).

## Run it

Needs Node 24 and pnpm 10. From this folder:

```powershell
pnpm install
pnpm dev:setup                   # makes web/.env.local and the hook secret (keeps APP_ENV=local)
pnpm db:start                    # local database in Docker (Docker Desktop must be running); first run is slow
pnpm dev:setup                   # again, now it copies the database keys into web/.env.local
pnpm dev                         # http://localhost:3000
```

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
- The logo kit in `../assets/brand/logo` is used as it is. `pnpm brand:sync` copies it in; the wordmark is
  inlined from it so it takes the theme colours.
