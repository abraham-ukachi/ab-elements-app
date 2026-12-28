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
* @name: TiDB Drizzle Client
* @file: database/client.ts
* @type: TypeScript (server / CLI only)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> isDatabaseConfigured()
*    -|> const db = getDb()
*    -|> resetDb()
*
* @since: 0.2.45
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🗄️ Lazy TiDB Cloud Starter client.
//    Importing this module NEVER reads DATABASE_URL and NEVER opens a connection,
//    so `next build` and static pages stay green when the env var is unset.
//    App code should import `lib/db` (which adds `server-only`); CLI scripts import this file.


// import the TiDB HTTP driver ☁️
import { connect } from '@tidbcloud/serverless';
// import Drizzle's TiDB serverless adapter 🐬
import { drizzle } from 'drizzle-orm/tidb-serverless';
// import the full schema (tables + relations) 📐
import * as schema from './schema.ts';
// import URL normalization + `.env.local` loading 🔗
import { readNormalizedDatabaseUrl } from './url.ts';


// 💬 thrown only when `getDb()` is called without DATABASE_URL
export const DATABASE_URL_MISSING_ERROR =
  'DATABASE_URL is not set. Add the TiDB Cloud Starter connection string before calling getDb().';


// 🧠 the Drizzle database type (schema-aware)
export type AbDatabase = ReturnType<typeof createDb>;


// 🧊 memoized instance (one per process)
let cachedDb: AbDatabase | undefined;


/**
 * `readDatabaseUrl` - trimmed DATABASE_URL, or undefined when missing / blank 🔗
 *
 * @returns { string | undefined }
 */
function readDatabaseUrl(): string | undefined {
  // 📄 load `.env.local` for CLI use, then rewrite Prisma `?sslaccept=strict`
  return readNormalizedDatabaseUrl();
}


/**
 * `isDatabaseConfigured` - true when DATABASE_URL is a non-empty string ✅
 *
 * Safe to call at import / build time: it never throws.
 *
 * @returns { boolean }
 */
export function isDatabaseConfigured(): boolean {
  // 🔎
  return readDatabaseUrl() !== undefined;
}


/**
 * `createDb` - open the TiDB HTTP client and wrap it with Drizzle 🛠️
 *
 * @param { string } url
 * @returns { ReturnType<typeof drizzle> }
 */
function createDb(url: string) {
  // ☁️ HTTP driver (Vercel Functions / TiDB Cloud Starter)
  const client = connect({ url });
  // 🐬 Drizzle with the full schema so relational queries work
  return drizzle({ client, schema });
}


/**
 * `getDb` - lazily instantiate and cache the Drizzle client 🗄️
 *
 * Throws a clear error only when called without DATABASE_URL.
 *
 * @returns { AbDatabase }
 */
export function getDb(): AbDatabase {
  // 🧊 reuse the process-wide instance
  if (cachedDb) return cachedDb;
  // 🔗 require a real URL only now
  const url = readDatabaseUrl();
  // 🚫 CI / SSG never call this; a missing URL here is a real misconfiguration
  if (!url) throw new Error(DATABASE_URL_MISSING_ERROR);
  // 🛠️ connect + cache
  cachedDb = createDb(url);
  return cachedDb;
}


/**
 * `resetDb` - drop the memoized instance (unit tests) 🧪
 *
 * @returns { void }
 */
export function resetDb(): void {
  // 🧹 next getDb() will reconnect
  cachedDb = undefined;
}
