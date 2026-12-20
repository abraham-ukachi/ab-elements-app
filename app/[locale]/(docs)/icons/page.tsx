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
* @name: Icon browser page
* @file: app/[locale]/(docs)/icons/page.tsx
* @type: TypeScript + JSX
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> // /icons, /fr/icons, /es/icons, /ru/icons
*    -|>
*
* @since: 0.2.38
*/


// 🔣 /icons (0.2.38), inside the docs shell. The name list is read on the server.
//    The client paints the grid and keeps the selection in the query string.


// ⚛️
import { Suspense, type ReactElement } from 'react';
// 🧭
import type { Metadata } from 'next';
// 🚫
import { notFound } from 'next/navigation';
// 🌍
import { isAbLocale } from 'ab-nextjs-i18n/config';
import { getAbAlternates, getAbTranslations } from 'ab-nextjs-i18n/server';
// 🌍
import abI18nConfig from '@/i18n/config';
// 🔗
import { APP_URL } from '@/app/metadata';
// 🔣
import { readIconCatalog } from '@/lib/icons-catalog';
// 🔣
import IconBrowser from '@/components/app/icon-browser/browser';


// 🌍
type IconsPageProps = Readonly<{ params: Promise<{ locale: string }> }>;


/**
 * `generateMetadata` - the localized title 🏷️
 *
 * @param { IconsPageProps } props
 * @returns { Promise<Metadata> }
 */
export async function generateMetadata({ params }: IconsPageProps): Promise<Metadata> {
  // 🌍
  const { locale } = await params;
  // 🚫
  if (!isAbLocale(abI18nConfig, locale)) return {};
  // 🌍
  const t = await getAbTranslations({ locale, namespace: 'Icons' });
  // 🏷️
  return {
    title: t('meta.title'), // 🏷️
    description: t('meta.description'), // 📝
    alternates: getAbAlternates(abI18nConfig, '/icons', { locale, baseUrl: APP_URL }), // 🌍
  };
}


/**
 * `IconsPage` - the browser 🔣
 *
 * @param { IconsPageProps } props
 * @returns { Promise<ReactElement> }
 */
export default async function IconsPage({ params }: IconsPageProps): Promise<ReactElement> {
  // 🌍
  const { locale } = await params;
  // 🚫
  if (!isAbLocale(abI18nConfig, locale)) notFound();
  // 🌍
  const t = await getAbTranslations({ locale, namespace: 'Icons' });
  // 🔣 275 names, no svg
  const catalog = readIconCatalog();
  // 🔢
  const filled = catalog.filter((icon) => icon.filled).length;
  // 🌍
  const labels = {
    title: t('title'), // 🏷️
    lead: t('lead', { outlined: catalog.length, filled }), // 📝
    leadMobile: t('leadMobile'), // 📱
    crumbPackages: t('crumbPackages'), // 🍞
    crumbIcons: t('crumbIcons'), // 🍞
    crumbAll: t('crumbAll'), // 🍞
    breadcrumb: t('breadcrumb'), // 🍞
    filter: t('filter'), // 🔎
    filterPlaceholder: t('filterPlaceholder'), // 🔎
    hint: t('hint'), // ⌨
    clear: t('clear'), // ✕
    variant: t('variant'), // 🎚️
    outlined: t('outlined'), // 🖊️
    filled: t('filled'), // ⬛
    weight: t('weight'), // 📏
    weightHint: t('weightHint'), // 📏
    weights: {
      100: t('weights.100'), 200: t('weights.200'), 300: t('weights.300'), 400: t('weights.400'),
      500: t('weights.500'), 600: t('weights.600'), 700: t('weights.700'),
    }, // 📏
    grid: t('grid'), // 🔣
    sort: t('sort'), // 🔤
    results: t.raw('results') as string, // 🔢 the template; the browser fills {count}
    matches: t.raw('matches') as string, // 🔢 {count} and {query}
    emptyTitle: t.raw('emptyTitle') as string, // 🫥 {query} is filled when the filter misses
    emptyHint: t('emptyHint'), // 🫥
    request: t('request'), // 🐙
    selected: t('selected'), // ℹ️
    close: t('close'), // ✕
    copyJsx: t('copyJsx'), // 💻
    copyImport: t('copyImport'), // 📦
    copySvg: t('copySvg'), // 💻
    copied: t('copied'), // ✅
    select: t.raw('select') as string, // 🎯 {name}
    none: t('none'), // 🫥
    countLabel: t.raw('countLabel') as string, // 🔢 {count}
    metaVariant: t('metaVariant'), // 🎚️
    metaWeight: t('metaWeight'), // 📏
    metaFilled: t('metaFilled'), // ⬛
    available: t('available'), // ✅
    outlinedOnly: t('outlinedOnly'), // 🖊️
    fixedFilled: t('fixedFilled'), // ⬛
    sizes: t('sizes'), // 📐
  };
  // 🔣 useSearchParams needs a suspense boundary
  return (
    <Suspense>
      <IconBrowser catalog={catalog} labels={labels} />
    </Suspense>
  );
}
