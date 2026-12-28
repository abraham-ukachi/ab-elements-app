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
* @name: abElements Service Worker
* @file: app/sw.ts
* @type: TypeScript (service worker)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> // compiled by `@serwist/turbopack` and served at `/serwist/sw.js`
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


/// <reference lib="esnext" />
/// <reference lib="webworker" />

// 🛠️ 0.2.41: the Serwist worker. `skipWaiting` stays false so a waiting worker does not take over
//    until the page posts `{ type: 'SKIP_WAITING' }` (the 0.2.43 "A new version is available · Reload"
//    prompt). Serwist already listens for that message when `skipWaiting` is false.
//    0.2.43: the locale layout posts that message from the Reload action; `addEventListeners()`
//    keeps Serwist's SKIP_WAITING handler, `clientsClaim` and navigation preload.
//    `/api/auth/*` uses NetworkOnly BEFORE `defaultCache`, so session cookies are never cached.
//    `/api/search/*` uses StaleWhileRevalidate BEFORE `defaultCache` (whose `/api/*` rule is NetworkFirst),
//    so search stays fast & offline while a deploy still revalidates the snapshot.
//    0.2.42: a failed document navigation falls back to the matching locale offline page
//    (`/fr/...` → `/fr/offline`, `/es/...` → `/es/offline`, `/ru/...` → `/ru/offline`, else `/offline`).

// import the Next.js default runtime cache from `@serwist/turbopack` 📦
import { defaultCache } from '@serwist/turbopack/worker';
// import the Serwist runtime, the search strategy & the cache types 🛠️
import type { PrecacheEntry, SerwistGlobalConfig } from 'serwist';
import { ExpirationPlugin, NetworkOnly, Serwist, StaleWhileRevalidate } from 'serwist';
// import the locale fallback matcher (relative: the worker compile has no `@/` alias) 📴
import { isDocumentNavigation, localeFromPathname } from '../lib/offline';


// 📌 Serwist replaces `self.__SW_MANIFEST` with the precache list at compile time
declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

// 👷 the worker global (this file is not a window script)
declare const self: ServiceWorkerGlobalScope;


// 🔐 `/api/auth` and `/api/auth/*` — NetworkOnly. Session cookies and credential
//    responses must never land in Cache Storage (defaultCache's `/api/*` rule is
//    NetworkFirst for GET, which would otherwise keep a stale session snapshot).
const authCaching = {
  matcher: ({ sameOrigin, url }: { sameOrigin: boolean; url: URL }): boolean =>
    sameOrigin && (url.pathname === '/api/auth' || url.pathname.startsWith('/api/auth/')),
  handler: new NetworkOnly(),
};


// 🔎 `/api/search/<locale>` and `/api/search/icons` — StaleWhileRevalidate so a visit serves the
//    cached snapshot immediately and refreshes it in the background. A new deploy is never pinned
//    the way CacheFirst would pin it, and a slow network still falls back to the last snapshot.
const searchCaching = {
  matcher: ({ sameOrigin, url }: { sameOrigin: boolean; url: URL }): boolean =>
    sameOrigin && url.pathname.startsWith('/api/search/'),
  method: 'GET' as const,
  handler: new StaleWhileRevalidate({
    cacheName: 'ab-search',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 16,
        maxAgeSeconds: 24 * 60 * 60,
        maxAgeFrom: 'last-used',
      }),
    ],
  }),
};


// 📴 document navigations only (RSC / fetch stay on their own strategies)
function documentFallback(locale: 'en' | 'fr' | 'es' | 'ru') {
  // 🎯 match this locale's paths
  return ({ request }: { request: Request }): boolean => {
    // ⏭️ not a page navigation
    if (!isDocumentNavigation(request)) return false;
    // 🌍 the path of the failed request
    const pathname = new URL(request.url).pathname;
    // ✅ this locale
    return localeFromPathname(pathname) === locale;
  };
}


// 🛠️ the worker: search first, then Serwist's Next.js defaults
const serwist = new Serwist({
  /* Precache */
  precacheEntries: self.__SW_MANIFEST,
  /* Updates */
  // ⏸️ wait: 0.2.43 will post SKIP_WAITING from the reload prompt
  skipWaiting: false,
  // 📌 take control of open pages once this worker activates
  clientsClaim: true,
  // 🚀 preload navigations while the worker boots
  navigationPreload: true,
  /* Runtime */
  runtimeCaching: [authCaching, searchCaching, ...defaultCache],
  /* Offline navigations */
  // 📴 more specific locales first; English is the default
  fallbacks: {
    entries: [
      { url: '/fr/offline', matcher: documentFallback('fr') },
      { url: '/es/offline', matcher: documentFallback('es') },
      { url: '/ru/offline', matcher: documentFallback('ru') },
      { url: '/offline', matcher: documentFallback('en') },
    ],
  },
});

// 🎧 install, activate, fetch, message (including SKIP_WAITING)
serwist.addEventListeners();
