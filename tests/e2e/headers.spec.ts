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
* @name: abElements Security Headers E2E Tests
* @file: tests/e2e/headers.spec.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm build && pnpm test:e2e
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// import the test helpers & the response type from `@playwright/test` 🎭
import { expect, test } from '@playwright/test';
import type { APIResponse } from '@playwright/test';


// the baseline security headers every response must carry (Playwright lower-cases header names) 🔒
const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'strict-transport-security': 'max-age=63072000; includeSubDomains',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
  'cross-origin-opener-policy': 'same-origin',
  'x-frame-options': 'DENY',
};

// the directives the report-only CSP must contain 🛡️
const CSP_DIRECTIVES: readonly string[] = [
  `default-src 'self'`,
  `object-src 'none'`,
  `base-uri 'self'`,
  `form-action 'self'`,
  `frame-ancestors 'none'`,
];

// the routes to check, with their expected status & content type 🗺️
const ROUTES: readonly { path: string; status: number; contentType: RegExp }[] = [
  { path: '/', status: 200, contentType: /text\/html/ },
  { path: '/fr', status: 200, contentType: /text\/html/ },
  { path: '/es', status: 200, contentType: /text\/html/ },
  { path: '/ru', status: 200, contentType: /text\/html/ },
  { path: '/robots.txt', status: 200, contentType: /text\/plain/ },
  { path: '/sitemap.xml', status: 200, contentType: /application\/xml/ },
  { path: '/manifest.webmanifest', status: 200, contentType: /application\/manifest\+json/ },
  { path: '/manifests/fr/manifest.webmanifest', status: 200, contentType: /application\/manifest\+json/ },
  { path: '/manifests/es/manifest.webmanifest', status: 200, contentType: /application\/manifest\+json/ },
  { path: '/manifests/ru/manifest.webmanifest', status: 200, contentType: /application\/manifest\+json/ },
  { path: '/apple-touch-icon.png', status: 200, contentType: /image\/png/ },
];


// checks the baseline security headers, the report-only CSP & the missing X-Powered-By of `response`
const expectSecurityHeaders = (response: APIResponse): void => {
  // get the (lower-cased) response headers
  const headers = response.headers();

  // expect every baseline header with its exact value ✅
  expect(headers).toMatchObject(SECURITY_HEADERS);
  // expect no framework fingerprint 🤫
  expect(headers).not.toHaveProperty('x-powered-by');
  // report-only for now: violations are collected, nothing is blocked
  expect(headers).not.toHaveProperty('content-security-policy');
  // get the report-only policy
  const csp = headers['content-security-policy-report-only'];
  // expect it to exist with its key directives ✅
  expect(csp).toBeDefined();
  for (const directive of CSP_DIRECTIVES) expect(csp).toContain(directive);
  // production never needs `eval`
  expect(csp).not.toContain('unsafe-eval');
};


test.describe('security headers', () => {
  // one test per route 🔁
  for (const { path, status, contentType } of ROUTES) {
    test(`${path} sends the security headers`, async ({ request }) => {
      // request the route without following redirects
      const response = await request.get(path, { maxRedirects: 0 });

      // expect the right status, content type & headers ✅
      expect(response.status()).toBe(status);
      expect(response.headers()['content-type']).toMatch(contentType);
      expectSecurityHeaders(response);
    });
  }

  test('/en still redirects to / and sends the security headers', async ({ request }) => {
    // request `/en` without following the redirect
    const response = await request.get('/en', { maxRedirects: 0 });

    // expect the proxy's redirect to `/` (the default locale has no prefix) ↪️
    expect(response.status()).toBe(307);
    expect(response.headers()['location']).toBe('/');
    // expect the headers on the redirect too ✅
    expectSecurityHeaders(response);
  });

  test('the locale pages keep the proxy hreflang Link header & never set NEXT_LOCALE', async ({ request, baseURL }) => {
    // check every locale page 🌐
    for (const path of ['/', '/fr', '/es', '/ru']) {
      // request the page
      const response = await request.get(path, { maxRedirects: 0 });
      // get its `Link` header
      const link = response.headers()['link'] ?? '';

      // expect one hreflang alternate per locale + x-default ✅
      for (const [hreflang, href] of [['en', '/'], ['fr', '/fr'], ['es', '/es'], ['ru', '/ru'], ['x-default', '/']]) {
        expect(link).toContain(`<${new URL(href, baseURL)}>; rel="alternate"; hreflang="${hreflang}"`);
      }
      // expect no locale cookie on a plain visit 🍪
      expect(response.headers()['set-cookie'] ?? '').not.toContain('NEXT_LOCALE=');
    }
  });

  test('each locale page links its own web app manifest 📱', async ({ page, context, baseURL }) => {
    // 🍪 returning visitor: `/` is Home, not the Welcome redirect
    await context.addCookies([{ name: 'AB_APP_HELLO', value: 'true', url: baseURL! }]);
    // 🇬🇧 English keeps the root manifest; the others use the dotted locale route
    const expected: Record<string, string> = {
      '/': '/manifest.webmanifest',
      '/fr': '/manifests/fr/manifest.webmanifest',
      '/es': '/manifests/es/manifest.webmanifest',
      '/ru': '/manifests/ru/manifest.webmanifest',
    };

    // check every locale home 🔁
    for (const [path, href] of Object.entries(expected)) {
      // open the page
      await page.goto(path);
      // expect exactly one manifest link with the locale href ✅
      await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', href);
    }
  });

  test('the four locale manifests share one id and ship the 0.2.40 install fields 📱', async ({ request }) => {
    // 🌍 path → locale
    const manifests: Record<string, { locale: string; start_url: string; home: string }> = {
      '/manifest.webmanifest': { locale: 'en', start_url: '/?homescreen=1', home: '/' },
      '/manifests/fr/manifest.webmanifest': { locale: 'fr', start_url: '/fr?homescreen=1', home: '/fr' },
      '/manifests/es/manifest.webmanifest': { locale: 'es', start_url: '/es?homescreen=1', home: '/es' },
      '/manifests/ru/manifest.webmanifest': { locale: 'ru', start_url: '/ru?homescreen=1', home: '/ru' },
    };

    // check every locale manifest 🔁
    for (const [path, expected] of Object.entries(manifests)) {
      // GET the manifest
      const response = await request.get(path);
      const body = await response.json();

      // expect the shared id, locale start URL, light colours, icons, shortcuts & screenshots ✅
      expect(response.headers()['content-type']).toMatch(/application\/manifest\+json/);
      expect(body.id).toBe('/?homescreen=1');
      expect(body.lang).toBe(expected.locale);
      expect(body.start_url).toBe(expected.start_url);
      expect(body.theme_color).toBe('#FFF8F5');
      expect(body.background_color).toBe('#FFF8F5');
      expect(body.icons).toEqual(expect.arrayContaining([
        expect.objectContaining({ sizes: '192x192', purpose: 'any' }),
        expect.objectContaining({ sizes: '512x512', purpose: 'any' }),
        expect.objectContaining({ sizes: '192x192', purpose: 'maskable' }),
        expect.objectContaining({ sizes: '512x512', purpose: 'maskable' }),
      ]));
      expect(body.shortcuts?.map((shortcut: { url: string }) => shortcut.url)).toEqual([
        expected.home,
        `${expected.home === '/' ? '' : expected.home}/docs`,
        `${expected.home === '/' ? '' : expected.home}/icons`,
        `${expected.home === '/' ? '' : expected.home}/changelog`,
      ]);
      expect(body.screenshots).toEqual(expect.arrayContaining([
        expect.objectContaining({ form_factor: 'narrow', type: 'image/png' }),
        expect.objectContaining({ form_factor: 'wide', type: 'image/png' }),
      ]));
      expect(body.screenshots[0].label).toBeTruthy();
      expect(body.screenshots[1].label).toBeTruthy();
    }
  });

  test('/serwist/sw.js is JavaScript, allows /, and is never cached 🛠️', async ({ request }) => {
    // GET the compiled worker
    const response = await request.get('/serwist/sw.js', { maxRedirects: 0 });

    // expect 200, a JavaScript type, root scope & no-cache ✅
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toMatch(/javascript/);
    expect(response.headers()['service-worker-allowed']).toBe('/');
    expect(response.headers()['cache-control']).toContain('no-cache');
    // expect the baseline security headers on the worker too 🔒
    expectSecurityHeaders(response);
  });

  test('the service worker registers on / with no console or page errors 🛠️', async ({ page, context, baseURL }) => {
    // 🍪 returning visitor: `/` is Home, not the Welcome redirect
    await context.addCookies([{ name: 'AB_APP_HELLO', value: 'true', url: baseURL! }]);
    // 🧾 collect console & page errors while the worker registers
    const errors: string[] = [];
    page.on('pageerror', (error) => { errors.push(error.message); });
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });

    // open Home
    await page.goto('/');
    // wait until a worker controls the page (or is at least registered & ready)
    const registration = await page.evaluate(async () => {
      const ready = await navigator.serviceWorker.ready;
      return {
        scope: ready.scope,
        scriptURL: ready.active?.scriptURL ?? ready.installing?.scriptURL ?? ready.waiting?.scriptURL ?? '',
      };
    });

    // expect `/serwist/sw.js` at the site root, with a clean console ✅
    expect(registration.scriptURL).toContain('/serwist/sw.js');
    expect(registration.scope).toBe(`${baseURL}/`);
    expect(errors).toEqual([]);
  });
});
