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
* @name: abElements Offline Fallback Helpers
* @file: lib/offline.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> offlineFallbackUrl('/fr/docs/quick-start') // → '/fr/offline'
*    -|> offlineHomePath('es')                     // → '/es'
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📴 0.2.42: locale matching for the Serwist navigation fallback, plus the four offline URLs
//    the worker precaches. English stays unprefixed (`/offline`); `fr` / `es` / `ru` keep theirs.

// 🌍 the four locales, in the same order as i18n/config
export const OFFLINE_LOCALES = ['en', 'fr', 'es', 'ru'] as const;

// 🌍 one of those four (kept local so the service worker can import this file)
export type OfflineLocale = (typeof OFFLINE_LOCALES)[number];

// 🔗 the four static offline pages (`as-needed`: English stays at `/offline`)
export const SERWIST_OFFLINE_PATHS = ['/offline', '/fr/offline', '/es/offline', '/ru/offline'] as const;

// 🔎 search snapshots the worker precaches so Ctrl+K still works offline
export const SERWIST_SEARCH_PATHS = [
  '/api/search/en',
  '/api/search/fr',
  '/api/search/es',
  '/api/search/ru',
  '/api/search/icons',
] as const;

// 📚 cached shortcuts under the divider (Home, Quick start, Icons)
export const OFFLINE_SHORTCUTS = [
  { id: 'home', href: '/' },
  { id: 'quickStart', href: '/docs/quick-start' },
  { id: 'icons', href: '/icons' },
] as const;


/**
 * `isPrefixedLocalePath` - whether `pathname` belongs to `fr` / `es` / `ru` 🌍
 *
 * `/fr` and `/fr/docs` match French. `/frozen` does not.
 *
 * @param { string } pathname
 * @param { 'fr' | 'es' | 'ru' } locale
 * @returns { boolean }
 */
export function isPrefixedLocalePath(pathname: string, locale: 'fr' | 'es' | 'ru'): boolean {
  // 🌍 exact home or a nested path
  return pathname === `/${locale}` || pathname.startsWith(`/${locale}/`);
}


/**
 * `localeFromPathname` - the locale of a request path (`as-needed`) 🌍
 *
 * @param { string } pathname
 * @returns { OfflineLocale }
 */
export function localeFromPathname(pathname: string): OfflineLocale {
  // 🇫🇷 🇪🇸 🇷🇺 prefixed locales first
  if (isPrefixedLocalePath(pathname, 'fr')) return 'fr';
  if (isPrefixedLocalePath(pathname, 'es')) return 'es';
  if (isPrefixedLocalePath(pathname, 'ru')) return 'ru';
  // 🇬🇧 everything else is English
  return 'en';
}


/**
 * `offlinePathForLocale` - `/offline`, `/fr/offline`, `/es/offline` or `/ru/offline` 📴
 *
 * @param { string } locale
 * @returns { string }
 */
export function offlinePathForLocale(locale: string): string {
  // 🇬🇧 English stays at the root
  if (locale === 'fr' || locale === 'es' || locale === 'ru') return `/${locale}/offline`;
  // 🇬🇧
  return '/offline';
}


/**
 * `offlineFallbackUrl` - the offline page that matches a navigation path 📴
 *
 * `/fr/...` → `/fr/offline`, `/es/...` → `/es/offline`, `/ru/...` → `/ru/offline`, else `/offline`.
 *
 * @param { string } pathname
 * @returns { string }
 */
export function offlineFallbackUrl(pathname: string): string {
  // 🌍 pick the matching locale page
  return offlinePathForLocale(localeFromPathname(pathname));
}


/**
 * `offlineHomePath` - the locale Home (`/`, `/fr`, `/es`, `/ru`) 🏠
 *
 * @param { string } locale
 * @returns { string }
 */
export function offlineHomePath(locale: string): string {
  // 🌍 prefixed homes
  if (locale === 'fr' || locale === 'es' || locale === 'ru') return `/${locale}`;
  // 🇬🇧
  return '/';
}


/**
 * `localizeOfflineHref` - prefix a locale-free path (`/docs/quick-start` → `/fr/docs/quick-start`) 🔗
 *
 * @param { string } href
 * @param { string } locale
 * @returns { string }
 */
export function localizeOfflineHref(href: string, locale: string): string {
  // 🇬🇧 English stays unprefixed
  if (locale !== 'fr' && locale !== 'es' && locale !== 'ru') return href;
  // 🏠 Home is just the prefix
  if (href === '/') return `/${locale}`;
  // 🔗
  return `/${locale}${href}`;
}


/**
 * `isDocumentNavigation` - a top-level HTML navigation the fallback may replace 📄
 *
 * @param { Request } request
 * @returns { boolean }
 */
export function isDocumentNavigation(request: Request): boolean {
  // 📄 destination is the reliable signal; mode covers older engines
  return request.destination === 'document' || request.mode === 'navigate';
}
