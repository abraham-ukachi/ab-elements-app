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
* @name: abElements PWA E2E wiring tests
* @file: tests/unit/pwa-e2e.test.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm test tests/unit/pwa-e2e.test.ts
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🧪 0.2.44: the installability + real-offline suites call Chromium CDP and
//    `context.setOffline(true)`, and the search client refills `ab-search` once
//    Serwist controls the page.

// import the file reader 📁
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
// import the test helpers 🧪
import { describe, expect, it } from 'vitest';
// import the worker-cache fill 📦
import { cacheSearchSnapshots } from '@/lib/search-client';


// 📂 read a repo file as text
const read = (file: string): string => readFileSync(join(process.cwd(), file), 'utf8');


describe('PWA e2e wiring 📱', () => {
  it('asks Chromium CDP for installability errors and the processed manifest', () => {
    // 📄 the 0.2.44 suite
    const spec = read('tests/e2e/pwa-installability.spec.ts');
    expect(spec).toContain('context.newCDPSession(page)');
    expect(spec).toContain('Page.getInstallabilityErrors');
    expect(spec).toContain('Page.getAppManifest');
    expect(spec).toContain('installabilityErrors');
    expect(spec).toContain("path: '/'");
    expect(spec).toContain("path: '/fr'");
    expect(spec).toContain("path: '/es'");
    expect(spec).toContain("path: '/ru'");
  });

  it('uses real context.setOffline(true) for cached reloads, fallbacks and search', () => {
    // 📄 the 0.2.44 offline suite
    const spec = read('tests/e2e/pwa-offline.spec.ts');
    expect(spec).toContain('context.setOffline(true)');
    expect(spec).toContain('ab-search');
    expect(spec).toContain('/fr/docs/pwa-offline-probe-044');
    expect(spec).toContain('/es/docs/pwa-offline-probe-044');
    expect(spec).toContain('/ru/docs/pwa-offline-probe-044');
    expect(spec).toContain('search-offline');
    // 📴 the 0.2.42 suite stays the localized-page + same-page Ctrl+K coverage
    const previous = read('tests/e2e/offline.spec.ts');
    expect(previous).toContain('offline navigation fallback');
    expect(previous).toContain('offline Ctrl+K');
  });

  it('refills ab-search after Serwist controls the page', () => {
    // 🔎 the client waits for the controller, then fetches again
    const client = read('lib/search-client.ts');
    expect(client).toContain('cacheSearchSnapshots');
    expect(client).toContain('controllerchange');
    expect(client).toContain('/api/search/icons');
    // 🏠 the shell calls that fill
    const shell = read('components/app/docs-shell/index.tsx');
    expect(shell).toContain('cacheSearchSnapshots');
    expect(shell).toContain('controllerchange');
  });

  it('cacheSearchSnapshots is a no-op without a service worker 🚫', async () => {
    // 🧪 Node has no navigator.serviceWorker
    await expect(cacheSearchSnapshots('en')).resolves.toBeUndefined();
  });
});
