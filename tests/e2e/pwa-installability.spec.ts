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
* @name: abElements PWA Installability - e2e
* @file: tests/e2e/pwa-installability.spec.ts
* @type: TypeScript (Playwright)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm build && pnpm test:e2e tests/e2e/pwa-installability.spec.ts
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📱 0.2.44: Chromium CDP installability. After Serwist controls the page,
//    `Page.getInstallabilityErrors` must be `[]` and `Page.getAppManifest` must
//    parse with the locale `start_url` and the 192 / 512 icons.
//    Complements unit `pwa-manifest` checks and `pwa-update.spec.ts` (toast / A2HS).

// import the test helpers 🎭
import { expect, test } from '@playwright/test';
// import the shared PWA waits 🧰
import { readyHome, waitForWorker } from './pwa-helpers';


// 🌍 locale homes + the manifest Chrome should load
const LOCALES = [
  { path: '/', manifest: '/manifest.webmanifest', start: '/?homescreen=1' },
  { path: '/fr', manifest: '/manifests/fr/manifest.webmanifest', start: '/fr?homescreen=1' },
  { path: '/es', manifest: '/manifests/es/manifest.webmanifest', start: '/es?homescreen=1' },
  { path: '/ru', manifest: '/manifests/ru/manifest.webmanifest', start: '/ru?homescreen=1' },
] as const;

// 🖼️ Chrome installability wants 192 and 512
const ICON_SIZES = ['192x192', '512x512'] as const;


test.describe('PWA installability 📱', () => {
  for (const locale of LOCALES) {
    test(`${locale.path} has zero installability errors and a valid manifest`, async ({ page, context, baseURL }) => {
      // ⏱️ SW registration + CDP
      test.setTimeout(60_000);
      // 💻 desktop Chrome
      await page.setViewportSize({ width: 1280, height: 800 });
      // 🏠
      await readyHome(page, context, baseURL, locale.path);
      // 🛠️ wait until Serwist controls the page
      await waitForWorker(page);

      // 🔌 Chromium CDP on this page
      const cdp = await context.newCDPSession(page);
      // 📋 processed manifest (waits until it is loaded)
      const appManifest = await cdp.send('Page.getAppManifest');
      // 🚦 Chromium's own installability check
      const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
      // 🧹
      await cdp.detach();

      // ✅ zero installability errors
      expect(installabilityErrors).toEqual([]);
      // ✅ no parse errors
      expect(appManifest.errors ?? []).toEqual([]);
      // 🔗 the locale manifest URL
      expect(appManifest.url).toContain(locale.manifest);
      // 🚀 start_url (CDP resolves it against the origin)
      expect(appManifest.manifest?.startUrl ?? '').toContain(locale.start);
      // 🏷️ a name Chrome can install
      expect(appManifest.manifest?.name).toBe('abElements');
      // 🖼️ 192 and 512 icons
      const sizes = (appManifest.manifest?.icons ?? []).map((icon) => icon.sizes);
      for (const size of ICON_SIZES) expect(sizes).toContain(size);
    });
  }
});
