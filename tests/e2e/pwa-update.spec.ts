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
* @name: abElements PWA Update + iOS A2HS - e2e
* @file: tests/e2e/pwa-update.spec.ts
* @type: TypeScript (Playwright)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm build && pnpm test:e2e tests/e2e/pwa-update.spec.ts
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📱 0.2.43: iOS A2HS hint visibility, dismiss persistence, G12 toast deferral,
//    and the localized update toast.

// import the test helpers 🎭
import { expect, test } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';
// import the shared opener 🧰
import { openPage } from './layout-helpers';


// 🦁 iPhone Safari UA
const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
// 🚫 Chrome on iOS
const IPHONE_CHROME =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1';

// 🌍 locale homes + install titles
const LOCALES = [
  { path: '/', title: 'Install AbElements', update: 'A new version is available', reload: 'Reload' },
  { path: '/fr', title: 'Installer AbElements', update: 'Une nouvelle version est disponible', reload: 'Recharger' },
  { path: '/es', title: 'Instalar AbElements', update: 'Hay una nueva versión disponible', reload: 'Recargar' },
  { path: '/ru', title: 'Установить AbElements', update: 'Доступна новая версия', reload: 'Перезагрузить' },
] as const;


/**
 * `readyHome` - returning visitor, Splash skipped 🏠
 */
async function readyHome(page: Page, context: BrowserContext, baseURL: string | undefined, path: string): Promise<void> {
  // 🍪
  await context.addCookies([{ name: 'AB_APP_HELLO', value: 'true', url: baseURL! }]);
  // 🏠
  await openPage(page, path);
}


/**
 * `stubWaitingWorker` - pretend Serwist already has a waiting worker ⏸️
 *
 * Patches `getRegistration` after load, then asks the page to re-check by
 * dispatching a registration `waiting` event through a fresh watcher cycle:
 * we override `registration.waiting` and fire `waiting`.
 */
async function stubWaitingWorker(page: Page): Promise<void> {
  // 🛠️ wait until a worker controls the page (waitingWorkerOf needs a controller)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
    await page.reload();
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
  }
  await page.evaluate(async () => {
    // 📨 record SKIP_WAITING
    (window as unknown as { __skipWaiting?: unknown }).__skipWaiting = null;
    const waiting = {
      postMessage: (message: unknown) => {
        (window as unknown as { __skipWaiting?: unknown }).__skipWaiting = message;
      },
    };
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) throw new Error('no service worker registration');
    // ⏸️ expose a waiting worker
    Object.defineProperty(registration, 'waiting', { configurable: true, get: () => waiting });
    // 👂 the prompt listens for `waiting`
    registration.dispatchEvent(new Event('waiting'));
  });
}


test.describe('iOS Add to Home Screen hint 📱', () => {
  test.use({ userAgent: IPHONE_SAFARI, viewport: { width: 390, height: 844 } });

  test('shows on iOS Safari and stays dismissed after reload', async ({ page, context, baseURL }) => {
    // 🏠
    await readyHome(page, context, baseURL, '/');
    // 📱 the banner
    const hint = page.locator('[data-ab-ios-a2hs]');
    await expect(hint).toBeVisible();
    await expect(hint.getByText('Install AbElements')).toBeVisible();
    // ❌ dismiss
    await page.locator('[data-ab-ios-a2hs-dismiss]').click();
    await expect(hint).toHaveCount(0);
    // 🗄️ persisted
    expect(await page.evaluate(() => localStorage.getItem('ab-ios-a2hs-dismissed'))).toBe('1');
    // 🔁 reload keeps it hidden
    await openPage(page, '/');
    await expect(page.locator('[data-ab-ios-a2hs]')).toHaveCount(0);
  });

  for (const locale of LOCALES) {
    test(`localizes the hint on ${locale.path}`, async ({ page, context, baseURL }) => {
      await readyHome(page, context, baseURL, locale.path);
      await expect(page.locator('[data-ab-ios-a2hs]').getByText(locale.title)).toBeVisible();
    });
  }
});


test.describe('iOS A2HS exclusions 🚫', () => {
  test('hides on Chrome for iOS', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ userAgent: IPHONE_CHROME, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await readyHome(page, context, baseURL, '/');
    await expect(page.locator('[data-ab-ios-a2hs]')).toHaveCount(0);
    await context.close();
  });

  test('hides in standalone mode', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ userAgent: IPHONE_SAFARI, viewport: { width: 390, height: 844 } });
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'standalone', { configurable: true, get: () => true });
    });
    const page = await context.newPage();
    await readyHome(page, context, baseURL, '/');
    await expect(page.locator('[data-ab-ios-a2hs]')).toHaveCount(0);
    await context.close();
  });

  test('hides on desktop Chrome', async ({ page, context, baseURL }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await readyHome(page, context, baseURL, '/');
    await expect(page.locator('[data-ab-ios-a2hs]')).toHaveCount(0);
  });
});


test.describe('G12 update toast 🍞', () => {
  test('shows one localized toast, posts SKIP_WAITING, and hides the iOS hint', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ userAgent: IPHONE_SAFARI, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await readyHome(page, context, baseURL, '/');
    // 📱 hint first
    await expect(page.locator('[data-ab-ios-a2hs]')).toBeVisible();
    // ⏸️ waiting worker
    await stubWaitingWorker(page);
    // 🍞 one toast
    const toast = page.locator('[data-ab-toast]');
    await expect(toast).toHaveCount(1);
    await expect(toast.getByText('A new version is available')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reload' })).toBeVisible();
    // 🙈 hint defers
    await expect(page.locator('[data-ab-ios-a2hs]')).toHaveCount(0);
    // 🔁 a second waiting event still shows one toast
    await stubWaitingWorker(page);
    await expect(page.locator('[data-ab-toast]')).toHaveCount(1);
    // 📨 Reload posts SKIP_WAITING
    await page.getByRole('button', { name: 'Reload' }).click();
    expect(await page.evaluate(() => (window as unknown as { __skipWaiting?: unknown }).__skipWaiting)).toEqual({
      type: 'SKIP_WAITING',
    });
    await context.close();
  });

  for (const locale of LOCALES) {
    test(`localizes the update toast on ${locale.path}`, async ({ page, context, baseURL }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await readyHome(page, context, baseURL, locale.path);
      await stubWaitingWorker(page);
      await expect(page.locator('[data-ab-toast]').getByText(locale.update)).toBeVisible();
      await expect(page.getByRole('button', { name: locale.reload })).toBeVisible();
    });
  }
});
