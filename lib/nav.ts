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
* @name: abElements Docs Navigation
* @file: lib/nav.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> const sections = readyNavSections(DOCS_NAV) // only what's built 🧭
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🧭 The docs shell navigation data (0.2.21 scaffolding): app bar links, sidebar sections and bottom-bar tabs.
// Labels are `Shell.*` message keys (never raw text 🌍). Icons are AbIcons names; some only land in icons 0.2.4 (G49),
// so nothing renders them yet. `ready: false` hides an item until its page exists (D26: no 404s from the main nav).

// 🔗 a link of the shell (top link, sidebar item or bottom-bar tab)
export type ShellNavLink = Readonly<{
  id: string; // 🆔 stable id (tests, analytics)
  href: string; // 🔗 the locale-free path (the locale-aware `Link` adds `/fr`, `/es`... 🌍)
  label: string; // 🏷️ the `Shell` message key
  icon?: string; // 🖼️ the AbIcons name (outlined; filled when active)
  ready: boolean; // ✅ the page is built (D26)
}>;

// 🔘 a button tab: the shell wires its action (Search → the search drawer, Profile → the Settings drawer)
export type ShellNavButton = Omit<ShellNavLink, 'href'> & Readonly<{ kind: 'button' }>;

// 🗂️ a sidebar section
export type ShellNavSection = Readonly<{ id: string; label: string; items: readonly ShellNavLink[] }>;


// 🐙 the app's repo: the app bar's GitHub button, the TOC's "Edit this page" & "Changelog" (fidelity spec)
export const GITHUB_URL = 'https://github.com/abraham-ukachi/ab-elements-app';

// 🔝 the app-bar top links (laptop+)
// 🎯 no "Docs" link anywhere (the app IS the docs); until the pages exist they point at Home's sections (D26)
export const TOP_LINKS: readonly ShellNavLink[] = [
  { id: 'packages', href: '/#packages', label: 'nav.packages', ready: true },
  { id: 'guides', href: '/#guides', label: 'nav.guides', ready: true },
  // 🔣 the browser, one click away from 1180px up (the bar itself is hidden below that)
  { id: 'icons', href: '/icons', label: 'nav.icons', ready: true },
  { id: 'changelog', href: '/changelog', label: 'nav.changelog', ready: true },
];

// 🏠 the sidebar's first row
export const SIDEBAR_HOME: ShellNavLink = { id: 'home', href: '/', label: 'sidebar.home', icon: 'home', ready: true };

// 🗂️ the sidebar sections (tablet+)
export const SIDEBAR_SECTIONS: readonly ShellNavSection[] = [
  {
    id: 'gettingStarted', label: 'sidebar.sections.gettingStarted', items: [
      // 📚 0.2.24: the real docs pages (content/docs); the PWA shell guide is still anchored on Home (D26: no 404s)
      { id: 'introduction', href: '/docs', label: 'sidebar.items.introduction', icon: 'description', ready: true },
      { id: 'installation', href: '/docs/installation', label: 'sidebar.items.installation', icon: 'download', ready: true },
      { id: 'quickStart', href: '/docs/quick-start', label: 'sidebar.items.quickStart', icon: 'bolt', ready: true },
    ],
  },
  // 📦 the 8 package rows are built from `lib/packages.ts` (name + version badge), so they're not listed here
  { id: 'packages', label: 'sidebar.sections.packages', items: [] },
  {
    id: 'guides', label: 'sidebar.sections.guides', items: [
      { id: 'themingDarkMode', href: '/docs/guides/theming-dark-mode', label: 'sidebar.items.themingDarkMode', icon: 'palette', ready: true },
      { id: 'iconsFonts', href: '/docs/guides/icons-fonts', label: 'sidebar.items.iconsFonts', icon: 'match_case', ready: true },
      // 📐 the layout rule replaces the deferred PWA row here: four guide rows put the last label under the sidebar footer at 1280×720
      { id: 'layoutRule', href: '/docs/guides/layout-rule', label: 'sidebar.items.layoutRule', icon: 'widgets', ready: true },
      // 🔣 the browser lives under Packages › Icons. This row stays the Icons & fonts guide.
    ],
  },
];

// 📱 the bottom-bar tabs (mobile, drawers v2 spec): Home · Packages · Search · Profile (no Docs)
export const BOTTOM_TABS: readonly (ShellNavLink | ShellNavButton)[] = [
  { id: 'home', href: '/', label: 'bottomBar.home', icon: 'home', ready: true },
  { id: 'packages', href: '/#packages', label: 'bottomBar.packages', icon: 'package_2', ready: true }, // 📦 Home's packages grid
  { id: 'search', kind: 'button', label: 'bottomBar.search', icon: 'search', ready: true }, // 🔎 opens the search drawer
  { id: 'profile', kind: 'button', label: 'bottomBar.profile', icon: 'person', ready: true }, // 👤 Profile → Settings (spec §1) until accounts (P7)
];


// 🔣 Packages › Icons expands into the package page and the browser
export const ICONS_PACKAGE_HREF = '/docs/packages/icons';

// 🔣 the browser route
export const ICONS_BROWSER_HREF = '/icons';


/**
 * `shellActiveHref` - which top-bar link is current 🔝
 *
 * Packages and Guides still jump to Home's anchors. On a package page Packages is current,
 * on a guide Guides is current, and on `/icons` the Icons link is current.
 *
 * @param { string } path - locale-free path
 * @returns { string | undefined }
 */
export function shellActiveHref(path: string): string | undefined {
  // 🔣
  if (path === ICONS_BROWSER_HREF) return ICONS_BROWSER_HREF;
  // 📦
  if (path.startsWith('/docs/packages')) return '/#packages';
  // 📚
  if (path.startsWith('/docs/guides')) return '/#guides';
  // 🗒️
  if (path === '/changelog') return '/changelog';
  // 🏠
  return undefined;
}


/**
 * `bottomPackagesActive` - the Packages tab is current on the browser and on package pages 📱
 *
 * The tab still opens Home's packages grid. It only lights up on these routes.
 *
 * @param { string } path - locale-free path
 * @returns { boolean }
 */
export function bottomPackagesActive(path: string): boolean {
  // 🔣 📦
  return path === ICONS_BROWSER_HREF || path.startsWith('/docs/packages');
}


/**
 * `readyNavSections` - drop the unbuilt items (D26) 🧹
 *
 * Keeps every section, but only its `ready` items. Sections left empty are kept only when `keepEmpty`
 * lists them (e.g. `packages`, which is filled from `lib/packages.ts`).
 *
 * @param { readonly ShellNavSection[] } sections - the sidebar sections
 * @param { readonly string[] } keepEmpty - the section ids to keep even when empty
 * @returns { ShellNavSection[] }
 */
export function readyNavSections(sections: readonly ShellNavSection[], keepEmpty: readonly string[] = ['packages']): ShellNavSection[] {
  return sections
    .map((section) => ({ ...section, items: section.items.filter((item) => item.ready) })) // ✅ only ready items
    .filter((section) => section.items.length > 0 || keepEmpty.includes(section.id)); // 🗂️ no empty headers
}
