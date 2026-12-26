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
* @name: abElements PWA e2e helpers
* @file: tests/e2e/pwa-helpers.ts
* @type: TypeScript (Playwright)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> await waitForWorker(page); // Serwist controls + homes/offline HTML are cached 🛠️
*    -|> await waitForSearchCache(page, 'en'); // `ab-search` holds the locale snapshot 🔎
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🛠️ 0.2.44: shared waits for the installability + real-offline suites. Existing
//    `offline.spec.ts` keeps its own helper; these waits also poll `ab-search`.

// import the expect helper and the page / context types 🎭
import { expect } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';
// import the shared opener 🧰
import { openPage } from './layout-helpers';


/**
 * `readyHome` - returning visitor, Splash skipped 🏠
 *
 * @param { Page } page
 * @param { BrowserContext } context
 * @param { string | undefined } baseURL
 * @param { string } path
 */
export async function readyHome(page: Page, context: BrowserContext, baseURL: string | undefined, path: string): Promise<void> {
  // 🍪 `/` is Home, not the Welcome
  await context.addCookies([{ name: 'AB_APP_HELLO', value: 'true', url: baseURL! }]);
  // 🏠
  await openPage(page, path);
}


/**
 * `waitForWorker` - `/serwist/sw.js` is active, controlling, and the fallbacks are cached 🛠️
 *
 * @param { Page } page
 */
export async function waitForWorker(page: Page): Promise<void> {
  // 🛠️ registration finished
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
  // 📌 clientsClaim
  await expect.poll(async () => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  // 📦 homes + offline HTML must be in Cache Storage before an offline navigation
  await expect.poll(async () => page.evaluate(async () => {
    const keys = await caches.keys();
    for (const key of keys) {
      const cache = await caches.open(key);
      // 🔖 Serwist stores `/?__WB_REVISION__=<version>`
      if (
        await cache.match('/', { ignoreSearch: true })
        && await cache.match('/fr', { ignoreSearch: true })
        && await cache.match('/es', { ignoreSearch: true })
        && await cache.match('/ru', { ignoreSearch: true })
        && await cache.match('/offline', { ignoreSearch: true })
        && await cache.match('/fr/offline', { ignoreSearch: true })
        && await cache.match('/es/offline', { ignoreSearch: true })
        && await cache.match('/ru/offline', { ignoreSearch: true })
      ) return true;
    }
    return false;
  })).toBe(true);
}


/**
 * `searchCachePaths` - pathnames currently stored in `ab-search` 🔎
 *
 * @param { Page } page
 * @returns { Promise<string[]> }
 */
export async function searchCachePaths(page: Page): Promise<string[]> {
  // 🗄️
  return page.evaluate(async () => {
    // 🫥 no cache yet
    if (!(await caches.keys()).includes('ab-search')) return [];
    // 📦
    const cache = await caches.open('ab-search');
    // 🔗
    return (await cache.keys()).map((request) => new URL(request.url).pathname);
  });
}


/**
 * `waitForSearchCache` - poll until `ab-search` holds the locale snapshot + icons 🔎
 *
 * @param { Page } page
 * @param { string } locale
 */
export async function waitForSearchCache(page: Page, locale: string): Promise<void> {
  // ⏳ 0.2.44 fills this after the worker controls the page
  await expect.poll(async () => {
    const paths = await searchCachePaths(page);
    return paths.includes(`/api/search/${locale}`) && paths.includes('/api/search/icons');
  }).toBe(true);
}


/**
 * `warmSearch` - open Ctrl+K, wait for a hit, then close 🔎
 *
 * @param { Page } page
 * @param { string } dialog
 */
export async function warmSearch(page: Page, dialog: string): Promise<void> {
  // ⌨️
  await page.keyboard.press('Control+k');
  // 🗄️
  const drawer = page.getByRole('dialog', { name: dialog });
  await expect(drawer).toBeVisible();
  // 🔤 a query that always hits
  await drawer.getByRole('combobox').fill('button');
  await expect(drawer.getByRole('option').first()).toBeVisible();
  // ⎋ clear, then close
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
}
