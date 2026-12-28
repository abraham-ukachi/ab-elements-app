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
* @name: Idempotent Seed Runner
* @file: database/seed-runner.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> await applySeed(db)
*    -|> await applySeed(mockDb) // unit tests 🧪
*
* @since: 0.2.45
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🌱 Idempotent upserts: running the seed twice leaves the same rows.


// import the catalogue tables 📦
import { docVersions, locales, packages } from './schema.ts';
// import the pure seed rows + upsert payloads 🧾
import {
  buildSeedPlan,
  docVersionUpsertSet,
  localeUpsertSet,
  packageUpsertSet,
} from './seed-data.ts';


// 🧩 the tiny insert surface the runner needs (real Drizzle db or a mock)
export type SeedDatabase = {
  insert: (table: any) => any;
};


/**
 * `applySeed` - upsert locales, packages and doc_versions 🌱
 *
 * Safe to run repeatedly: every insert uses `onDuplicateKeyUpdate`.
 *
 * @param { SeedDatabase } db
 * @returns { Promise<{ locales: number; packages: number; docVersions: number }> }
 */
export async function applySeed(db: SeedDatabase): Promise<{
  locales: number;
  packages: number;
  docVersions: number;
}> {
  // 🧾 exact rows
  const plan = buildSeedPlan();

  // 🌐 locales (PK = code)
  for (const row of plan.locales) {
    await db.insert(locales).values(row).onDuplicateKeyUpdate({ set: localeUpsertSet(row) });
  }

  // 📦 packages (unique npm_name)
  for (const row of plan.packages) {
    await db.insert(packages).values(row).onDuplicateKeyUpdate({ set: packageUpsertSet(row) });
  }

  // 📚 doc_versions (unique slug)
  for (const row of plan.docVersions) {
    await db.insert(docVersions).values(row).onDuplicateKeyUpdate({ set: docVersionUpsertSet(row) });
  }

  // 🔢 counts for the CLI log
  return {
    locales: plan.locales.length,
    packages: plan.packages.length,
    docVersions: plan.docVersions.length,
  };
}
