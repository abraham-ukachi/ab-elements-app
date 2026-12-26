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
* @name: abElements Serwist Constants
* @file: lib/serwist.ts
* @type: TypeScript
 * @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> additionalPrecacheEntries() // → [{ url: '/', revision: '0.2.43' }, …]
*    -|> SERWIST_SW_URL              // → `/serwist/sw.js`
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🛠️ 0.2.41: shared Serwist constants for the route handler, the locale layout and the unit tests.
//    The worker itself lives in `app/sw.ts` (compiled by `@serwist/turbopack` at `/serwist/sw.js`).
//    0.2.42 also precaches the four offline pages and the search snapshots.

// import the app version so a release invalidates the precached locale homes 🔖
import packageJson from '@/package.json';
// import the offline pages this release precaches 📴
import { SERWIST_OFFLINE_PATHS } from '@/lib/offline';


// 🔗 the URL `SerwistProvider` registers (`Service-Worker-Allowed: /` lets it control the whole site)
export const SERWIST_SW_URL = '/serwist/sw.js';

// 🌍 the four locale homes (`as-needed`: English stays at `/`)
export const SERWIST_HOME_PATHS = ['/', '/fr', '/es', '/ru'] as const;


/**
 * `serwistPrecacheRevision` 🔖
 *
 * Deterministic revision for the extra precache entries. The package version changes on every
 * release, so a new deploy drops the previous HTML instead of pinning a stale home page.
 *
 * @returns { string }
 */
export function serwistPrecacheRevision(): string {
  // 🔖 e.g. `0.2.43`
  return packageJson.version;
}


/**
 * `additionalPrecacheEntries` 📦
 *
 * Precache `/`, `/fr`, `/es` and `/ru` with the package revision. Serwist already precaches the
 * hashed `/_next/static` assets; these HTML shells make the locale homes available offline.
 * 0.2.42 also precaches the four offline fallbacks. Search snapshots stay on the
 * `ab-search` StaleWhileRevalidate cache (warmed on idle) so install stays small.
 *
 * @returns { { url: string; revision: string }[] }
 */
export function additionalPrecacheEntries(): { url: string; revision: string }[] {
  // 🔖 one revision for every extra URL of this release
  const revision = serwistPrecacheRevision();
  // 🌍 homes, then 📴 offline pages
  return [...SERWIST_HOME_PATHS, ...SERWIST_OFFLINE_PATHS].map((url) => ({ url, revision }));
}
