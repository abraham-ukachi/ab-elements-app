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
* @name: abElements Offline Fallback - e2e
* @file: tests/e2e/offline.spec.ts
* @type: TypeScript (Playwright)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm build && pnpm test:e2e tests/e2e/offline.spec.ts
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📴 0.2.42: `/offline` in every locale, zero horizontal overflow at 390px (including FR / RU),
//    a failed offline navigation falls back to the matching locale page, and Ctrl+K still
//    searches cached docs / icons and can open a result.

// import the test helpers and the page type 🎭
import { expect, test } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';
// import the shared opener 🧰
import { openPage } from './layout-helpers';


// 🌍 one row per locale: path, h1, Try again, Back to Home, Home href
const LOCALES = [
  { code: 'en', path: '/offline', home: '/', h1: "You're offline", retry: 'Try again', back: 'Back to Home', search: 'Search' },
  { code: 'fr', path: '/fr/offline', home: '/fr', h1: 'Vous êtes hors ligne', retry: 'Réessayer', back: 'Retour à l’accueil', search: 'Rechercher' },
  { code: 'es', path: '/es/offline', home: '/es', h1: 'Sin conexión', retry: 'Reintentar', back: 'Volver al inicio', search: 'Buscar' },
  { code: 'ru', path: '/ru/offline', home: '/ru', h1: 'Нет подключения', retry: 'Повторить', back: 'На главную', search: 'Поиск' },
] as const;


/**
 * `readyHome` - open a locale Home with Splash skipped and the hello cookie set 🏠
 *
 * @param { Page } page
 * @param { BrowserContext } context
 * @param { string | undefined } baseURL
 * @param { string } path
 */
async function readyHome(page: Page, context: BrowserContext, baseURL: string | undefined, path: string): Promise<void> {
  // 🍪 returning visitor: `/` is Home, not the Welcome
  await context.addCookies([{ name: 'AB_APP_HELLO', value: 'true', url: baseURL! }]);
  // 🏠
  await openPage(page, path);
}


/**
 * `waitForWorker` - wait until `/serwist/sw.js` is active and controlling 🛠️
 *
 * @param { Page } page
 */
async function waitForWorker(page: Page): Promise<void> {
  // 🛠️ ready, then a controller (clientsClaim)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // 🔁 the first visit may register before the page is controlled
  if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
    await page.reload();
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
  }
  await expect.poll(async () => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  // 📦 fallbacks only work after the offline HTML is in Cache Storage
  await expect.poll(async () => page.evaluate(async () => {
    const keys = await caches.keys();
    for (const key of keys) {
      const cache = await caches.open(key);
      // 🔖 Serwist stores `/offline?__WB_REVISION__=<version>`
      if (await cache.match('/offline', { ignoreSearch: true }) && await cache.match('/fr/offline', { ignoreSearch: true })) return true;
    }
    return false;
  })).toBe(true);
}


/**
 * `noOverflow` - the document is not wider than the viewport 📏
 *
 * @param { Page } page
 */
async function noOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}


/**
 * `gotoOfflineFallback` - open an uncached URL while offline and wait for the fallback h1 📴
 *
 * A navigation can abort once while the worker finishes claiming the page, so retry a few times.
 *
 * @param { Page } page
 * @param { string } path
 * @param { string } heading
 */
async function gotoOfflineFallback(page: Page, path: string, heading: string): Promise<void> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.goto(path, { waitUntil: 'domcontentloaded' }).catch(() => null);
    if (await page.getByRole('heading', { level: 1, name: heading }).isVisible().catch(() => false)) return;
    await page.waitForTimeout(300);
  }
  await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible({ timeout: 15_000 });
}


test.describe('localized offline pages 📴', () => {
  for (const locale of LOCALES) {
    test(`${locale.code} ${locale.path} shows the spec copy`, async ({ page, context, baseURL }) => {
      await context.addCookies([{ name: 'AB_APP_HELLO', value: 'true', url: baseURL! }]);
      await openPage(page, locale.path);
      await expect(page.getByRole('heading', { level: 1, name: locale.h1 })).toBeVisible();
      await expect(page.getByRole('button', { name: locale.retry })).toBeVisible();
      await expect(page.getByRole('link', { name: locale.back })).toHaveAttribute('href', locale.home);
      await expect(page.locator('[data-icon="cloud"]')).toBeVisible();
    });
  }

  for (const locale of LOCALES) {
    test(`${locale.code} has zero horizontal overflow at 390px`, async ({ page, context, baseURL }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await context.addCookies([{ name: 'AB_APP_HELLO', value: 'true', url: baseURL! }]);
      await openPage(page, locale.path);
      await expect(page.getByRole('heading', { level: 1, name: locale.h1 })).toBeVisible();
      await noOverflow(page);
    });
  }
});


test.describe('offline navigation fallback 📴', () => {
  test('an uncached English docs URL falls back to /offline', async ({ page, context, baseURL }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await readyHome(page, context, baseURL, '/');
    await waitForWorker(page);
    // 📴 drop the network, then ask for a page that was never visited
    await context.setOffline(true);
    // 🕵️ a path Home never prefetches, so the HTML cannot already be in the runtime cache
    await gotoOfflineFallback(page, '/docs/offline-probe-uncached', "You're offline");
    await context.setOffline(false);
  });

  test('an uncached French URL falls back to /fr/offline', async ({ page, context, baseURL }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await readyHome(page, context, baseURL, '/fr');
    await waitForWorker(page);
    await context.setOffline(true);
    await gotoOfflineFallback(page, '/fr/docs/offline-probe-uncached', 'Vous êtes hors ligne');
    await context.setOffline(false);
  });
});


test.describe('offline Ctrl+K 🔎', () => {
  test('Ctrl+K searches cached docs and icons, then opens a result', async ({ page, context, baseURL }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await readyHome(page, context, baseURL, '/');
    await waitForWorker(page);
    // 🔥 warm the snapshots while online
    await page.keyboard.press('Control+k');
    const drawer = page.getByRole('dialog', { name: 'Search' });
    await expect(drawer).toBeVisible();
    await drawer.getByRole('combobox').fill('button');
    await expect(drawer.getByRole('option').first()).toBeVisible();
    // ⎋ first Escape clears the query, the next closes Search (0.2.39)
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();

    // 📴 offline: Ctrl+K still opens and finds cached rows
    await context.setOffline(true);
    await page.keyboard.press('Control+k');
    await expect(drawer).toBeVisible();
    await drawer.getByRole('combobox').fill('button');
    await expect(drawer.getByRole('option').first()).toBeVisible();
    await expect(drawer.locator('[data-ab-part="search-offline"]')).toHaveCount(0);
    // 🔣 an icon query uses the cached icons index
    await drawer.getByRole('combobox').fill('home');
    await expect(drawer.getByRole('option').first()).toBeVisible();
    // 🔗 opening a result navigates
    await drawer.getByRole('option').first().click();
    await expect(drawer).toBeHidden();
    await context.setOffline(false);
  });
});
