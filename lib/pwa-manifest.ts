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
* @name: abElements PWA Manifest Builder
* @file: lib/pwa-manifest.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> buildPwaManifest('fr') // → the French web app manifest 🇫🇷
*    -|> manifestHref('fr')    // → `/manifests/fr/manifest.webmanifest`
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📱 0.2.40: one installed app (`id`), four locale manifests. English stays at `/manifest.webmanifest`;
//    `fr` / `es` / `ru` are served from `/manifests/<locale>/manifest.webmanifest` (a dotted path, so `proxy.ts` skips it).

// NEXT types
import type { MetadataRoute } from 'next';

// import the locale guard & the pathname localizer from `ab-nextjs-i18n` 🌍
import { isAbLocale, localizeAbPathname } from 'ab-nextjs-i18n/config';
// import abElements' i18n config (locales, default locale, `as-needed` prefix)
import abI18nConfig, { type AppLocale } from '@/i18n/config';
// import the public asset directories
import { IMAGES_DIR, MANIFEST_DIR } from '@/app/metadata';
// import the light / dark browser colours (install splash uses the light background) 🎨
import { THEME_COLORS } from '@/app/viewport';
// import every locale's messages so name, description & shortcuts stay localized 💬
import enMessages from '@/messages/en.json';
import frMessages from '@/messages/fr.json';
import esMessages from '@/messages/es.json';
import ruMessages from '@/messages/ru.json';


// 🆔 the single installed-app id, shared by every locale manifest
export const PWA_MANIFEST_ID = '/?homescreen=1';

// 🎨 install chrome: the light background (`#FFF8F5` from `ab-nextjs-theme`)
const INSTALL_COLOR: string = THEME_COLORS.light === '#FFF8F5' ? THEME_COLORS.light : '#FFF8F5';

// 🖼️ any + maskable icons Chrome needs to treat the app as installable
const ICONS: NonNullable<MetadataRoute.Manifest['icons']> = [
  { src: `${MANIFEST_DIR}/any/icon-192x192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
  { src: `${MANIFEST_DIR}/any/icon-512x512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
  { src: `${MANIFEST_DIR}/maskable/icon-192x192.png`, sizes: '192x192', type: 'image/png', purpose: 'maskable' },
  { src: `${MANIFEST_DIR}/maskable/icon-512x512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
];

// ⭐ shortcut icon (the existing 96×96 squircle)
const SHORTCUT_ICON = {
  src: `${MANIFEST_DIR}/squircle/icon-96x96.png`,
  sizes: '96x96',
  type: 'image/png',
} as const;

// 📸 Home screenshots of the current UI (pixel sizes must match the PNG files)
const SCREENSHOTS = {
  narrow: {
    src: `${IMAGES_DIR}/screenshots/mobile_screenshot_light.png`,
    sizes: '430x932',
    type: 'image/png',
    form_factor: 'narrow' as const,
  },
  wide: {
    src: `${IMAGES_DIR}/screenshots/laptop_screenshot_light.png`,
    sizes: '1280x720',
    type: 'image/png',
    form_factor: 'wide' as const,
  },
};

// 💬 messages keyed by locale
const MESSAGES = {
  en: enMessages,
  fr: frMessages,
  es: esMessages,
  ru: ruMessages,
} as const;

// 📸 screenshot labels, one pair per locale
const SCREENSHOT_LABELS: Record<AppLocale, { narrow: string; wide: string }> = {
  en: { narrow: 'Home on a phone', wide: 'Home on a laptop' },
  fr: { narrow: 'Accueil sur un téléphone', wide: 'Accueil sur un ordinateur' },
  es: { narrow: 'Inicio en un teléfono', wide: 'Inicio en un portátil' },
  ru: { narrow: 'Главная на телефоне', wide: 'Главная на ноутбуке' },
};


/**
 * `manifestHref` - the `<link rel="manifest">` URL of `locale` 🔗
 *
 * English keeps the root `/manifest.webmanifest`. The other locales use the dotted
 * `/manifests/<locale>/manifest.webmanifest` route, which `proxy.ts` skips.
 *
 * @param { string } locale - `en` | `fr` | `es` | `ru` (anything else falls back to English)
 * @returns { string }
 */
export function manifestHref(locale: string): string {
  // 🇬🇧 the default locale keeps the Next.js metadata file
  if (locale === abI18nConfig.defaultLocale || !isAbLocale(abI18nConfig, locale)) return '/manifest.webmanifest';
  // 🌍 a dotted path, so the locale proxy never rewrites it
  return `/manifests/${locale}/manifest.webmanifest`;
}


/**
 * `buildPwaManifest` - the web app manifest of `locale` 📱
 *
 * @param { AppLocale } locale - one of our four locales
 * @returns { MetadataRoute.Manifest }
 */
export function buildPwaManifest(locale: AppLocale): MetadataRoute.Manifest {
  // 💬 that locale's messages
  const messages = MESSAGES[locale];
  // 🏠 locale-prefixed home (`/` or `/fr`…)
  const home = localizeAbPathname('/', locale, abI18nConfig);
  // 🚀 start URL keeps the homescreen query the splash gate already understands
  const startUrl = home === '/' ? '/?homescreen=1' : `${home}?homescreen=1`;
  // 📸 labels of this locale
  const labels = SCREENSHOT_LABELS[locale];

  // return the locale manifest 📱
  return {
    /* App Name, Short Name & Description */
    name: messages.Metadata.applicationName,
    short_name: messages.Metadata.applicationName,
    description: messages.Metadata.description,
    /* Language */
    lang: locale,
    /* ID, Start URL & Scope - one installed app, locale start URL */
    id: PWA_MANIFEST_ID,
    start_url: startUrl,
    scope: '/',
    /* Display - standalone, with fallbacks */
    display: 'standalone',
    display_override: ['fullscreen', 'minimal-ui'],
    /* Theme & Background Colors (light install splash ☀️) */
    theme_color: INSTALL_COLOR,
    background_color: INSTALL_COLOR,
    /* App Icons - any + maskable, 192 & 512 */
    icons: ICONS,
    /* Shortcuts - Home, Packages, Icons, Changelog */
    shortcuts: [
      { name: messages.Shell.bottomBar.home, url: home, icons: [SHORTCUT_ICON] },
      { name: messages.Shell.nav.packages, url: localizeAbPathname('/docs', locale, abI18nConfig), icons: [SHORTCUT_ICON] },
      { name: messages.Shell.nav.icons, url: localizeAbPathname('/icons', locale, abI18nConfig), icons: [SHORTCUT_ICON] },
      { name: messages.Shell.nav.changelog, url: localizeAbPathname('/changelog', locale, abI18nConfig), icons: [SHORTCUT_ICON] },
    ],
    /* Screenshots - mobile (narrow) & laptop (wide) 📸 */
    screenshots: [
      { ...SCREENSHOTS.narrow, label: labels.narrow },
      { ...SCREENSHOTS.wide, label: labels.wide },
    ],
  };
}
