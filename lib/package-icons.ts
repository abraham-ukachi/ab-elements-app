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
* @name: abElements Package Icons
* @file: lib/package-icons.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> PACKAGE_ICONS.components // "widgets" 🧩
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🔣 The package icon names (0.2.35), split out of `lib/shell-icons` so a client module can use the
//    same map without pulling every shell SVG into its chunk. `shell-icons` re-exports this.
//    Names are AbIcons names already registered for the client `AbIcon`. No snapshot field stores an icon.

// 🆔 the eight packages, in the same card order as `AB_PACKAGE_IDS` in `lib/packages.ts`
export const PACKAGE_ICON_IDS = ['fonts', 'icons', 'animations', 'theme', 'hooks', 'core', 'components', 'i18n'] as const;

// 🆔 one of those ids
export type PackageIconId = (typeof PACKAGE_ICON_IDS)[number];

// 🔣 the AbIcons name of each package row / card 🗂️
export const PACKAGE_ICONS: Record<PackageIconId, string> = {
  core: 'dashboard_customize', // 🧱
  components: 'widgets', // 🧩
  theme: 'palette', // 🎨
  icons: 'interests', // 🔣
  fonts: 'match_case', // 🔤
  animations: 'animation', // 🎞️
  hooks: 'webhook', // 🪝
  i18n: 'translate', // 🌍
};


/**
 * `abPackageDisplayTitle` - the sidebar's display name for a package id 🏷️
 *
 * The same rule as `getAbPackages`: `i18n` stays lowercase, every other id is capitalized.
 * These names are product names and are not translated.
 *
 * @param { PackageIconId } id
 * @returns { string }
 */
export function abPackageDisplayTitle(id: PackageIconId): string {
  // 🌍 the one lowercase product name
  if (id === 'i18n') return 'i18n';
  // 🏷️ Fonts, Icons, Components, …
  return id[0].toUpperCase() + id.slice(1);
}
