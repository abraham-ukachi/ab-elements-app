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
* @name: abElements Search Drawer - e2e
* @file: tests/e2e/search-drawer.spec.ts
* @type: TypeScript (Playwright)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm build && pnpm test:e2e tests/e2e/search-drawer.spec.ts
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🔎 The search drawer wired to `/api/search/<locale>` (0.2.35).
//    Core flow: every width × theme × locale, from the control that width shows
//    (mobile Search tab, tablet field, laptop/desktop app bar). A query returns grouped
//    results with a `<mark>`, and a `#hash` result scrolls `#main-content` (document scroll stays 0).
//    Sampled around that: the 404 field, the typo suggestion, and an offline abort.
//    Cmd/Ctrl+K: Home, a docs page, /changelog and the 404, in en/fr/es/ru, on both platforms.

// import the test helpers and the page type 🎭
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
// import the shared opener 🧰
import { openPage } from './layout-helpers';


// 📐 the four widths the core flow covers
const WIDTHS = [
  { name: 'mobile', width: 390, height: 844 }, // 📱 the Search tab
  { name: 'tablet', width: 768, height: 1024 }, // 📟 the tablet field
  { name: 'laptop', width: 1180, height: 800 }, // 💻 the app bar
  { name: 'desktop', width: 1920, height: 1080 }, // 🖥️ the app bar
] as const;

// 🌗 both themes
const THEMES = ['light', 'dark'] as const;

// 🌍 the four locales, with the strings the drawer and the triggers use
const LOCALES = [
  { code: 'en', dialog: 'Search', field: /Search docs/, tab: 'Search', suggest: /Did you mean/i, offline: /You're offline|You’re offline/ },
  { code: 'fr', dialog: 'Rechercher', field: /Rechercher dans la doc/, tab: 'Rechercher', suggest: /Vouliez-vous dire/i, offline: /hors ligne/i },
  { code: 'es', dialog: 'Buscar', field: /Buscar en la documentación/, tab: 'Buscar', suggest: /Quisiste decir/i, offline: /sin conexión/i },
  { code: 'ru', dialog: 'Поиск', field: /Поиск по документации/, tab: 'Поиск', suggest: /имели в виду/i, offline: /Нет сети/ },
] as const;

// 🌍 one of those rows
type LocaleRow = (typeof LOCALES)[number];

// 🗺️ the pages the shortcut must open
const SHORTCUT_PAGES = [
  { id: 'home', path: '' }, // 🏠
  { id: 'docs', path: '/docs/installation' }, // 📚
  { id: 'changelog', path: '/changelog' }, // 📜
  { id: '404', path: '/nope' }, // 🤷🏽‍♂️
] as const;


/**
 * `localePath` - `/` for English, `/fr` + path otherwise 🌍
 *
 * @param { string } code
 * @param { string } path
 * @returns { string }
 */
function localePath(code: string, path: string): string {
  // 🇬🇧 the default locale is unprefixed
  if (code === 'en') return path || '/';
  // 🌍
  return `/${code}${path}`;
}


/**
 * `dialog` - the search drawer 🗄️
 *
 * @param { Page } page
 * @param { string } name
 * @returns the dialog locator
 */
function dialog(page: Page, name: string) {
  // 🗄️ the accessible name is the drawer's title
  return page.getByRole('dialog', { name });
}


/**
 * `openFromWidth` - the control this width shows 🔎
 *
 * @param { Page } page
 * @param { number } width
 * @param { LocaleRow } locale
 * @returns { Promise<void> }
 */
async function openFromWidth(page: Page, width: number, locale: LocaleRow): Promise<void> {
  // 📱 the bottom-nav Search tab
  if (width < 768) {
    await page.getByRole('button', { name: locale.tab, exact: true }).click(); // 📱
    return;
  }
  // 📟 the tablet field lives in the main header; 💻 the app bar field lives in the header
  const scope = width < 1180 ? page.locator('[data-ab-part="main-header"]') : page.locator('[data-ab-part="header"]');
  // 🔎
  await scope.getByRole('button', { name: locale.field }).click();
}


/**
 * `spoofApple` - make the hotkey hook read this browser as macOS 🍎
 *
 * @param { Page } page
 * @returns { Promise<void> }
 */
async function spoofApple(page: Page): Promise<void> {
  // 🍎 both hints, so a Linux `userAgentData.platform` cannot win
  await page.addInitScript(() => {
    const hints = { platform: 'macOS', mobile: false, brands: [] }; // 🍎
    Object.defineProperty(Navigator.prototype, 'userAgentData', { configurable: true, get: () => hints }); // 🆕
    Object.defineProperty(Navigator.prototype, 'platform', { configurable: true, get: () => 'MacIntel' }); // 🖥️
  });
}


test.describe('search drawer core flow 🔎', () => {
  // 📐 × 🌗 × 🌍 the control that width shows, grouped results, a hash scroll in the main pane
  for (const vp of WIDTHS) {
    for (const scheme of THEMES) {
      for (const locale of LOCALES) {
        test(`${vp.name} ${scheme} ${locale.code}`, async ({ page }) => {
          // ⏱️ the index chunk plus a navigation
          test.setTimeout(45_000);
          // 📏 this cell's viewport, theme, and instant scroll (the spy updates on the scroll event)
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
          // 🏠 Home, in this locale
          await openPage(page, localePath(locale.code, ''));
          // 🔎 open from the control this width shows
          await openFromWidth(page, vp.width, locale);
          // 🗄️ one drawer, focus in the combobox
          const drawer = dialog(page, locale.dialog);
          await expect(drawer).toHaveCount(1);
          const box = drawer.getByRole('combobox');
          await expect(box).toBeFocused();
          // 🔤 a known symbol. The drawer waits 150ms, then fetches if the idle warm has not finished.
          await box.fill('AbButton');
          // 📦 at least one group, a marked title, and the symbol row
          await expect(drawer.getByRole('group').first()).toBeVisible();
          await expect(drawer.locator('mark').first()).toBeVisible();
          const symbol = drawer.getByRole('option', { name: /AbButton/ }).first();
          await expect(symbol).toBeVisible();
          // 📦 AbButton sits under Components, not under an index bucket
          await expect(drawer.getByRole('group', { name: /Components/ })).toBeVisible();
          // 🏳️ EN only when the locale is still reading the English symbol
          if (locale.code === 'en') await expect(symbol.locator('[data-ab-part="search-badge"]')).toHaveCount(0);
          else await expect(symbol.locator('[data-ab-part="search-badge"]')).toHaveText('EN');
          // ⚓ a prop row: its href has a hash on a long docs page
          await box.fill('restoreFocus');
          const hashed = drawer.getByRole('option', { name: /restoreFocus/ }).first();
          await expect(hashed).toBeVisible();
          const href = await hashed.getAttribute('href');
          expect(href).toContain('#');
          // 📜 pick it. The drawer closes, AbLink navigates, the main pane scrolls.
          await hashed.click();
          await expect(drawer).toBeHidden();
          const id = decodeURIComponent(href!.slice(href!.indexOf('#') + 1));
          // 📜 document scroll stays 0; the section sits inside #main-content and that pane has moved
          await expect.poll(async () => page.evaluate((section) => {
            const main = document.querySelector<HTMLElement>('[data-ab-part="main-content"]'); // 📜
            const el = document.getElementById(section); // 🎯
            return {
              y: document.scrollingElement?.scrollTop ?? window.scrollY, // 🪟
              main: main?.scrollTop ?? -1, // 📜
              inside: !!(el && main?.contains(el)), // 🎯
            };
          }, id)).toMatchObject({ y: 0, inside: true });
          // 📜 the pane, not the document, is the one that moved
          await expect.poll(async () => page.evaluate(() => document.querySelector<HTMLElement>('[data-ab-part="main-content"]')?.scrollTop ?? 0)).toBeGreaterThan(0);
          // 📑 from 1180 the outline follows that pane
          if (vp.width >= 1180) {
            await expect(page.locator('aside[data-ab-part="aside"] a[aria-current="location"]')).toHaveAttribute('href', new RegExp(`#${id}$`));
          }
        });
      }
    }
  }
});


test.describe('search drawer samples 🧪', () => {
  // 🤷🏽‍♂️ the 404 field, every locale, mobile and laptop, light. Dark is sampled once (en, tablet).
  for (const locale of LOCALES) {
    for (const vp of [WIDTHS[0], WIDTHS[2]]) {
      test(`404 field ${vp.name} light ${locale.code}`, async ({ page }) => {
        test.setTimeout(45_000); // ⏱️
        await page.setViewportSize({ width: vp.width, height: vp.height }); // 📏
        await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' }); // 🌗
        await openPage(page, localePath(locale.code, '/nope')); // 🤷🏽‍♂️
        // ⌨️ the cap is on the 404 field
        const field = page.locator('#main').getByRole('button', { name: locale.field });
        await expect(field.locator('kbd')).toContainText('Ctrl'); // 🪟 this runner is Linux
        // 🔎 the field opens the same drawer, and the index still loads
        await field.click();
        const drawer = dialog(page, locale.dialog);
        await expect(drawer.getByRole('combobox')).toBeFocused();
        await drawer.getByRole('combobox').fill('AbButton');
        await expect(drawer.getByRole('option', { name: /AbButton/ }).first()).toBeVisible();
      });
    }
  }

  test('404 field tablet dark en', async ({ page }) => {
    test.setTimeout(45_000); // ⏱️
    await page.setViewportSize({ width: 768, height: 1024 }); // 📟
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' }); // 🌙
    await openPage(page, '/nope'); // 🤷🏽‍♂️
    await page.locator('[data-ab-part="main-header"]').getByRole('button', { name: /Search docs/ }).click(); // 🔎
    const drawer = dialog(page, 'Search');
    await drawer.getByRole('combobox').fill('AbButton');
    await expect(drawer.getByRole('option', { name: /AbButton/ }).first()).toBeVisible();
  });

  test('a typo offers Did you mean, not only an empty list 💡', async ({ page }) => {
    test.setTimeout(45_000); // ⏱️
    await page.setViewportSize({ width: 1180, height: 800 }); // 💻
    await openPage(page, '/'); // 🏠
    await page.locator('[data-ab-part="header"]').getByRole('button', { name: /Search docs/ }).click(); // 🔎
    const drawer = dialog(page, 'Search');
    await drawer.getByRole('combobox').fill('buton'); // 🔤 one letter short of button
    // 💡 the suggestion, and not the offline / empty copy as the only message
    const tip = drawer.getByRole('button', { name: /Did you mean/i });
    await expect(tip).toBeVisible();
    await expect(drawer.locator('[data-ab-part="search-empty"]')).toBeVisible();
    await expect(drawer.locator('[data-ab-part="search-offline"]')).toHaveCount(0);
    // 🔤 accepting it runs the corrected query
    await tip.click();
    await expect(drawer.getByRole('option').first()).toBeVisible();
  });

});


test.describe('search drawer offline miss 📴', () => {
  // 🚫 no worker: this case is the uncached miss, not the 0.2.42 cached Ctrl+K path
  test.use({ serviceWorkers: 'block' });

  test('an offline abort is not shown as No results 📴', async ({ page }) => {
    test.setTimeout(45_000); // ⏱️
    // 📴 the browser reports offline and the snapshot cannot load
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'onLine', { configurable: true, get: () => false }); // 📴
    });
    await page.route('**/api/search/**', (route) => route.abort('internetdisconnected'));
    await page.setViewportSize({ width: 1180, height: 800 }); // 💻
    await openPage(page, '/'); // 🏠
    await page.locator('[data-ab-part="header"]').getByRole('button', { name: /Search docs/ }).click(); // 🔎
    const drawer = dialog(page, 'Search');
    await drawer.getByRole('combobox').fill('AbButton'); // 🔤
    // 📴 the offline panel, never the empty state
    await expect(drawer.locator('[data-ab-part="search-offline"]')).toBeVisible();
    await expect(drawer.locator('[data-ab-part="search-empty"]')).toHaveCount(0);
    await expect(drawer.getByText('No results', { exact: true })).toHaveCount(0);
  });
});


test.describe('search shortcut on every shell page ⌨️', () => {
  // 🪟 Linux: Ctrl+K opens once, Meta+K does not. 🍎 the swap. en / fr / es / ru.
  for (const locale of LOCALES) {
    for (const screen of SHORTCUT_PAGES) {
      test(`Ctrl+K ${locale.code} ${screen.id}`, async ({ page }) => {
        test.setTimeout(45_000); // ⏱️
        await page.setViewportSize({ width: 1280, height: 800 }); // 💻 the app bar is on screen
        await openPage(page, localePath(locale.code, screen.path)); // 🗺️
        // ⌨️ the header field shows the cap
        const bar = page.locator('[data-ab-part="header"]').getByRole('button', { name: locale.field });
        await expect(bar.locator('kbd')).toContainText('Ctrl');
        // 🤷🏽‍♂️ the 404 field shows it too
        if (screen.id === '404') await expect(page.locator('#main').getByRole('button', { name: locale.field }).locator('kbd')).toContainText('Ctrl');
        // ⌘ is not the shortcut on this platform
        await page.keyboard.press('Meta+K');
        await expect(dialog(page, locale.dialog)).toHaveCount(0);
        // ⌃ one drawer, focus in the combobox
        await page.keyboard.press('Control+K');
        const drawer = dialog(page, locale.dialog);
        await expect(drawer).toHaveCount(1);
        await expect(drawer.getByRole('combobox')).toBeFocused();
        // ⌃ a second press does not open a second drawer
        await page.keyboard.press('Control+K');
        await expect(drawer).toHaveCount(1);
        // ⎋ close, and focus returns to the brand (there was no field opener)
        await page.keyboard.press('Escape');
        await expect(drawer).toBeHidden();
        await expect(page.locator('[data-ab-part="app-bar-brand"] a').first()).toBeFocused();
      });

      test(`⌘K ${locale.code} ${screen.id}`, async ({ page }) => {
        test.setTimeout(45_000); // ⏱️
        await spoofApple(page); // 🍎 before the page reads the platform
        await page.setViewportSize({ width: 1280, height: 800 }); // 💻
        await openPage(page, localePath(locale.code, screen.path)); // 🗺️
        // ⌨️ the cap follows the spoofed platform
        const bar = page.locator('[data-ab-part="header"]').getByRole('button', { name: locale.field });
        await expect(bar.locator('kbd')).toContainText('⌘');
        if (screen.id === '404') await expect(page.locator('#main').getByRole('button', { name: locale.field }).locator('kbd')).toContainText('⌘');
        // ⌃ is not the shortcut on Apple
        await page.keyboard.press('Control+K');
        await expect(dialog(page, locale.dialog)).toHaveCount(0);
        // ⌘ one drawer
        await page.keyboard.press('Meta+K');
        const drawer = dialog(page, locale.dialog);
        await expect(drawer).toHaveCount(1);
        await expect(drawer.getByRole('combobox')).toBeFocused();
        await page.keyboard.press('Meta+K');
        await expect(drawer).toHaveCount(1);
        // ⎋
        await page.keyboard.press('Escape');
        await expect(drawer).toBeHidden();
        await expect(page.locator('[data-ab-part="app-bar-brand"] a').first()).toBeFocused();
      });
    }
  }
});
