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
* @name: abElements Per-locale PWA Manifest Tests
* @file: tests/unit/pwa-manifest.test.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm test tests/unit/pwa-manifest.test.ts
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🌍 0.2.40: one installed app (`id`), four start URLs, four locale manifests.

// import the test helpers from `vitest` 🧪
import { describe, expect, it } from 'vitest';

// import the i18n config (the four locales) 🌐
import abI18nConfig, { type AppLocale } from '@/i18n/config';
// import the shared builder, the href helper & the locale route 📱
import { PWA_MANIFEST_ID, buildPwaManifest, manifestHref } from '@/lib/pwa-manifest';
import { GET, dynamic, dynamicParams, generateStaticParams } from '@/app/manifests/[locale]/manifest.webmanifest/route';
// import every locale's messages so names & shortcuts stay localized 💬
import enMessages from '@/messages/en.json';
import frMessages from '@/messages/fr.json';
import esMessages from '@/messages/es.json';
import ruMessages from '@/messages/ru.json';


// 💬 messages keyed by locale
const MESSAGES = { en: enMessages, fr: frMessages, es: esMessages, ru: ruMessages } as const;

// 🔗 expected start_url & shortcut prefix per locale (`as-needed`: English has no prefix)
const START_URL: Record<AppLocale, string> = {
  en: '/?homescreen=1',
  fr: '/fr?homescreen=1',
  es: '/es?homescreen=1',
  ru: '/ru?homescreen=1',
};


describe('lib/pwa-manifest', () => {
  it('keeps one installed-app id and a locale start_url 🆔', () => {
    // check every locale 🔁
    for (const locale of abI18nConfig.locales) {
      // build that locale's manifest
      const data = buildPwaManifest(locale);
      // expect the shared id, the locale start URL & the locale copy ✅
      expect(data.id).toBe(PWA_MANIFEST_ID);
      expect(data.id).toBe('/?homescreen=1');
      expect(data.start_url).toBe(START_URL[locale]);
      expect(data.lang).toBe(locale);
      expect(data.scope).toBe('/');
      expect(data.display).toBe('standalone');
      expect(data.display_override).toEqual(['fullscreen', 'minimal-ui']);
      expect(data.name).toBe(MESSAGES[locale].Metadata.applicationName);
      expect(data.short_name).toBe(MESSAGES[locale].Metadata.applicationName);
      expect(data.description).toBe(MESSAGES[locale].Metadata.description);
      expect(data.theme_color).toBe('#FFF8F5');
      expect(data.background_color).toBe('#FFF8F5');
    }
  });

  it('localizes shortcut labels and prefixes non-English URLs 🌍', () => {
    // check every locale 🔁
    for (const locale of abI18nConfig.locales) {
      // build that locale's manifest
      const data = buildPwaManifest(locale);
      // English stays unprefixed; the others take `/${locale}`
      const prefix = locale === 'en' ? '' : `/${locale}`;
      const messages = MESSAGES[locale];

      // expect the four shortcuts ✅
      expect(data.shortcuts).toEqual([
        {
          name: messages.Shell.bottomBar.home,
          url: prefix || '/',
          icons: [{ src: '/assets/images/manifest/squircle/icon-96x96.png', sizes: '96x96', type: 'image/png' }],
        },
        {
          name: messages.Shell.nav.packages,
          url: `${prefix}/docs`,
          icons: [{ src: '/assets/images/manifest/squircle/icon-96x96.png', sizes: '96x96', type: 'image/png' }],
        },
        {
          name: messages.Shell.nav.icons,
          url: `${prefix}/icons`,
          icons: [{ src: '/assets/images/manifest/squircle/icon-96x96.png', sizes: '96x96', type: 'image/png' }],
        },
        {
          name: messages.Shell.nav.changelog,
          url: `${prefix}/changelog`,
          icons: [{ src: '/assets/images/manifest/squircle/icon-96x96.png', sizes: '96x96', type: 'image/png' }],
        },
      ]);
    }
  });

  it('points English pages at the root manifest and the others at the locale route 🔗', () => {
    // 🇬🇧 default locale keeps `/manifest.webmanifest`
    expect(manifestHref('en')).toBe('/manifest.webmanifest');
    // 🌍 the others use the dotted locale route (`proxy.ts` skips it)
    expect(manifestHref('fr')).toBe('/manifests/fr/manifest.webmanifest');
    expect(manifestHref('es')).toBe('/manifests/es/manifest.webmanifest');
    expect(manifestHref('ru')).toBe('/manifests/ru/manifest.webmanifest');
  });
});


describe('app/manifests/[locale]/manifest.webmanifest', () => {
  it('prerenders one static manifest per locale 🧊', async () => {
    // expect the static route flags ✅
    expect(dynamic).toBe('force-static');
    expect(dynamicParams).toBe(false);
    // expect one param per locale
    expect(await generateStaticParams()).toEqual([
      { locale: 'en' },
      { locale: 'fr' },
      { locale: 'es' },
      { locale: 'ru' },
    ]);
  });

  it('serves the French manifest as application/manifest+json 🇫🇷', async () => {
    // GET the French route
    const response = await GET(new Request('http://localhost/manifests/fr/manifest.webmanifest'), {
      params: Promise.resolve({ locale: 'fr' }),
    });
    // expect the manifest content type & the French start URL ✅
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/manifest+json; charset=utf-8');
    expect(await response.json()).toEqual(buildPwaManifest('fr'));
  });

  it('returns 404 for an unknown locale 🚫', async () => {
    // GET a locale we do not ship
    const response = await GET(new Request('http://localhost/manifests/de/manifest.webmanifest'), {
      params: Promise.resolve({ locale: 'de' }),
    });
    // expect a plain 404 ✅
    expect(response.status).toBe(404);
  });
});
