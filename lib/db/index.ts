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
* @name: Lazy TiDB Drizzle Client
* @file: lib/db/index.ts
* @type: TypeScript (server only, never imported by a client component)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> if (isDatabaseConfigured()) await getDb().select().from(user)
*    -|> resetDb() // unit tests only 🧪
*
* @since: 0.2.45
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🛡️ Next.js `server-only`: importing this module from a Client Component fails the build.
import 'server-only';


// 🗄️ re-export the lazy TiDB client (the implementation lives next to the schema so
//    `pnpm db:seed` / `pnpm db:migrate` can load it without the `server-only` package,
//    which throws outside React Server Components).
export {
  DATABASE_URL_MISSING_ERROR,
  getDb,
  isDatabaseConfigured,
  resetDb,
  type AbDatabase,
} from '../../database/client.ts';
// 🔗 Prisma `?sslaccept=strict` rewrite, also used by drizzle-kit
export { normalizeDatabaseUrl } from '../../database/url.ts';
