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
* @name: abElements Offline Fallback Tests
* @file: tests/unit/offline.test.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm test tests/unit/offline.test.ts
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📴 0.2.42: locale matching for the Serwist fallback, the four offline URLs, Home / shortcut
//    prefixes, and the Offline messages (same keys, localized titles).

// import the file reader 📁
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
// import the test helpers 🧪
import { describe, expect, it } from 'vitest';
// import the fallback helpers 📴
import {
  OFFLINE_SHORTCUTS,
  SERWIST_OFFLINE_PATHS,
  SERWIST_SEARCH_PATHS,
  isDocumentNavigation,
  isPrefixedLocalePath,
  localeFromPathname,
  localizeOfflineHref,
  offlineFallbackUrl,
  offlineHomePath,
  offlinePathForLocale,
} from '@/lib/offline';


// 📂 read a repo file as text
const read = (file: string): string => readFileSync(join(process.cwd(), file), 'utf8');

// 🌍 the four locales
const LOCALES = ['en', 'fr', 'es', 'ru'] as const;

// 📖 Offline messages of one locale
const offlineMessages = (locale: string) =>
  JSON.parse(read(`messages/${locale}.json`)).Offline as Record<string, string>;


describe('offline fallback matching 📴', () => {
  it('maps each locale path to its offline page', () => {
    // 🇬🇧 English stays unprefixed
    expect(offlineFallbackUrl('/')).toBe('/offline');
    expect(offlineFallbackUrl('/docs/quick-start')).toBe('/offline');
    expect(offlineFallbackUrl('/icons')).toBe('/offline');
    // 🇫🇷 🇪🇸 🇷🇺 prefixed paths
    expect(offlineFallbackUrl('/fr')).toBe('/fr/offline');
    expect(offlineFallbackUrl('/fr/docs/quick-start')).toBe('/fr/offline');
    expect(offlineFallbackUrl('/es/icons')).toBe('/es/offline');
    expect(offlineFallbackUrl('/ru')).toBe('/ru/offline');
    expect(offlineFallbackUrl('/ru/changelog')).toBe('/ru/offline');
  });

  it('does not treat a longer English segment as a locale prefix', () => {
    // 🚫 `/frozen` is not French
    expect(isPrefixedLocalePath('/frozen', 'fr')).toBe(false);
    expect(localeFromPathname('/frozen')).toBe('en');
    expect(offlineFallbackUrl('/frozen')).toBe('/offline');
  });

  it('returns the locale Home and the four static offline paths', () => {
    expect(offlineHomePath('en')).toBe('/');
    expect(offlineHomePath('fr')).toBe('/fr');
    expect(offlineHomePath('es')).toBe('/es');
    expect(offlineHomePath('ru')).toBe('/ru');
    expect(offlinePathForLocale('en')).toBe('/offline');
    expect([...SERWIST_OFFLINE_PATHS]).toEqual(['/offline', '/fr/offline', '/es/offline', '/ru/offline']);
    expect([...SERWIST_SEARCH_PATHS]).toContain('/api/search/icons');
    expect([...SERWIST_SEARCH_PATHS]).toContain('/api/search/fr');
  });

  it('prefixes cached shortcuts for fr / es / ru', () => {
    expect(OFFLINE_SHORTCUTS.map((item) => item.id)).toEqual(['home', 'quickStart', 'icons']);
    expect(localizeOfflineHref('/', 'en')).toBe('/');
    expect(localizeOfflineHref('/docs/quick-start', 'fr')).toBe('/fr/docs/quick-start');
    expect(localizeOfflineHref('/icons', 'ru')).toBe('/ru/icons');
  });

  it('treats document and navigate requests as fallback candidates', () => {
    // 📄 a top-level navigation
    expect(isDocumentNavigation({ destination: 'document', mode: 'navigate' } as Request)).toBe(true);
    expect(isDocumentNavigation({ destination: '', mode: 'navigate' } as Request)).toBe(true);
    // ⏭️ a script fetch is not
    expect(isDocumentNavigation({ destination: 'script', mode: 'cors' } as Request)).toBe(false);
  });
});


describe('Offline messages 🌍', () => {
  const EN = offlineMessages('en');

  it('en uses the spec titles and actions', () => {
    expect(EN.title).toBe("You're offline");
    expect(EN.tryAgain).toBe('Try again');
    expect(EN.backHome).toBe('Back to Home');
    expect(EN.home).toBe('Home');
    expect(EN.quickStart).toBe('Quick start');
    expect(EN.icons).toBe('Icons');
    expect(EN.lede.length).toBeGreaterThan(20);
  });

  it('fr / es / ru keep the same keys and the spec titles', () => {
    expect(offlineMessages('fr').title).toBe('Vous êtes hors ligne');
    expect(offlineMessages('es').title).toBe('Sin conexión');
    expect(offlineMessages('ru').title).toBe('Нет подключения');
    for (const locale of LOCALES.filter((code) => code !== 'en')) {
      const messages = offlineMessages(locale);
      expect(Object.keys(messages).sort()).toEqual(Object.keys(EN).sort());
      expect(messages.title).not.toBe(EN.title);
      expect(messages.tryAgain).not.toBe(EN.tryAgain);
      expect(messages.backHome).not.toBe(EN.backHome);
    }
  });
});


describe('offline page wiring 📄', () => {
  it('prerenders the four locales from app/[locale]/offline/page.tsx', () => {
    const page = read('app/[locale]/offline/page.tsx');
    expect(page).toContain('generateAbStaticParams');
    expect(page).toContain('OfflineView');
    expect(page).toContain("namespace: 'Offline'");
  });

  it('reloads on Try again and uses useAbOnline for recovery', () => {
    const actions = read('components/app/offline/actions.tsx');
    expect(actions).toContain('window.location.reload()');
    expect(actions).toContain('useAbOnline');
    expect(actions).toContain('ab-nextjs-hooks/useAbOnline');
    // ⏳ 0.2.44: recovery waits, then re-checks navigator.onLine
    expect(actions).toContain('navigator.onLine');
    expect(actions).toContain('setTimeout');
  });
});
