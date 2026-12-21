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
* @name: abElements Locale Web App Manifest
* @file: app/manifests/[locale]/manifest.webmanifest/route.ts
* @type: route
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> GET /manifests/fr/manifest.webmanifest  # → the French manifest 🇫🇷
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📱 0.2.40: static per-locale manifests. The `.webmanifest` suffix keeps `proxy.ts` from rewriting the path.

// import the locale guard from `ab-nextjs-i18n` 🛂
import { isAbLocale } from 'ab-nextjs-i18n/config';
// import abElements' i18n config (the four locales)
import abI18nConfig, { type AppLocale } from '@/i18n/config';
// import the shared manifest builder 📱
import { buildPwaManifest } from '@/lib/pwa-manifest';


// 🧊 prerender every locale manifest at build time
export const dynamic = 'force-static';
// 🚫 only our four locales match `[locale]`
export const dynamicParams = false;


// 🧾 the route params (Next.js 16: a Promise)
type ManifestRouteParams = Readonly<{ params: Promise<{ locale: string }> }>;


/**
 * `generateStaticParams` - `/manifests/en|fr|es|ru/manifest.webmanifest` 🌍
 *
 * @returns { { locale: string }[] }
 */
export function generateStaticParams(): { locale: string }[] {
  // 🌍 one param per configured locale
  return abI18nConfig.locales.map((locale) => ({ locale }));
}


/**
 * `GET` - the locale web app manifest 📱
 *
 * @param { Request } _request
 * @param { ManifestRouteParams } context
 * @returns { Promise<Response> }
 */
export async function GET(_request: Request, context: ManifestRouteParams): Promise<Response> {
  // 🌍 the locale from the path
  const { locale } = await context.params;
  // 🚫 not one of the four
  if (!isAbLocale(abI18nConfig, locale)) return new Response('Not found', { status: 404 });
  // 📦 the locale manifest as JSON
  return new Response(JSON.stringify(buildPwaManifest(locale as AppLocale)), {
    headers: {
      'content-type': 'application/manifest+json; charset=utf-8',
    },
  });
}
