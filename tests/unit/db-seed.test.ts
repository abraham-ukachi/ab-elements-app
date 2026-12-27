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
* @name: Database Seed Tests
* @file: tests/unit/db-seed.test.ts
* @type: TypeScript (Vitest)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm test tests/unit/db-seed
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🧪 Seed dataset + idempotent runner (mocked DB, no TiDB).

import { describe, expect, it, vi } from 'vitest';
import {
  SEED_DOC_VERSIONS,
  SEED_LOCALES,
  SEED_PACKAGES,
  buildSeedPlan,
} from '../../database/seed-data';
import { applySeed, type SeedDatabase } from '../../database/seed-runner';
import { docVersions, locales, packages } from '../../database/schema';


describe('🌱 seed dataset', () => {
  it('seeds the four short locales', () => {
    expect(SEED_LOCALES.map((row) => row.code)).toEqual(['en', 'fr', 'es', 'ru']);
  });

  it('seeds all 8 ab-nextjs-* packages', () => {
    expect(SEED_PACKAGES).toHaveLength(8);
    expect(SEED_PACKAGES.map((row) => row.npmName)).toEqual([
      'ab-nextjs-fonts',
      'ab-nextjs-icons',
      'ab-nextjs-animations',
      'ab-nextjs-theme',
      'ab-nextjs-hooks',
      'ab-nextjs-core',
      'ab-nextjs-components',
      'ab-nextjs-i18n',
    ]);
    expect(SEED_PACKAGES.find((row) => row.npmName === 'ab-nextjs-components')?.latestVersion).toBe('0.9.0');
  });

  it('seeds docs v1.x', () => {
    expect(SEED_DOC_VERSIONS).toEqual([
      { label: 'v1.x', slug: 'v1', status: 'current', isDefault: true },
    ]);
  });

  it('buildSeedPlan returns the same rows twice (pure)', () => {
    expect(buildSeedPlan()).toEqual(buildSeedPlan());
  });
});


describe('🔁 idempotent seed runner', () => {
  it('upserts every locale, package and doc version', async () => {
    const calls: { table: unknown; values: unknown; set: unknown }[] = [];
    const db: SeedDatabase = {
      insert: (table: unknown) => ({
        values: (rows: unknown) => ({
          onDuplicateKeyUpdate: async ({ set }: { set: unknown }) => {
            calls.push({ table, values: rows, set });
          },
        }),
      }),
    };

    const first = await applySeed(db);
    const second = await applySeed(db);

    expect(first).toEqual({ locales: 4, packages: 8, docVersions: 1 });
    expect(second).toEqual(first);
    expect(calls).toHaveLength(26); // 13 upserts × 2 runs
    expect(calls.filter((call) => call.table === locales)).toHaveLength(8);
    expect(calls.filter((call) => call.table === packages)).toHaveLength(16);
    expect(calls.filter((call) => call.table === docVersions)).toHaveLength(2);
  });

  it('uses onDuplicateKeyUpdate for every insert', async () => {
    const onDuplicateKeyUpdate = vi.fn(async () => undefined);
    const db: SeedDatabase = {
      insert: () => ({
        values: () => ({ onDuplicateKeyUpdate }),
      }),
    };
    await applySeed(db);
    expect(onDuplicateKeyUpdate).toHaveBeenCalledTimes(13);
  });
});
