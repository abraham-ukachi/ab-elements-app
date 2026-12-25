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
* @name: abElements Offline Fallback View
* @file: components/app/offline/index.tsx
* @type: TypeScript + JSX
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> <OfflineView locale="fr" />
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📴 0.2.42: the localized offline empty state. Server-rendered copy + badge; the two
//    actions are a client island (reload + `useAbOnline` recovery). Shortcuts reuse
//    `messages/*.json` labels and stay locale-prefixed.

// REACT types
import type { ReactElement } from 'react';
// import `notFound` (an unknown locale never reaches next-intl) 🚫
import { notFound } from 'next/navigation';
// import the locale guard from `ab-nextjs-i18n` 🛂
import { isAbLocale } from 'ab-nextjs-i18n/config';
// import the server-side translations helper from `ab-nextjs-i18n` 🌐
import { getAbTranslations } from 'ab-nextjs-i18n/server';
// import the server AbIcon (full icon map, no JS shipped) 🔣
import AbIcon from 'ab-nextjs-components/server/ab-icon';

// import abElements' i18n config 🌍
import abI18nConfig from '@/i18n/config';
// import the locale Home + shortcut helpers 📴
import { OFFLINE_SHORTCUTS, localizeOfflineHref, offlineHomePath } from '@/lib/offline';
// import the client actions (Try again · Back to Home · auto-recovery) 🔁
import OfflineActions from './actions';
// import the empty-state styles 🎨
import styles from './offline.module.css';


// 🧾 the props of `OfflineView`
export type OfflineViewProps = Readonly<{
  locale: string; // 🌍 en · fr · es · ru
}>;


/**
 * `OfflineView` - Server Component 📴
 *
 * @param { OfflineViewProps } props
 * @returns { Promise<ReactElement> }
 */
export default async function OfflineView({ locale }: OfflineViewProps): Promise<ReactElement> {
  // 🛂 unknown locale → 404
  if (!isAbLocale(abI18nConfig, locale)) notFound();
  // 🌐 the Offline strings
  const t = await getAbTranslations({ locale, namespace: 'Offline' });
  // 🏠 this locale's Home
  const homeHref = offlineHomePath(locale);

  // return the centred empty state
  return (
    <main className={styles.page} data-ab-offline="">
      <div className={styles.column}>
        {/* ☁️ 64×64 badge with the 32×32 cloud */}
        <div className={styles.badge} aria-hidden="true">
          <AbIcon name="cloud" size={32} />
        </div>
        {/* 🏷️ the one h1 */}
        <h1 className={styles.title}>{t('title')}</h1>
        {/* 📝 why this page is showing */}
        <p className={styles.lede}>{t('lede')}</p>
        {/* 🔁 Try again · 🏠 Back to Home */}
        <OfflineActions tryAgain={t('tryAgain')} backHome={t('backHome')} homeHref={homeHref} />
        {/* ➖ cached shortcuts */}
        <hr className={styles.divider} />
        <p className={styles.shortcutsLabel}>{t('shortcuts')}</p>
        <ul className={styles.pills}>
          {OFFLINE_SHORTCUTS.map(({ id, href }) => (
            <li key={id}>
              <a className={styles.pill} href={localizeOfflineHref(href, locale)}>
                {t(id)}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
