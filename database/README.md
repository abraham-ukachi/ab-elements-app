# `database/` 🗄️

The MySQL / TiDB schema for **abElements**. The Drizzle source of truth is [`schema.ts`](./schema.ts) (Better Auth's 4 tables + every app table). [`schema.sql`](./schema.sql) is the matching DDL. Generated migrations live in [`migrations/`](./migrations/).

The table-by-table reference and the ER diagram live in the main [README](../README.md#database).

## Provider: TiDB Cloud Starter via the Vercel Marketplace

| | |
|:--|:--|
| Why | Free tier (up to 5 instances, 5 GiB row storage + 50M RUs / month each), MySQL 8 compatible, enforced foreign keys (GA since TiDB v8.5), HTTP serverless driver for Vercel Functions, branching for previews. |
| Integration | [vercel.com/marketplace/tidb-cloud](https://vercel.com/marketplace/tidb-cloud) - connects an existing Starter instance and injects `DATABASE_URL` / `TIDB_*` env vars. |
| Driver | [`@tidbcloud/serverless`](https://docs.pingcap.com/developer/serverless-driver/) over HTTP, wrapped by `drizzle-orm/tidb-serverless`. |
| ORM | [`drizzle-orm`](https://orm.drizzle.team/) + [`drizzle-kit`](https://orm.drizzle.team/docs/kit-overview) (MySQL dialect). |

> NOTE: Vercel's own AWS Marketplace integration offers Aurora **PostgreSQL**, Aurora DSQL and DynamoDB, not MySQL.

## Environment

Copy [`.env.example`](../.env.example) to `.env.local`. Never commit real values.

| Variable | Used for |
|:---------|:---------|
| `DATABASE_URL` | TiDB Cloud Starter connection string. Prisma / Vercel URLs with `?sslaccept=strict` are accepted. |
| `BETTER_AUTH_SECRET` | Better Auth cookie / token secret (0.2.46). Server-only, at least 32 random characters. |
| `BETTER_AUTH_URL` | Canonical auth URL. Production: `https://ab-elements.vercel.app`. Preview: leave unset. Local: `http://localhost:3017`. |
| `RESEND_API_KEY` | Magic links and the What's new digest (wired in 0.2.48). |

The lazy client in [`lib/db`](../lib/db/index.ts) does **not** throw at import or `next build` time when `DATABASE_URL` is unset. `getDb()` throws only when a query actually needs the database. Better Auth (`lib/auth.ts`) is lazy in the same way: importing it never constructs the server, and `/api/auth/*` returns `503` until `DATABASE_URL` and a strong `BETTER_AUTH_SECRET` are set.

`@tidbcloud/serverless` parses `mysql://…/test?sslaccept=strict` and ignores the query string; it always connects over HTTPS. `pnpm db:migrate` and `pnpm db:seed` load `.env.local` when `DATABASE_URL` is not already exported. drizzle-kit (`db:push` / `db:studio`) rewrites `sslaccept=strict` to mysql2's `ssl={"rejectUnauthorized":true}` so mysql2 neither warns nor turns TLS off.

The migrator splits generated SQL on `--> statement-breakpoint` and sends one statement at a time, which matches the TiDB HTTP driver's single-statement limit. Seed upserts use `ON DUPLICATE KEY UPDATE`.

## Drizzle workflow

```sh
# generate SQL from database/schema.ts into database/migrations
pnpm db:generate

# apply pending migrations (needs DATABASE_URL)
pnpm db:migrate

# upsert locales, the 8 ab-nextjs-* packages and docs v1.x (safe to re-run)
pnpm db:seed
```

- `pnpm db:push` talks to a live database through drizzle-kit (needs `DATABASE_URL` and a MySQL driver). Prefer generate + migrate for anything that will land on TiDB.
- `pnpm db:studio` opens Drizzle Studio against `DATABASE_URL`.

## Apply the schema

Preferred path: set `DATABASE_URL`, then `pnpm db:migrate` and `pnpm db:seed`.

You can also apply [`schema.sql`](./schema.sql) by hand on MySQL 8 / TiDB (TLS required on TiDB Cloud):

```sh
mysql --host "$TIDB_HOST" --port 4000 --user "$TIDB_USER" -p --ssl-mode=VERIFY_IDENTITY \
      --database ab_elements < database/schema.sql
```

- 29 tables: Better Auth `user` / `session` / `account` / `verification` / `rate_limit`, plus the app and catalogue tables.
- User-owned rows reference `user.id` (`varchar(36)`).
- TiDB ignores `CHECK` constraints unless `tidb_enable_check_constraint = ON`: validate enum-like values in the app as well (`database/validation.ts`).
- The `FULLTEXT ... WITH PARSER ngram` index at the bottom of `schema.sql` is **MySQL-only** and commented out.

## Auth tables

Better Auth owns identity. The old custom tables (`users`, `user_passwords`, `oauth_accounts`, `sessions`, `auth_tokens`) are gone.

| Table | Purpose |
|:------|:--------|
| `user` | One row per person (`id` varchar(36), unique email). |
| `session` | Server-side sessions. |
| `account` | Password hashes and OAuth providers (GitHub). |
| `verification` | Magic links, email verification, password reset. |
| `rate_limit` | Database-backed Better Auth rate-limit counters (`key`, `count`, `last_request`). |

App tables (`profiles`, `user_settings`, `email_preferences`, `bookmarks`, `recently_viewed`, `feedback`, `audit_logs`, …) link to `user.id`.

## Locales 🌐

- `locales.code` uses **short** language codes: `en`, `fr`, `es` and `ru`, the same codes as ab-nextjs-i18n and the URL prefix (`/`, `/fr`, `/es`, `/ru`).
- `user_settings.locale_code` defaults to `en` and references `locales.code` (`ON UPDATE CASCADE`).
- Region variants (e.g. `en-GB`) can be added later as extra rows; keep the short codes as the canonical ones.

## Rules of thumb

- Store timestamps in **UTC**; render them in the user's timezone.
- Never store secrets in clear text. Better Auth hashes passwords on `account.password`. Do not log tokens.
- Content (MDX docs) stays in git; `doc_pages`, `doc_headings` and `search_documents` are an index rebuilt on deploy.
