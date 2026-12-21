# FRAMESETU database (Supabase)

Plain SQL, no ORM. The database holds the data, the sign-in accounts and the security rules
(row-level security), so the rules hold whatever code talks to it. Plan: `docs/BLUEPRINT-TECHNICAL.md`
sections 1 (data model) and 2 (who can see what).

| Path | What |
|---|---|
| `config.jsonc` | Local stack settings (Supabase CLI 3.x reads `config.jsonc`, not `config.toml`). Ports are the usual ones plus 1000 (API 55321, database 55322, Studio 55323, fake mail inbox 55324) |
| `migrations/` | Numbered SQL files, applied in order. Never edit one that is already applied: add a new one |
| `seed/00_local_environment.sql` | Marks the local database as "local" (a fresh database is "production" and refuses demo data) |
| `seed/taxonomy/` | The real starter lists: 4 categories, 25 services, 14 styles, 15 occasions, Maharashtra places, synonyms, draft budget bands. Safe in every environment |
| `seed/demo/` | Flagged demo accounts and creators. Local and staging only |
| `tests/` | pgTAP tests: `pnpm db:test` |
| `templates/sign-in-code.html` | The email that carries a sign-in code |
| `.env` | Git-ignored. Holds the sign-in hook secret made by `pnpm dev:setup` |

## Everyday commands (run in `web/`)

```powershell
pnpm dev:setup      # first time: makes the hook secret; run again once the stack is up to fill in the keys
pnpm db:start       # start the local stack (needs Docker Desktop running)
pnpm db:reset       # rebuild the database from the migrations and the seeds (wipes local data)
pnpm db:test        # pgTAP tests (they expect the seeded database: run db:reset first if unsure)
pnpm db:types       # regenerate src/lib/supabase/database.types.ts after a migration
pnpm db:purge-demo  # delete every demo account and creator
pnpm db:stop        # stop the stack (data is kept)
```

## Demo accounts (local and staging only)

Numbers that cannot belong to a real person. Sign in at `/sign-in`; the code appears on `/dev/outbox`.

| Who | Number (type after +91) |
|---|---|
| Customer | 00000 00001 |
| Admin (admin, moderator, verifier) | 00000 00002 |
| Creators 01 to 12 (3 per category) | 00000 00101 to 00000 00112 |

## Production

* A new database says `environment = production`: demo rows are refused (a trigger), demo rows are hidden
  from the public views, `/dev/outbox` is 404 and the dev outbox table refuses writes.
* Seed only the taxonomy there (never `seed/demo`, never `00_local_environment.sql`). Staging sets
  `environment` to `staging` by SQL as the database owner (the app itself cannot change it).
* `pnpm db:purge-demo --yes` removes any demo data from a hosted database.
* Nothing is pushed to a hosted project without the owner's approval (`supabase db push --dry-run` first).
