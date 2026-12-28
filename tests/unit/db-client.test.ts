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
* @name: Lazy DB Client Tests
* @file: tests/unit/db-client.test.ts
* @type: TypeScript (Vitest)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm test tests/unit/db-client
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🧪 Lazy TiDB client: no throw on import, clear error without DATABASE_URL, memoized when set.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';


// 🎭 mock the HTTP driver so tests never open TiDB
vi.mock('@tidbcloud/serverless', () => ({
  connect: vi.fn(() => ({ kind: 'tidb-client' })),
}));

// 🎭 mock Drizzle's TiDB adapter
vi.mock('drizzle-orm/tidb-serverless', () => ({
  drizzle: vi.fn(({ client, schema }: { client: unknown; schema: unknown }) => ({
    kind: 'drizzle',
    client,
    schema,
  })),
}));


const ORIGINAL_URL = process.env.DATABASE_URL;


describe('🗄️ lazy DB client', () => {
  beforeEach(async () => {
    delete process.env.DATABASE_URL;
    const { resetDb } = await import('../../database/client');
    resetDb();
    vi.clearAllMocks();
  });

  afterEach(async () => {
    if (ORIGINAL_URL === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = ORIGINAL_URL;
    const { resetDb } = await import('../../database/client');
    resetDb();
  });

  it('does not throw when imported with DATABASE_URL unset', async () => {
    delete process.env.DATABASE_URL;
    await expect(import('../../database/client')).resolves.toBeDefined();
    await expect(import('../../lib/db')).resolves.toBeDefined();
  });

  it('reports isDatabaseConfigured() from DATABASE_URL', async () => {
    const { isDatabaseConfigured } = await import('../../database/client');
    delete process.env.DATABASE_URL;
    expect(isDatabaseConfigured()).toBe(false);
    process.env.DATABASE_URL = '   ';
    expect(isDatabaseConfigured()).toBe(false);
    process.env.DATABASE_URL = 'mysql://user:pass@host:4000/ab_elements';
    expect(isDatabaseConfigured()).toBe(true);
  });

  it('throws a clear error when getDb() is called without DATABASE_URL', async () => {
    const { getDb, DATABASE_URL_MISSING_ERROR } = await import('../../database/client');
    delete process.env.DATABASE_URL;
    expect(() => getDb()).toThrow(DATABASE_URL_MISSING_ERROR);
  });

  it('memoizes the Drizzle instance when DATABASE_URL is set', async () => {
    process.env.DATABASE_URL = 'mysql://user:pass@host:4000/ab_elements';
    const { getDb } = await import('../../database/client');
    const { connect } = await import('@tidbcloud/serverless');
    const { drizzle } = await import('drizzle-orm/tidb-serverless');
    const first = getDb();
    const second = getDb();
    expect(first).toBe(second);
    expect(connect).toHaveBeenCalledTimes(1);
    expect(drizzle).toHaveBeenCalledTimes(1);
    expect(connect).toHaveBeenCalledWith({ url: 'mysql://user:pass@host:4000/ab_elements' });
  });

  it('accepts a Prisma TiDB URL with ?sslaccept=strict', async () => {
    process.env.DATABASE_URL =
      'mysql://user:pass@gateway01.eu-central-1.prod.aws.tidbcloud.com:4000/test?sslaccept=strict';
    const { getDb } = await import('../../database/client');
    const { connect } = await import('@tidbcloud/serverless');
    getDb();
    const passed = (connect as unknown as { mock: { calls: [{ url: string }][] } }).mock.calls[0][0].url;
    expect(passed).toContain('gateway01.eu-central-1.prod.aws.tidbcloud.com');
    expect(passed).toContain('/test');
    expect(passed).not.toContain('sslaccept');
    expect(passed).toContain('ssl=');
  });
});
