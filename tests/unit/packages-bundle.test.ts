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
* @name: abElements Bundled Package Versions
* @file: tests/unit/packages-bundle.test.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm test tests/unit/packages-bundle.test.ts
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 💥 The production 404 calls `getAbPackages()` on every request. Reading
// `node_modules/ab-nextjs-*\/package.json` with `readFileSync` is not in Next's file trace, so the
// Vercel function throws ENOENT and the page becomes React error #441. These versions have to work
// with the filesystem missing.

// 🧪 mock the filesystem BEFORE the module under test loads
import { vi } from 'vitest';

vi.mock('node:fs', () => ({
  // 💥 every disk read fails, the way the traced 404 function fails
  readFileSync: () => {
    throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
  },
}));

// import the test helpers 🧪
import { describe, expect, it } from 'vitest';
// import the bundled package list and its exported names 📦
import { AB_PACKAGE_IDS, getAbPackageSymbols, getAbPackages } from '@/lib/packages';


describe('bundled Ab package versions 📦', () => {
  it('returns the eight versions when package.json cannot be read from disk 💥', () => {
    // 📦 the list still comes back
    const packages = getAbPackages();
    // 🆔 every card, in order
    expect(packages.map((pkg) => pkg.id)).toEqual([...AB_PACKAGE_IDS]);
    // 🔢 components 0.8.2 is the release under test
    expect(packages.find((pkg) => pkg.id === 'components')?.version).toBe('0.8.2');
    // 🔣 icons 0.3.1 is the other release under test
    expect(packages.find((pkg) => pkg.id === 'icons')?.version).toBe('0.3.1');
    // 🎨 theme 0.3.11 is the release under test
    expect(packages.find((pkg) => pkg.id === 'theme')?.version).toBe('0.3.11');
    // 🏷️ the chip is derived without opening the file
    expect(packages.find((pkg) => pkg.id === 'components')?.versionLabel).toBe('v0.8.x');
  });

  it('still lists exported symbols when the package index cannot be read 💥', () => {
    // 🔎 the 404 search drawer groups these names. A traced function that readFileSync's
    // `node_modules/ab-nextjs-*\/index.ts` gets ENOENT and used to return [] for every package.
    const components = getAbPackageSymbols('components');
    const hooks = getAbPackageSymbols('hooks');
    const i18n = getAbPackageSymbols('i18n');
    const animations = getAbPackageSymbols('animations');
    // 🧩 known root-index exports, one package at a time
    expect(components.length).toBeGreaterThan(0);
    expect(components).toContain('AbButton');
    expect(components).toContain('AbIcon');
    expect(hooks.length).toBeGreaterThan(0);
    expect(hooks).toContain('useAbHotkey');
    expect(hooks).toContain('useAbTheme');
    expect(i18n).toContain('useAbTranslations');
    expect(animations).toContain('AbSlideStepDirection');
    // 📭 fonts, icons, theme and core publish no Ab* / useAb* name from their root index
    for (const id of ['fonts', 'icons', 'theme', 'core'] as const) {
      expect(getAbPackageSymbols(id), id).toEqual([]);
    }
  });
});
