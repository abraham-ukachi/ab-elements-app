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
* @name: Drizzle Schema Tests
* @file: tests/unit/db-schema.test.ts
* @type: TypeScript (Vitest)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm test tests/unit/db-schema
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🧪 Schema tables, primary / foreign keys, user.id links and Drizzle relations.

// import { readdirSync, readFileSync } from node 📂
import { readdirSync, readFileSync } from 'node:fs';
// import { join } from node 🧭
import { join } from 'node:path';
// import Vitest 🧪
import { describe, expect, it } from 'vitest';
// import Drizzle table helpers 📐
import { getTableName } from 'drizzle-orm';
// import MySQL table config 🐬
import { getTableConfig } from 'drizzle-orm/mysql-core';
// import the schema barrel 📦
import {
  SCHEMA_TABLE_NAMES,
  account,
  auditLogs,
  bookmarks,
  emailPreferences,
  feedback,
  profiles,
  recentlyViewed,
  searchQueries,
  session,
  user,
  userRelations,
  userSettings,
  verification,
} from '../../database/schema';


// 📋 every Drizzle table object we expect
const TABLES = {
  user,
  session,
  account,
  verification,
  profiles,
  userSettings,
  emailPreferences,
  bookmarks,
  recentlyViewed,
  feedback,
  auditLogs,
  searchQueries,
} as const;


describe('📐 Drizzle schema tables', () => {
  it('lists the 29 Better Auth + app tables', () => {
    expect(SCHEMA_TABLE_NAMES).toHaveLength(29);
    expect(SCHEMA_TABLE_NAMES).toContain('user');
    expect(SCHEMA_TABLE_NAMES).toContain('rate_limit');
    expect(SCHEMA_TABLE_NAMES).not.toContain('users');
    expect(SCHEMA_TABLE_NAMES).not.toContain('auth_tokens');
  });

  it('uses Better Auth string primary keys', () => {
    expect(getTableName(user)).toBe('user');
    expect(getTableConfig(user).columns.find((column) => column.name === 'id')?.primary).toBe(true);
    expect(getTableConfig(session).columns.find((column) => column.name === 'id')?.getSQLType()).toContain('varchar');
    expect(getTableConfig(account).columns.find((column) => column.name === 'user_id')?.getSQLType()).toBe('varchar(36)');
    expect(getTableConfig(verification).columns.find((column) => column.name === 'id')?.getSQLType()).toBe('varchar(36)');
  });
});


describe('🔗 user.id links', () => {
  it.each([
    ['profiles', profiles, 'user_id'],
    ['user_settings', userSettings, 'user_id'],
    ['email_preferences', emailPreferences, 'user_id'],
    ['bookmarks', bookmarks, 'user_id'],
    ['recently_viewed', recentlyViewed, 'user_id'],
    ['feedback', feedback, 'user_id'],
    ['audit_logs', auditLogs, 'user_id'],
    ['search_queries', searchQueries, 'user_id'],
    ['session', session, 'user_id'],
    ['account', account, 'user_id'],
  ] as const)('%s.%s references user.id', (_name, table, column) => {
    const config = getTableConfig(table);
    const fk = config.foreignKeys.find((item) =>
      item.reference().columns.some((col) => col.name === column),
    );
    expect(fk).toBeDefined();
    expect(fk?.reference().foreignTable).toBe(user);
    expect(getTableConfig(table).columns.find((col) => col.name === column)?.getSQLType()).toBe('varchar(36)');
  });

  it('cascades owned rows and set-nulls history', () => {
    const profileFk = getTableConfig(profiles).foreignKeys[0];
    expect(profileFk.onDelete).toBe('cascade');
    const feedbackFk = getTableConfig(feedback).foreignKeys.find((item) =>
      item.reference().columns.some((col) => col.name === 'user_id'),
    );
    expect(feedbackFk?.onDelete).toBe('set null');
    const auditFk = getTableConfig(auditLogs).foreignKeys.find((item) =>
      item.reference().columns.some((col) => col.name === 'user_id'),
    );
    expect(auditFk?.onDelete).toBe('set null');
  });
});


describe('🔗 Drizzle relations', () => {
  it('exposes user relations for Better Auth joins and app tables', () => {
    expect(userRelations).toBeDefined();
    const source = readFileSync(join(process.cwd(), 'database/relations.ts'), 'utf8');
    expect(source).toContain('sessions: many(session)');
    expect(source).toContain('accounts: many(account)');
    expect(source).toContain('profile: one(profiles)');
    expect(source).toContain('settings: one(userSettings)');
    expect(source).toContain('bookmarks: many(bookmarks)');
  });
});


// 📁 every generated SQL migration (initial 0.2.45 + later additive files)
function readAllMigrations(): string {
  const dir = join(process.cwd(), 'database/migrations');
  const files = readdirSync(dir).filter((name) => name.endsWith('.sql')).sort();
  expect(files.length).toBeGreaterThanOrEqual(1);
  return files.map((name) => readFileSync(join(dir, name), 'utf8')).join('\n');
}


describe('🚚 generated migration', () => {
  it('creates every expected table', () => {
    const sql = readAllMigrations();
    for (const name of SCHEMA_TABLE_NAMES) {
      expect(sql).toContain(`CREATE TABLE \`${name}\``);
    }
    expect(sql).toContain('ck_user_settings_font_size');
    expect(sql).toContain('REFERENCES `user`(`id`)');
    expect(sql).not.toContain('CREATE TABLE `users`');
  });

  it('uses TiDB-safe timestamp defaults with matching fractional seconds', () => {
    const sql = readAllMigrations();
    // 🚫 TiDB Error 1067: Invalid default value for created_at
    expect(sql).not.toContain('DEFAULT (now())');
    expect(sql).not.toMatch(/DEFAULT\s*\(/);
    // 🕒 timestamp(3) / datetime(3) must default with CURRENT_TIMESTAMP(3)
    expect(sql).not.toMatch(/(?:timestamp|datetime)\(3\)[^\n]*DEFAULT CURRENT_TIMESTAMP(?!\(3\))/);
    expect(sql).not.toMatch(/ON UPDATE CURRENT_TIMESTAMP(?!\(3\))/);
    expect(sql).toContain('timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)');
  });
});


// keep TABLES referenced so unused-import lint stays quiet if a table is only in SCHEMA_TABLE_NAMES
void TABLES;
