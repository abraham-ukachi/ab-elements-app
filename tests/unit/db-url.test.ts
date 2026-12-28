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
* @name: Database URL Tests
* @file: tests/unit/db-url.test.ts
* @type: TypeScript (Vitest)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm test tests/unit/db-url
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🧪 Prisma `?sslaccept=strict` rewrite, `.env.local` loading, migrator splitting, upsert SQL.

// import filesystem helpers 📁
import { mkdtempSync, readdirSync, writeFileSync, readFileSync } from 'node:fs';
// import tmpdir + join 🧭
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// import Vitest 🧪
import { describe, expect, it } from 'vitest';
// import the real TiDB driver (connect() parses the URL, no network) ☁️
import { connect } from '@tidbcloud/serverless';
// import Drizzle's mock TiDB database so we can read generated SQL 🐬
import { drizzle } from 'drizzle-orm/tidb-serverless';
// import the migrator splitter 🚚
import { readMigrationFiles } from 'drizzle-orm/migrator';
// import URL helpers 🔗
import { loadLocalEnv } from '../../database/load-env';
// import URL helpers 🔗
import { normalizeDatabaseUrl } from '../../database/url';
// import a seed table for the upsert SQL check 🌱
import { locales } from '../../database/schema';
// import the locale upsert payload 🔁
import { localeUpsertSet, SEED_LOCALES } from '../../database/seed-data';


// 🔗 the live Vercel / Prisma shape, with placeholder credentials
const PRISMA_TIDB_URL =
  'mysql://user:pass@gateway01.eu-central-1.prod.aws.tidbcloud.com:4000/test?sslaccept=strict';


describe('🔗 normalizeDatabaseUrl', () => {
  it('lets @tidbcloud/serverless parse the raw Prisma URL', () => {
    const conn = connect({ url: PRISMA_TIDB_URL });
    const cfg = conn.getConfig();
    expect(cfg.host).toBe('gateway01.eu-central-1.prod.aws.tidbcloud.com');
    expect(cfg.database).toBe('test');
    expect(cfg.username).toBe('user');
  });

  it('rewrites sslaccept=strict to mysql2 ssl.rejectUnauthorized', () => {
    const normalized = normalizeDatabaseUrl(PRISMA_TIDB_URL);
    const parsed = new URL(normalized);
    expect(parsed.searchParams.get('sslaccept')).toBeNull();
    expect(parsed.searchParams.get('ssl')).toBe(JSON.stringify({ rejectUnauthorized: true }));
    expect(parsed.pathname).toBe('/test');
    expect(parsed.hostname).toBe('gateway01.eu-central-1.prod.aws.tidbcloud.com');
  });

  it('maps accept_invalid_certs to rejectUnauthorized false', () => {
    const normalized = normalizeDatabaseUrl(
      'mysql://user:pass@host:4000/test?sslaccept=accept_invalid_certs',
    );
    expect(new URL(normalized).searchParams.get('ssl')).toBe(
      JSON.stringify({ rejectUnauthorized: false }),
    );
  });

  it('leaves a URL without Prisma params unchanged in host and database', () => {
    const normalized = normalizeDatabaseUrl('mysql://user:pass@host:4000/ab_elements');
    const parsed = new URL(normalized);
    expect(parsed.hostname).toBe('host');
    expect(parsed.pathname).toBe('/ab_elements');
    expect(parsed.searchParams.get('ssl')).toBeNull();
  });
});


describe('📄 loadLocalEnv', () => {
  it('reads .env.local without overriding an already exported DATABASE_URL', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ab-db-url-'));
    writeFileSync(join(dir, '.env.local'), 'DATABASE_URL=from-file\nAB_DB_URL_TEST=from-local\n');
    const previousUrl = process.env.DATABASE_URL;
    const previousFlag = process.env.AB_DB_URL_TEST;
    process.env.DATABASE_URL = 'already-set';
    delete process.env.AB_DB_URL_TEST;
    try {
      loadLocalEnv(dir);
      expect(process.env.DATABASE_URL).toBe('already-set');
      expect(process.env.AB_DB_URL_TEST).toBe('from-local');
    } finally {
      if (previousUrl === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = previousUrl;
      if (previousFlag === undefined) delete process.env.AB_DB_URL_TEST;
      else process.env.AB_DB_URL_TEST = previousFlag;
    }
  });

  it('does not throw when .env.local is missing', () => {
    expect(() => loadLocalEnv(join(tmpdir(), 'ab-db-url-missing-dir'))).not.toThrow();
  });
});


describe('🚚 migration statement splitting', () => {
  it('splits the generated SQL on statement breakpoints', () => {
    const migrations = readMigrationFiles({ migrationsFolder: './database/migrations' });
    expect(migrations).toHaveLength(2);
    expect(migrations[0]?.sql.length).toBeGreaterThan(50);
    const joined = migrations.map((migration) => migration.sql.join('\n')).join('\n');
    expect(joined).toContain('CREATE TABLE `user`');
    expect(joined).toContain('CREATE TABLE `locales`');
    expect(joined).toContain('CREATE TABLE `rate_limit`');
    expect(joined).not.toContain('--> statement-breakpoint');
    const sqlFiles = readdirSync('./database/migrations').filter((name) => name.endsWith('.sql'));
    expect(sqlFiles.length).toBeGreaterThanOrEqual(2);
    const raw = sqlFiles.map((name) => readFileSync(`./database/migrations/${name}`, 'utf8')).join('\n');
    expect(raw).toContain('--> statement-breakpoint');
  });
});


describe('🔁 onDuplicateKeyUpdate SQL', () => {
  it('emits ON DUPLICATE KEY UPDATE for locale upserts', () => {
    const db = drizzle.mock();
    const row = SEED_LOCALES[0];
    const query = db
      .insert(locales)
      .values(row)
      .onDuplicateKeyUpdate({ set: localeUpsertSet(row) })
      .toSQL();
    expect(query.sql.toLowerCase()).toContain('on duplicate key update');
    expect(query.sql).toContain('`locales`');
  });
});
