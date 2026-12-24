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
* @name: abElements Offline - Page
* @file: app/[locale]/offline/page.tsx
* @type: TypeScript + JSX
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> /offline · /fr/offline · /es/offline · /ru/offline
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📴 0.2.42: static localized offline fallback. Serwist precaches these four URLs and
//    serves the matching one when a navigation fails offline. Outside the docs shell
//    so the fallback stays a small, cacheable HTML page.

// NEXT types
import type { Metadata } from 'next';
// REACT types
import type { ReactElement } from 'react';
// import `notFound` to throw a 404 for unknown locales 🚫
import { notFound } from 'next/navigation';

// import the locale guard from `ab-nextjs-i18n` 🛂
import { isAbLocale } from 'ab-nextjs-i18n/config';
// import the static params & server-side translations helpers from `ab-nextjs-i18n` 🌍
import { generateAbStaticParams, getAbTranslations } from 'ab-nextjs-i18n/server';

// import abElements' i18n config 🌍
import abI18nConfig from '@/i18n/config';
// import the offline empty state 📴
import OfflineView from '@/components/app/offline';


// 🌍 prerender `/offline`, `/fr/offline`, `/es/offline`, `/ru/offline`
export const generateStaticParams = () => generateAbStaticParams(abI18nConfig);

// 📌 only our four locales (same as the root layout)
export const dynamicParams = false;


// create the props type (Next.js 16 hands `params` as a Promise)
type OfflinePageProps = Readonly<{ params: Promise<{ locale: string }> }>;


/**
 * `generateMetadata` - Offline Page Metadata 🔎
 *
 * Localized title, never indexed.
 *
 * @param { OfflinePageProps } props
 * @returns { Promise<Metadata> }
 */
export async function generateMetadata({ params }: OfflinePageProps): Promise<Metadata> {
  // 🌍 the locale
  const { locale } = await params;
  // 🚫 unknown locale
  if (!isAbLocale(abI18nConfig, locale)) notFound();
  // 🌐 Offline title
  const t = await getAbTranslations({ locale, namespace: 'Offline' });
  // 🙈 never index the fallback
  return {
    title: t('title'),
    robots: { index: false, follow: true },
  };
}


/**
 * `OfflinePage` - Page 📴
 *
 * @param { OfflinePageProps } props
 * @returns { Promise<ReactElement> }
 */
export default async function OfflinePage({ params }: OfflinePageProps): Promise<ReactElement> {
  // 🌍 the locale
  const { locale } = await params;
  // 🚫 unknown locale
  if (!isAbLocale(abI18nConfig, locale)) notFound();
  // 📴 the empty state
  return <OfflineView locale={locale} />;
}
