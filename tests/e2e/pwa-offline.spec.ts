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
* @name: abElements Real Offline PWA - e2e
* @file: tests/e2e/pwa-offline.spec.ts
* @type: TypeScript (Playwright)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm build && pnpm test:e2e tests/e2e/pwa-offline.spec.ts
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📴 0.2.44: real `context.setOffline(true)` coverage. Complements `offline.spec.ts`
//    (localized `/offline` pages, EN/FR uncached fallback, same-page Ctrl+K) by
//    reloading precached homes, serving ES/RU fallbacks with working actions,
//    searching the warmed `ab-search` cache after an offline reload, and showing
//    the localized miss panel when that cache was never stored.

// import the test helpers 🎭
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
// import the shared PWA waits 🧰
import { readyHome, searchCachePaths, waitForSearchCache, waitForWorker, warmSearch } from './pwa-helpers';


// 🌍 one row per locale
const LOCALES = [
  {
    code: 'en',
    home: '/',
    docs: '/docs',
    uncached: '/docs/pwa-offline-probe-044',
    homeH1: 'Build Next.js UIs with AbElements',
    docsH1: 'Introduction',
    offlineH1: "You're offline",
    retry: 'Try again',
    back: 'Back to Home',
    dialog: 'Search',
    miss: "You're offline",
  },
  {
    code: 'fr',
    home: '/fr',
    docs: '/fr/docs',
    uncached: '/fr/docs/pwa-offline-probe-044',
    homeH1: 'Créez des interfaces Next.js avec AbElements',
    docsH1: 'Introduction',
    offlineH1: 'Vous êtes hors ligne',
    retry: 'Réessayer',
    back: 'Retour à l’accueil',
    dialog: 'Rechercher',
    miss: 'Vous êtes hors ligne',
  },
  {
    code: 'es',
    home: '/es',
    docs: '/es/docs',
    uncached: '/es/docs/pwa-offline-probe-044',
    homeH1: 'Crea interfaces Next.js con AbElements',
    docsH1: 'Introducción',
    offlineH1: 'Sin conexión',
    retry: 'Reintentar',
    back: 'Volver al inicio',
    dialog: 'Buscar',
    miss: 'Estás sin conexión',
  },
  {
    code: 'ru',
    home: '/ru',
    docs: '/ru/docs',
    uncached: '/ru/docs/pwa-offline-probe-044',
    homeH1: 'Создавайте интерфейсы Next.js с AbElements',
    docsH1: 'Введение',
    offlineH1: 'Нет подключения',
    retry: 'Повторить',
    back: 'На главную',
    dialog: 'Поиск',
    miss: 'Нет сети',
  },
] as const;


/**
 * `gotoOfflineFallback` - open an uncached URL while offline and wait for the fallback h1 📴
 *
 * @param { Page } page
 * @param { string } path
 * @param { string } heading
 */
async function gotoOfflineFallback(page: Page, path: string, heading: string): Promise<void> {
  // 🔁 a navigation can abort once while the worker finishes claiming
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await page.goto(path, { waitUntil: 'domcontentloaded' }).catch(() => null);
    if (await page.getByRole('heading', { level: 1, name: heading }).isVisible().catch(() => false)) return;
    await page.waitForTimeout(400);
  }
  // 📴
  await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible({ timeout: 15_000 });
}


test.describe('precached homes reload offline 🏠', () => {
  for (const locale of LOCALES) {
    test(`${locale.code} ${locale.home} reloads from the precache`, async ({ page, context, baseURL }) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width: 1280, height: 800 });
      await readyHome(page, context, baseURL, locale.home);
      await waitForWorker(page);
      // 📴 real offline, not a route abort
      await context.setOffline(true);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { level: 1, name: locale.homeH1 })).toBeVisible();
      await context.setOffline(false);
    });
  }
});


test.describe('runtime-cached docs reload offline 📚', () => {
  test('a visited /docs page reloads while offline', async ({ page, context, baseURL }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await readyHome(page, context, baseURL, '/');
    await waitForWorker(page);
    // 🔥 visit while online so Serwist stores the HTML in `others`
    await page.goto('/docs');
    await expect(page.getByRole('heading', { level: 1, name: 'Introduction' })).toBeVisible();
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1, name: 'Introduction' })).toBeVisible();
    await context.setOffline(false);
  });
});


test.describe('localized offline fallback + actions 📴', () => {
  for (const locale of LOCALES) {
    test(`${locale.code} uncached URL serves ${locale.home === '/' ? '/offline' : `${locale.home}/offline`} with working actions`, async ({ page, context, baseURL }) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width: 1280, height: 800 });
      await readyHome(page, context, baseURL, locale.home);
      await waitForWorker(page);
      await context.setOffline(true);
      // 🕵️ a path Home never prefetches
      await gotoOfflineFallback(page, locale.uncached, locale.offlineH1);
      await expect(page.getByRole('button', { name: locale.retry })).toBeVisible();
      await expect(page.getByRole('link', { name: locale.back })).toHaveAttribute('href', locale.home);
      // 🏠 Back to Home uses the precached locale home
      //    Chromium can abort a navigation that starts on a fallback document, so retry
      const back = page.getByRole('link', { name: locale.back });
      for (let attempt = 0; attempt < 6; attempt += 1) {
        if (await back.isVisible().catch(() => false)) await back.click();
        else await page.goto(locale.home, { waitUntil: 'domcontentloaded' }).catch(() => null);
        if (await page.getByRole('heading', { level: 1, name: locale.homeH1 }).isVisible().catch(() => false)) break;
        await page.waitForTimeout(500);
      }
      await expect(page.getByRole('heading', { level: 1, name: locale.homeH1 })).toBeVisible({ timeout: 15_000 });
      await context.setOffline(false);
    });
  }

  test('Try again keeps the English fallback while still offline', async ({ page, context, baseURL }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await readyHome(page, context, baseURL, '/');
    await waitForWorker(page);
    await context.setOffline(true);
    await gotoOfflineFallback(page, '/docs/pwa-offline-probe-044', "You're offline");
    // 🔁 reload the uncached URL; the worker serves the fallback again
    const retried = page.waitForEvent('framenavigated', (frame) => frame === page.mainFrame());
    await page.getByRole('button', { name: 'Try again' }).click();
    await retried;
    await expect(page.getByRole('heading', { level: 1, name: "You're offline" })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    await context.setOffline(false);
  });
});


test.describe('offline Ctrl+K against ab-search 🔎', () => {
  test('Ctrl+K still finds cached docs after an offline reload', async ({ page, context, baseURL }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await readyHome(page, context, baseURL, '/');
    await waitForWorker(page);
    // 🔥 warm through the worker so `ab-search` is populated
    await warmSearch(page, 'Search');
    await waitForSearchCache(page, 'en');
    // 📴 reload clears the in-memory index; the worker cache must answer
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1, name: 'Build Next.js UIs with AbElements' })).toBeVisible();
    expect(await searchCachePaths(page)).toEqual(expect.arrayContaining(['/api/search/en', '/api/search/icons']));
    await page.keyboard.press('Control+k');
    const drawer = page.getByRole('dialog', { name: 'Search' });
    await expect(drawer).toBeVisible();
    await drawer.getByRole('combobox').fill('button');
    await expect(drawer.getByRole('option').first()).toBeVisible();
    await expect(drawer.locator('[data-ab-part="search-offline"]')).toHaveCount(0);
    await context.setOffline(false);
  });
});


test.describe('offline Ctrl+K uncached miss 📴', () => {
  for (const locale of LOCALES) {
    test(`${locale.code} shows the localized offline panel when ab-search is empty`, async ({ page, context, baseURL }) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width: 1280, height: 800 });
      await readyHome(page, context, baseURL, locale.home);
      await waitForWorker(page);
      // 📴 real offline: Ctrl+K must not reach the network
      await context.setOffline(true);
      // 🧹 drop the SWR snapshot; HTTP cache is cleared below so a miss stays a miss
      await page.evaluate(async () => {
        await caches.delete('ab-search');
      });
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.clearBrowserCache');
      await cdp.detach();
      // 📴 CDP can restore the online bit; keep the context offline
      await context.setOffline(true);
      // 🔁 reload clears the in-memory index
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.evaluate(async () => {
        await caches.delete('ab-search');
      });
      expect(await page.evaluate(() => navigator.onLine)).toBe(false);
      await expect(page.getByRole('heading', { level: 1, name: locale.homeH1 })).toBeVisible();
      await page.keyboard.press('Control+k');
      const drawer = page.getByRole('dialog', { name: locale.dialog });
      await expect(drawer).toBeVisible();
      await drawer.getByRole('combobox').fill('button');
      await expect(drawer.locator('[data-ab-part="search-offline"]')).toBeVisible();
      await expect(drawer.locator('[data-ab-part="search-offline"]')).toContainText(locale.miss);
      await expect(drawer.locator('[data-ab-part="search-empty"]')).toHaveCount(0);
      await context.setOffline(false);
    });
  }
});
