/* 
* @license MIT
* ~~~~~~~~~~~~
* ab-elements-app
* ~~~~~~~~~~~~
* Copyright (c) 2026 Abraham Ukachi. The abElements Project.
*
* Permission is hereby granted, free of charge, to any person obtaining a copy
* of this software and associated documentation files (the 'Software'), to deal
* in the Software without restriction, including without limitation the rights
* to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
* copies of the Software, and to permit persons to whom the Software is
* furnished to do so, subject to the following conditions:
*
* The above copyright notice and this permission notice shall be included in all
* copies or substantial portions of the Software.
*
* THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
* IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
* FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
* AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
* LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
* OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
* SOFTWARE.
*
* @project: ab-elements-app
* @name: Database URL Helpers
* @file: database/url.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> loadLocalEnv()
*    -|> normalizeDatabaseUrl(process.env.DATABASE_URL!)
*
* @since: 0.2.45
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🔗 Prisma / Vercel TiDB URLs look like `mysql://…/test?sslaccept=strict`.
//    `@tidbcloud/serverless` ignores the query string and always talks HTTPS.
//    `mysql2` (drizzle-kit push / studio) warns on `sslaccept` and leaves SSL off,
//    so we rewrite Prisma params to mysql2's `ssl={"rejectUnauthorized":true}`.


// import filesystem helpers 📁
import { existsSync } from 'node:fs';
// import path join 🧭
import { join } from 'node:path';


// 🧾 Prisma-only MySQL query keys that mysql2 does not understand
const PRISMA_MYSQL_QUERY_KEYS = [
  'sslaccept',
  'sslidentity',
  'sslpassword',
  'sslcert',
  'connection_limit',
  'pool_timeout',
  'socket_timeout',
] as const;


/**
 * `loadLocalEnv` - read `.env.local` then `.env` without overriding existing vars 📄
 *
 * Next.js already loads these for `next dev` / `next build`. CLI scripts
 * (`pnpm db:migrate`, `pnpm db:seed`) do not, so they call this first.
 * Missing files are ignored. A value already in `process.env` wins.
 *
 * @param { string } cwd
 * @returns { void }
 */
export function loadLocalEnv(cwd: string = process.cwd()): void {
  // 📚 Next.js precedence: `.env.local` first, then `.env`
  for (const name of ['.env.local', '.env'] as const) {
    const path = join(cwd, name); // 📁
    // 🚫 skip missing files (loadEnvFile throws ENOENT)
    if (!existsSync(path)) continue;
    // 🔒 Node will not replace keys that are already set
    process.loadEnvFile(path);
  }
}


/**
 * `prismaSslAcceptToMysql2Ssl` - map Prisma `sslaccept` to mysql2 `ssl` 🛡️
 *
 * @param { string } sslAccept
 * @returns {{ rejectUnauthorized: boolean }}
 */
function prismaSslAcceptToMysql2Ssl(sslAccept: string): { rejectUnauthorized: boolean } {
  // ✅ strict = verify the server certificate
  if (sslAccept === 'strict') return { rejectUnauthorized: true };
  // ⚠️ Prisma's other documented value
  if (sslAccept === 'accept_invalid_certs') return { rejectUnauthorized: false };
  // 🚫 unknown values should not silently disable TLS
  throw new Error(
    `Unknown Prisma MySQL sslaccept value "${sslAccept}". Supported values are "strict" and "accept_invalid_certs".`,
  );
}


/**
 * `normalizeDatabaseUrl` - make a Prisma / Vercel TiDB URL safe for every client 🔗
 *
 * `@tidbcloud/serverless` already accepts `?sslaccept=strict` (it ignores query
 * params). drizzle-kit + mysql2 need the rewrite so they neither warn nor
 * connect without TLS.
 *
 * @param { string } raw
 * @returns { string }
 */
export function normalizeDatabaseUrl(raw: string): string {
  // ✂️ trim whitespace from env files
  const trimmed = raw.trim();
  // 🧪 empty stays empty; callers decide whether that is an error
  if (!trimmed) return trimmed;

  // 🌐 parse so query keys can be rewritten without touching credentials
  const url = new URL(trimmed);
  // 🛡️ Prisma TLS mode, if present
  const sslAccept = url.searchParams.get('sslaccept');

  // 🔁 mysql2 wants `ssl=…`, not `sslaccept=…`
  if (sslAccept && !url.searchParams.has('ssl')) {
    url.searchParams.set('ssl', JSON.stringify(prismaSslAcceptToMysql2Ssl(sslAccept)));
  }

  // 🧹 drop Prisma-only keys so mysql2 neither warns nor errors
  for (const key of PRISMA_MYSQL_QUERY_KEYS) {
    url.searchParams.delete(key);
  }

  // 🔗 serialized URL (credentials stay percent-encoded)
  return url.toString();
}


/**
 * `readNormalizedDatabaseUrl` - trimmed + rewritten DATABASE_URL, or undefined 🔎
 *
 * @returns { string | undefined }
 */
export function readNormalizedDatabaseUrl(): string | undefined {
  // 📄 CLI scripts need `.env.local`; Next.js may already have loaded it
  loadLocalEnv();
  // 🌍
  const value = process.env.DATABASE_URL?.trim();
  // 🚫 blank counts as unset
  if (!value) return undefined;
  // 🔗
  return normalizeDatabaseUrl(value);
}
