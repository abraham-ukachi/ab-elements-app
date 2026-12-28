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
* @name: Drizzle Schema Barrel
* @file: database/schema.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> import * as schema from './schema'
*    -|> drizzle({ client, schema })
*
* @since: 0.2.45
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📐 drizzle-kit and `getDb()` both load this barrel: Better Auth tables, app tables, relations.


// 🔐 Better Auth's 4 standard tables + the database-backed rateLimit table
export * from './auth-schema.ts';
// 📦 every app & catalogue table
export * from './app-schema.ts';
// 🔗 Drizzle relations
export * from './relations.ts';


// 📋 expected table names (unit tests + migration sanity)
export const SCHEMA_TABLE_NAMES = [
  'user',
  'session',
  'account',
  'verification',
  'rate_limit',
  'locales',
  'doc_versions',
  'profiles',
  'user_settings',
  'email_preferences',
  'packages',
  'package_versions',
  'elements',
  'element_props',
  'element_examples',
  'doc_sections',
  'doc_pages',
  'doc_headings',
  'doc_page_relations',
  'redirects',
  'doc_page_stats',
  'search_documents',
  'search_queries',
  'bookmarks',
  'recently_viewed',
  'announcements',
  'email_deliveries',
  'feedback',
  'audit_logs',
] as const;
