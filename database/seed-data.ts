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
* @name: Database Seed Data
* @file: database/seed-data.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> buildSeedPlan()
*    -|> SEED_LOCALES
*
* @since: 0.2.45
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🌱 Pure seed rows. Unit tests import this file and never open TiDB.


// 🌐 four short locale codes (ab-nextjs-i18n + URL prefix)
export const SEED_LOCALES = [
  { code: 'en', englishName: 'English', nativeName: 'English', isRtl: false, isEnabled: true, sortOrder: 1 },
  { code: 'fr', englishName: 'French', nativeName: 'Français', isRtl: false, isEnabled: true, sortOrder: 2 },
  { code: 'es', englishName: 'Spanish', nativeName: 'Español', isRtl: false, isEnabled: true, sortOrder: 3 },
  { code: 'ru', englishName: 'Russian', nativeName: 'Русский', isRtl: false, isEnabled: true, sortOrder: 4 },
] as const;


// 📦 the eight ab-nextjs-* packages this app currently depends on
export const SEED_PACKAGES = [
  {
    slug: 'fonts',
    npmName: 'ab-nextjs-fonts',
    displayName: 'Fonts',
    framework: 'nextjs' as const,
    tagline: 'Font presets for next/font, zero layout shift.',
    iconName: 'text_fields',
    githubRepo: 'abraham-ukachi/ab-nextjs-fonts',
    status: 'stable' as const,
    latestVersion: '0.2.8',
    sortOrder: 1,
    isPublished: true,
  },
  {
    slug: 'icons',
    npmName: 'ab-nextjs-icons',
    displayName: 'Icons',
    framework: 'nextjs' as const,
    tagline: 'Material Symbols as tree-shakable React icons.',
    iconName: 'interests',
    githubRepo: 'abraham-ukachi/ab-nextjs-icons',
    status: 'stable' as const,
    latestVersion: '0.3.1',
    sortOrder: 2,
    isPublished: true,
  },
  {
    slug: 'animations',
    npmName: 'ab-nextjs-animations',
    displayName: 'Animations',
    framework: 'nextjs' as const,
    tagline: 'Motion presets and easings, reduced-motion aware.',
    iconName: 'animation',
    githubRepo: 'abraham-ukachi/ab-nextjs-animations',
    status: 'beta' as const,
    latestVersion: '0.2.6',
    sortOrder: 3,
    isPublished: true,
  },
  {
    slug: 'theme',
    npmName: 'ab-nextjs-theme',
    displayName: 'Theme',
    framework: 'nextjs' as const,
    tagline: 'Design tokens, light/dark modes, CSS variables.',
    iconName: 'palette',
    githubRepo: 'abraham-ukachi/ab-nextjs-theme',
    status: 'stable' as const,
    latestVersion: '0.3.12',
    sortOrder: 4,
    isPublished: true,
  },
  {
    slug: 'hooks',
    npmName: 'ab-nextjs-hooks',
    displayName: 'Hooks',
    framework: 'nextjs' as const,
    tagline: 'Typed React hooks for media, theme and storage.',
    iconName: 'phishing',
    githubRepo: 'abraham-ukachi/ab-nextjs-hooks',
    status: 'stable' as const,
    latestVersion: '0.2.0',
    sortOrder: 5,
    isPublished: true,
  },
  {
    slug: 'core',
    npmName: 'ab-nextjs-core',
    displayName: 'Core',
    framework: 'nextjs' as const,
    tagline: 'Layouts, providers and shared utilities.',
    iconName: 'deployed_code',
    githubRepo: 'abraham-ukachi/ab-nextjs-core',
    status: 'stable' as const,
    latestVersion: '0.2.4',
    sortOrder: 6,
    isPublished: true,
  },
  {
    slug: 'components',
    npmName: 'ab-nextjs-components',
    displayName: 'Components',
    framework: 'nextjs' as const,
    tagline: 'Accessible UI built on core and theme.',
    iconName: 'widgets',
    githubRepo: 'abraham-ukachi/ab-nextjs-components',
    status: 'stable' as const,
    latestVersion: '0.9.0',
    sortOrder: 7,
    isPublished: true,
  },
  {
    slug: 'i18n',
    npmName: 'ab-nextjs-i18n',
    displayName: 'i18n',
    framework: 'nextjs' as const,
    tagline: 'Locales, messages and translation helpers (next-intl + CLI).',
    iconName: 'translate',
    githubRepo: 'abraham-ukachi/ab-nextjs-i18n',
    status: 'beta' as const,
    latestVersion: '0.1.0',
    sortOrder: 8,
    isPublished: true,
  },
] as const;


// 📚 the current docs line
export const SEED_DOC_VERSIONS = [
  { label: 'v1.x', slug: 'v1', status: 'current' as const, isDefault: true },
] as const;


// 🧾 one immutable seed plan the runner upserts
export type SeedPlan = {
  locales: typeof SEED_LOCALES;
  packages: typeof SEED_PACKAGES;
  docVersions: typeof SEED_DOC_VERSIONS;
};


/**
 * `buildSeedPlan` - return the exact rows `pnpm db:seed` writes 🌱
 *
 * Pure: no I/O, so tests can assert idempotent payloads without TiDB.
 *
 * @returns { SeedPlan }
 */
export function buildSeedPlan(): SeedPlan {
  // 📦 freeze-by-convention: callers must not mutate the shared arrays
  return {
    locales: SEED_LOCALES,
    packages: SEED_PACKAGES,
    docVersions: SEED_DOC_VERSIONS,
  };
}


/**
 * `localeUpsertSet` - columns updated when a locale code already exists 🔁
 *
 * @param { (typeof SEED_LOCALES)[number] } row
 */
export function localeUpsertSet(row: (typeof SEED_LOCALES)[number]) {
  // 🔁 keep the primary key; refresh the labels
  return {
    englishName: row.englishName,
    nativeName: row.nativeName,
    isRtl: row.isRtl,
    isEnabled: row.isEnabled,
    sortOrder: row.sortOrder,
  };
}


/**
 * `packageUpsertSet` - columns updated when `npm_name` already exists 🔁
 *
 * @param { (typeof SEED_PACKAGES)[number] } row
 */
export function packageUpsertSet(row: (typeof SEED_PACKAGES)[number]) {
  // 🔁 unique key is npm_name
  return {
    slug: row.slug,
    displayName: row.displayName,
    framework: row.framework,
    tagline: row.tagline,
    iconName: row.iconName,
    githubRepo: row.githubRepo,
    status: row.status,
    latestVersion: row.latestVersion,
    sortOrder: row.sortOrder,
    isPublished: row.isPublished,
  };
}


/**
 * `docVersionUpsertSet` - columns updated when `slug` already exists 🔁
 *
 * @param { (typeof SEED_DOC_VERSIONS)[number] } row
 */
export function docVersionUpsertSet(row: (typeof SEED_DOC_VERSIONS)[number]) {
  // 🔁 unique key is slug
  return {
    label: row.label,
    status: row.status,
    isDefault: row.isDefault,
  };
}
