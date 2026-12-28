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
* @name: abElements Serwist Service Worker Tests
* @file: tests/unit/serwist.test.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm test tests/unit/serwist.test.ts
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🛠️ 0.2.41: Serwist compiles `app/sw.ts` and serves it at `/serwist/sw.js`. These tests pin the
//    route, the worker options, the locale-home precache, the `/api/search/*` override, registration
//    and the `check:no-eval` scan of the built worker.

// import the file reader 📁
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
// import the test helpers from `vitest` 🧪
import { describe, expect, it } from 'vitest';

// import abElements' Next.js config (wrapped by Serwist, MDX & i18n) ⚙️
import nextConfig from '@/next.config';
// import the shared Serwist constants (SW URL, locale homes, revision) 🛠️
import {
  SERWIST_HOME_PATHS,
  SERWIST_SW_URL,
  additionalPrecacheEntries,
  serwistPrecacheRevision,
} from '@/lib/serwist';
// import the offline + search precache paths 📴
import { SERWIST_OFFLINE_PATHS, SERWIST_SEARCH_PATHS } from '@/lib/offline';
// import the app version so the precache revision stays tied to the release 🔖
import packageJson from '@/package.json';


// 📂 read a repo file as text
const read = (file: string): string => readFileSync(join(process.cwd(), file), 'utf8');


describe('lib/serwist 🛠️', () => {
  it('serves the worker at /serwist/sw.js', () => {
    // 🔗 SerwistProvider registers this URL
    expect(SERWIST_SW_URL).toBe('/serwist/sw.js');
  });

  it('precaches the four locale homes with the package revision', () => {
    // 🌍 English stays at `/`; the others keep their prefix
    expect([...SERWIST_HOME_PATHS]).toEqual(['/', '/fr', '/es', '/ru']);
    // 🔖 a new package version invalidates the precached HTML
    expect(serwistPrecacheRevision()).toBe(packageJson.version);
    expect(additionalPrecacheEntries()).toEqual(
      [...SERWIST_HOME_PATHS, ...SERWIST_OFFLINE_PATHS].map((url) => ({
        url,
        revision: packageJson.version,
      })),
    );
  });

  it('precaches the four offline pages and lists the search snapshots Ctrl+K warms', () => {
    // 📴 locale fallbacks
    expect([...SERWIST_OFFLINE_PATHS]).toEqual(['/offline', '/fr/offline', '/es/offline', '/ru/offline']);
    // 🔎 Ctrl+K indexes (warmed at runtime, not installed into the precache)
    expect([...SERWIST_SEARCH_PATHS]).toEqual([
      '/api/search/en',
      '/api/search/fr',
      '/api/search/es',
      '/api/search/ru',
      '/api/search/icons',
    ]);
  });
});


describe('Serwist route & worker ⚙️', () => {
  it('exports the Serwist route handler from app/serwist/[path]/route.ts', () => {
    // 📁 the Turbopack route (not `@serwist/next`)
    const route = read('app/serwist/[path]/route.ts');
    expect(route).toContain("from '@serwist/turbopack'");
    expect(route).toContain('createSerwistRoute');
    expect(route).toContain("swSrc: 'app/sw.ts'");
    expect(route).toContain('useNativeEsbuild: true');
    expect(route).toContain('additionalPrecacheEntries');
    expect(route).toMatch(/export const \{[^}]*dynamic[^}]*dynamicParams[^}]*revalidate[^}]*generateStaticParams[^}]*GET/);
  });

  it('overrides /api/search/* with StaleWhileRevalidate before defaultCache', () => {
    // 👷 the worker source
    const sw = read('app/sw.ts');
    // 🔎 search must win over defaultCache's NetworkFirst `/api/*`
    const searchAt = sw.indexOf('const searchCaching');
    const defaultAt = sw.indexOf('...defaultCache');
    expect(searchAt).toBeGreaterThan(-1);
    expect(defaultAt).toBeGreaterThan(-1);
    expect(searchAt).toBeLessThan(defaultAt);
    expect(sw).toContain("url.pathname.startsWith('/api/search/')");
    expect(sw).toContain('StaleWhileRevalidate');
    expect(sw).toContain("from 'serwist'");
    expect(sw).toContain("from '@serwist/turbopack/worker'");
  });

  it('falls back to the matching locale offline page for document navigations', () => {
    // 👷 the worker source
    const sw = read('app/sw.ts');
    expect(sw).toContain('fallbacks');
    expect(sw).toContain("url: '/fr/offline'");
    expect(sw).toContain("url: '/es/offline'");
    expect(sw).toContain("url: '/ru/offline'");
    expect(sw).toContain("url: '/offline'");
    expect(sw).toContain('localeFromPathname');
    expect(sw).toContain('isDocumentNavigation');
  });

  it('waits for SKIP_WAITING, claims clients and enables navigation preload', () => {
    // 👷 skipWaiting stays false so 0.2.43 can post `{ type: 'SKIP_WAITING' }`
    const sw = read('app/sw.ts');
    expect(sw).toMatch(/skipWaiting:\s*false/);
    expect(sw).toMatch(/clientsClaim:\s*true/);
    expect(sw).toMatch(/navigationPreload:\s*true/);
    expect(sw).toContain('SKIP_WAITING');
  });
});


describe('Serwist registration & config 📱', () => {
  it('registers SerwistProvider from the locale layout', () => {
    // 🌍 the root layout is `app/[locale]/layout.tsx`
    const layout = read('app/[locale]/layout.tsx');
    expect(layout).toContain('SerwistProvider');
    expect(layout).toContain('/serwist/sw.js');
    // 🍞 0.2.43: the update prompt lives in the same layout
    expect(layout).toContain('PwaShell');
  });

  it('wraps next.config with withSerwist and keeps MDX + i18n', () => {
    // ⚙️ the config source
    const config = read('next.config.ts');
    expect(config).toContain("from '@serwist/turbopack'");
    expect(config).toContain('withSerwist');
    expect(config).toContain('createMDX');
    expect(config).toContain('withAbI18n');
    // 🚫 webpack-only Serwist stays out
    expect(config).not.toContain('@serwist/next');
    expect(existsSync(join(process.cwd(), 'node_modules/@serwist/next'))).toBe(false);
  });

  it('revalidates /serwist/* on every request', async () => {
    // 📨 headers() survives the plugin wrappers
    expect(nextConfig.headers).toBeTypeOf('function');
    const rules = await nextConfig.headers!();
    // 🔒 catch-all first, then the later Serwist rule (last matching key wins)
    expect(rules.map((rule) => rule.source)).toEqual(['/:path*', '/api/auth/:path*', '/serwist/:path*']);
    const serwist = rules.find((rule) => rule.source === '/serwist/:path*');
    expect(serwist?.headers).toEqual(
      expect.arrayContaining([{ key: 'Cache-Control', value: 'no-cache' }]),
    );
  });
});


describe('check:no-eval Serwist scan 🛡️', () => {
  it('scans the built Serwist worker under .next as well as the client bundle', () => {
    // 📁 the script `pnpm check:no-eval` runs
    const script = read('scripts/check-no-eval.mjs');
    expect(script).toContain('.next/static');
    // 🛠️ 0.2.41: also the compiled worker
    expect(script).toMatch(/serwist|sw\.js/);
    expect(packageJson.scripts['check:no-eval']).toBe('node scripts/check-no-eval.mjs');
  });
});


describe('Serwist packages 📦', () => {
  it('pins @serwist/turbopack and serwist at 9.6.0 without a release-age exemption', () => {
    // 📌 exact versions, past pnpm's 24h minimumReleaseAge
    expect(packageJson.dependencies['@serwist/turbopack']).toBe('9.6.0');
    expect(packageJson.dependencies.serwist).toBe('9.6.0');
    expect(packageJson.devDependencies.esbuild).toBe('0.28.2');
    expect(packageJson.dependencies).not.toHaveProperty('@serwist/next');
    expect(packageJson.devDependencies).not.toHaveProperty('@serwist/next');
    // ⏳ no D33 pin for these packages
    expect(read('pnpm-workspace.yaml')).not.toMatch(/serwist@|esbuild@/);
  });
});
