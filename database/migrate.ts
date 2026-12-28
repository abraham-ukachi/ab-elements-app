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
* @name: Database Migrate Script
* @file: database/migrate.ts
* @type: TypeScript (CLI)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm db:migrate
*    -|>
*
* @since: 0.2.45
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🚚 Apply generated SQL under database/migrations with the TiDB HTTP driver
//    (drizzle-kit migrate wants mysql2; TiDB Cloud Starter uses @tidbcloud/serverless).


// import the TiDB migrator 🚚
import { migrate } from 'drizzle-orm/tidb-serverless/migrator';
// import the lazy client 🗄️
import { getDb } from './client.ts';
// import `.env.local` loading (CLI does not get Next.js env loading) 📄
import { loadLocalEnv } from './load-env.ts';


// 📄 pick up DATABASE_URL from `.env.local` when the shell did not export it
loadLocalEnv();


/**
 * `main` - run pending migrations 🚚
 *
 * @returns { Promise<void> }
 */
async function main(): Promise<void> {
  // 🗄️ requires DATABASE_URL
  const db = getDb();
  // 📁 drizzle-kit output
  await migrate(db, { migrationsFolder: './database/migrations' });
  // ✅
  console.log('db:migrate: applied pending migrations from database/migrations');
}


// 🚀
main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
