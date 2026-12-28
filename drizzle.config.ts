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
* @name: Drizzle Kit Configuration
* @file: drizzle.config.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm db:generate
*    -|> pnpm db:migrate
*
* @since: 0.2.45
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// import `defineConfig` from `drizzle-kit` 🧰
import { defineConfig } from 'drizzle-kit';
// import env loading + Prisma URL rewrite 🔗
import { loadLocalEnv } from './database/load-env.ts';
// import Prisma URL rewrite 🔗
import { normalizeDatabaseUrl } from './database/url.ts';


// 📄 drizzle-kit does not load Next.js `.env.local` by itself
loadLocalEnv();

// 🧪 `generate` never opens a connection; migrate / push need a real TiDB URL.
//    A placeholder keeps `drizzle-kit generate` working when DATABASE_URL is unset (CI, laptops).
const rawDatabaseUrl: string =
  process.env.DATABASE_URL?.trim() ||
  'mysql://placeholder:placeholder@127.0.0.1:4000/ab_elements';
// 🔗 rewrite `?sslaccept=strict` so mysql2 neither warns nor disables TLS
const databaseUrl: string = normalizeDatabaseUrl(rawDatabaseUrl);


// create abElements' Drizzle Kit config as the default export (MySQL dialect, TiDB-compatible)
export default defineConfig({
  // 🐬 TiDB Cloud Starter speaks MySQL
  dialect: 'mysql',
  // 📐 Better Auth tables + every app table
  schema: './database/schema.ts',
  // 📁 generated SQL + meta snapshots live next to schema.sql
  out: './database/migrations',
  dbCredentials: {
    // 🔗 TiDB Cloud / Vercel Marketplace injects DATABASE_URL
    url: databaseUrl,
  },
  // 🗣️ print the SQL drizzle-kit generates
  verbose: true,
  // 🛡️ ask before destructive statements
  strict: true,
});
