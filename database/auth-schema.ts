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
* @name: Better Auth Drizzle Schema
* @file: database/auth-schema.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> import { user, session, account, verification } from './auth-schema'
*    -|>
*
* @since: 0.2.45
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🔐 Better Auth's 4 standard MySQL tables plus the database-backed `rateLimit` table (0.2.46).
//    IDs are varchar(36) so they can be primary keys AND foreign keys on MySQL / TiDB
//    (TEXT keys need a prefix length, which Better Auth's CLI now avoids).
//    JS property names stay camelCase (`emailVerified`, `lastRequest`) so the Drizzle
//    adapter can map Better Auth fields; SQL column names stay snake_case.


// import Drizzle's SQL helper for TiDB-safe timestamp defaults 🕒
import { sql } from 'drizzle-orm';
// import the MySQL column builders from `drizzle-orm` 🧱
import {
  bigint,
  boolean,
  index,
  int,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/mysql-core';


// 🕒 TiDB rejects `DEFAULT (now())` on timestamp(3); use matching CURRENT_TIMESTAMP(3)
const timestampNow = sql`CURRENT_TIMESTAMP(3)`;


// 🆔 Better Auth string IDs (UUID / nanoid) fit in 36 characters
export const AUTH_ID_LENGTH = 36;


// 👤 one row per signed-in person (Login, Register, Profile, Settings > Account)
export const user = mysqlTable('user', {
  // 🆔 Better Auth primary key (string, never AUTO_INCREMENT)
  id: varchar('id', { length: AUTH_ID_LENGTH }).primaryKey(),
  // 📛 display name from Register > Name
  name: varchar('name', { length: 255 }).notNull(),
  // 📧 unique email (Profile > Connected accounts > Email)
  email: varchar('email', { length: 255 }).notNull().unique(),
  // ✅ Better Auth stores verification as a boolean, not a timestamp
  emailVerified: boolean('email_verified').default(false).notNull(),
  // 🖼️ avatar URL (GitHub or upload); NULL falls back to initials
  image: text('image'),
  // 🕒 created / updated in UTC, millisecond precision like the rest of the schema
  createdAt: timestamp('created_at', { fsp: 3 }).default(timestampNow).notNull(),
  updatedAt: timestamp('updated_at', { fsp: 3 })
    .default(timestampNow)
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});


// 🍪 server-side sessions (the cookie holds the opaque token)
export const session = mysqlTable(
  'session',
  {
    // 🆔 session row id
    id: varchar('id', { length: AUTH_ID_LENGTH }).primaryKey(),
    // ⌛ when this session stops being valid
    expiresAt: timestamp('expires_at', { fsp: 3 }).notNull(),
    // 🔑 unique session token Better Auth looks up
    token: varchar('token', { length: 255 }).notNull().unique(),
    // 🕒 created / updated
    createdAt: timestamp('created_at', { fsp: 3 }).default(timestampNow).notNull(),
    updatedAt: timestamp('updated_at', { fsp: 3 })
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    // 🌍 optional client hints (never a secret)
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    // 🔗 owner: deleting the user deletes their sessions
    userId: varchar('user_id', { length: AUTH_ID_LENGTH })
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (table) => [
    // 🔎 Better Auth looks sessions up by user
    index('session_userId_idx').on(table.userId),
  ],
);


// 🔐 credentials + OAuth providers (password hash lives here; GitHub is providerId 'github')
export const account = mysqlTable(
  'account',
  {
    // 🆔 account row id
    id: varchar('id', { length: AUTH_ID_LENGTH }).primaryKey(),
    // 🏷️ provider's own account id (GitHub numeric id, or the user id for passwords)
    accountId: text('account_id').notNull(),
    // 🧩 'credential' | 'github' | …
    providerId: text('provider_id').notNull(),
    // 🔗 owner: deleting the user deletes their accounts
    userId: varchar('user_id', { length: AUTH_ID_LENGTH })
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    // 🎟️ OAuth tokens (Better Auth stores them; the app never logs them)
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { fsp: 3 }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { fsp: 3 }),
    scope: text('scope'),
    // 🔒 password hash for email + password users (NULL for GitHub-only)
    password: text('password'),
    createdAt: timestamp('created_at', { fsp: 3 }).default(timestampNow).notNull(),
    updatedAt: timestamp('updated_at', { fsp: 3 })
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    // 🔎 list a user's linked accounts (Profile > Connected accounts)
    index('account_userId_idx').on(table.userId),
  ],
);


// ✉️ magic links, email verification, password reset (single-use, short-lived)
export const verification = mysqlTable(
  'verification',
  {
    // 🆔 verification row id
    id: varchar('id', { length: AUTH_ID_LENGTH }).primaryKey(),
    // 📧 email or other identifier the token was issued for
    identifier: varchar('identifier', { length: 255 }).notNull(),
    // 🔏 token value Better Auth stores
    value: text('value').notNull(),
    // ⌛ magic links: +15 min (Login mock copy)
    expiresAt: timestamp('expires_at', { fsp: 3 }).notNull(),
    createdAt: timestamp('created_at', { fsp: 3 }).default(timestampNow).notNull(),
    updatedAt: timestamp('updated_at', { fsp: 3 })
      .default(timestampNow)
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    // 🔎 look up outstanding tokens by identifier
    index('verification_identifier_idx').on(table.identifier),
  ],
);


// 🚦 Better Auth database-backed rate-limit counters (storage: "database").
//    Serverless Functions do not share memory, so TiDB holds the window.
//    `lastRequest` is epoch milliseconds and MUST be BIGINT, not INT.
export const rateLimit = mysqlTable('rate_limit', {
  // 🆔 Better Auth primary key (string, never AUTO_INCREMENT)
  id: varchar('id', { length: AUTH_ID_LENGTH }).primaryKey(),
  // 🔑 unique limiter key (typically IP + path)
  key: varchar('key', { length: 255 }).notNull().unique(),
  // 🔢 requests counted in the current window
  count: int('count').notNull(),
  // 🕒 last request time as epoch ms (JS timestamps overflow INT)
  lastRequest: bigint('last_request', { mode: 'number' }).notNull(),
});
