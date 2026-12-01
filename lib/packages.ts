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
* @name: abElements Packages Data
* @file: lib/packages.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> const packages = getAbPackages() // 8 cards, real versions 📦
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📦 The package data of Home's cards & the sidebar badges (0.2.23 scaffolding): the installed
// `package.json` of each Ab package (`name`, `version`, `description`), so the version chips are always real (D22).
// 🚨 The 404 shell calls this on every request. A `readFileSync` of `node_modules/.../package.json` is invisible to
// Next's file trace, so the Vercel function does not ship those files and the 404 render throws ENOENT (React #441).
// Static imports put the JSON in the server bundle instead. `installedAbVersion` and the symbol scan still read files
// at build time for the prerendered pages.

// import the file helpers from Node 📁
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
// 📦 the eight installed manifests, bundled with the server (not read from disk at request time)
import fontsPkg from 'ab-nextjs-fonts/package.json' with { type: 'json' };
import iconsPkg from 'ab-nextjs-icons/package.json' with { type: 'json' };
import animationsPkg from 'ab-nextjs-animations/package.json' with { type: 'json' };
import themePkg from 'ab-nextjs-theme/package.json' with { type: 'json' };
import hooksPkg from 'ab-nextjs-hooks/package.json' with { type: 'json' };
import corePkg from 'ab-nextjs-core/package.json' with { type: 'json' };
import componentsPkg from 'ab-nextjs-components/package.json' with { type: 'json' };
import i18nPkg from 'ab-nextjs-i18n/package.json' with { type: 'json' };
// 🔎 the root-index export names, bundled so the 404 search does not read node_modules
import { AB_PACKAGE_SYMBOLS } from './package-symbols.ts';


// 🆔 the eight AbElements packages, in card order (D21: i18n included)
// 🎯 fidelity spec: the mock's card order (fonts → components), then i18n (Decision 1: all 8 real packages)
export const AB_PACKAGE_IDS = ['fonts', 'icons', 'animations', 'theme', 'hooks', 'core', 'components', 'i18n'] as const;

// 🆔 a package id (`'core' | 'components' | ...`)
export type AbPackageId = (typeof AB_PACKAGE_IDS)[number];

// 📦 one package card
export type AbPackage = Readonly<{
  id: AbPackageId; // 🆔
  name: string; // 📛 `ab-nextjs-<id>` (code, never translated)
  title: string; // 🏷️ the display name (`Fonts`, `i18n`…): a product name like "AbElements", never translated
  version: string; // 🔢 the installed version (`0.3.3`)
  versionLabel: string; // 🏷️ the chip (`v0.3.x`)
  description: string | null; // 📝 npm's description (null → `Home.packages.<id>.desc` copy)
  href: string; // 🔗 the package docs page
  beta: boolean; // 🧪 only when the author marks it
}>;

// 🧪 the packages the author marked as beta (fidelity spec, approved 20:10: Animations gets the `beta` chip)
const BETA: readonly AbPackageId[] = ['animations'];

// 📦 one installed manifest (`name`, `version`, `description`)
type InstalledPackage = Readonly<{ name?: string; version?: string; description?: string }>;

// 📦 the bundled manifests, keyed like `AB_PACKAGE_IDS` 🔤
const INSTALLED: Record<AbPackageId, InstalledPackage> = {
  fonts: fontsPkg, // 🔤
  icons: iconsPkg, // 🔣
  animations: animationsPkg, // 🎬
  theme: themePkg, // 🎨
  hooks: hooksPkg, // 🪝
  core: corePkg, // 🧱
  components: componentsPkg, // 🧩
  i18n: i18nPkg, // 🌍
};


/**
 * `toVersionLabel` - `0.3.3` → `v0.3.x` 🏷️
 *
 * @param { string } version - a semver version
 * @returns { string }
 */
export function toVersionLabel(version: string): string {
  // ✂️ major.minor
  const match = /^(\d+)\.(\d+)\./.exec(version);
  // 🚨 not semver ? the build should fail loudly
  if (!match) throw new Error(`lib/packages: "${version}" is not a semver version`);
  // 🏷️ the chip
  return `v${match[1]}.${match[2]}.x`;
}


/**
 * `getAbPackages` - the 8 package cards 📦
 *
 * @param { string } root - the app root (where `node_modules` lives; defaults to the cwd)
 * @returns { AbPackage[] }
 */
export function getAbPackages(root: string = process.cwd()): AbPackage[] {
  // 🧭 `root` stays in the signature for the search index. Versions no longer come from that directory.
  void root;
  return AB_PACKAGE_IDS.map((id) => {
    // 📛 the npm name
    const name = `ab-nextjs-${id}`;
    // 📦 the bundled manifest (no disk read: the 404 function does not ship node_modules files it only `readFileSync`s)
    const pkg = INSTALLED[id];
    // 🔢 the installed version
    const version = String(pkg.version ?? '');
    // 📦 the card
    return {
      id,
      name,
      title: id === 'i18n' ? 'i18n' : id[0].toUpperCase() + id.slice(1), // 🏷️ fidelity spec: the sidebar's display names
      version,
      versionLabel: toVersionLabel(version),
      description: pkg.description?.trim() || null,
      href: `/#package-${id}`, // 🔗 the Home card anchor (no /docs)
      beta: BETA.includes(id),
    };
  });
}


/**
 * `installedAbVersion` - the version string in an installed `ab-nextjs-*` package.json 🔢
 *
 * Guides and callouts read this at build time, so a package bump updates the sentence without a hand edit.
 *
 * @param { string } name - the npm name (`ab-nextjs-theme`)
 * @param { string } root - the app root (where `node_modules` lives; defaults to the cwd)
 * @returns { string } - the installed `version`
 */
export function installedAbVersion(name: string, root: string = process.cwd()): string {
  // 📛 only the published Ab packages (a typo fails the build, it does not print a guess)
  if (!/^ab-nextjs-[a-z0-9-]+$/.test(name)) throw new Error(`installedAbVersion: not an ab-nextjs package: ${name}`);
  // 📖 the installed package.json
  const pkg = JSON.parse(readFileSync(join(root, 'node_modules', name, 'package.json'), 'utf8')) as { version?: string };
  // 🔢 the version field
  const version = String(pkg.version ?? '');
  // 🚨 a missing version is a broken install, not a blank callout
  if (!/^\d+\.\d+\.\d+/.test(version)) throw new Error(`installedAbVersion: ${name} has no semver version`);
  // 🔢 what the callout prints
  return version;
}


/**
 * `parseAbPackageIndex` - `Ab*` / `useAb*` names in a package root index 🔎
 *
 * Same rules the search drawer has always used: one `export { ... }` or `export const|function`,
 * skipping `*Props` / `*Item` / `*Option` / `*Section` / `*Group` / `*Snap` / `*Tier` / `*Side` / `*Scope`.
 *
 * @param { string } source - the text of `index.ts`
 * @returns { string[] }
 */
export function parseAbPackageIndex(source: string): string[] {
  // 🧩 every matching export, in source order
  const names = [...source.matchAll(/^export\s+(?:\{([^}]*)\}|(?:const|function)\s+(\w+))/gm)]
    .flatMap((match) => (match[1] ? match[1].split(',').map((part) => part.trim().split(/\s+as\s+/).pop() ?? '') : [match[2]]))
    .map((name) => name.replace(/^type\s+/, '').trim())
    .filter((name) => /^(Ab[A-Z]\w*|useAb\w+)$/.test(name) && !/(Props|Item|Option|Section|Group|Snap|Tier|Side|Scope)$/.test(name));
  // 🆔 drop duplicates, keep the first spelling
  return [...new Set(names)];
}


/**
 * `readAbPackageIndex` - the root index text, or `''` when the package has none 📖
 *
 * Used by the drift test. The 404 page does not call this.
 *
 * @param { AbPackageId } id - the package id
 * @param { string } root - the app root
 * @returns { string }
 */
export function readAbPackageIndex(id: AbPackageId, root: string = process.cwd()): string {
  // 📄 the three filenames the packages have shipped
  for (const file of ['index.ts', 'index.tsx', 'index.js']) {
    try {
      // 📖 the first one that exists
      return readFileSync(join(root, 'node_modules', `ab-nextjs-${id}`, file), 'utf8');
    } catch { /* 🤷 try the next filename */ }
  }
  // 📭 icons has no root index
  return '';
}


/**
 * `getAbPackageSymbols` - the public `Ab*` components & `useAb*` hooks a package exports (the search drawer's index) 🔎
 *
 * The names are the bundled table in `lib/package-symbols.ts`. A runtime `readFileSync` of
 * `node_modules/ab-nextjs-*\/index.ts` is not in the Vercel file trace, so it used to return `[]`.
 *
 * @param { AbPackageId } id - the package id (e.g. `components`)
 * @param { string } root - kept for callers; the bundled table does not read it
 * @returns { string[] } - unique names, in export order (e.g. `['AbIcon', 'AbButton', ...]`)
 */
export function getAbPackageSymbols(id: AbPackageId, root: string = process.cwd()): string[] {
  // 🧭 callers still pass the app root; the list no longer depends on it
  void root;
  // 📦 a copy, so a caller cannot edit the table
  return [...AB_PACKAGE_SYMBOLS[id]];
}
