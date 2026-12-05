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
* @name: Icon browser e2e
* @file: tests/e2e/icon-browser.spec.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm exec playwright test tests/e2e/icon-browser.spec.ts
*    -|>
*
* @since: 0.2.38
*/


// 🔣 /icons (0.2.38): the layout rule, the aside vs the drawer, filter, variant,
//    weight, clipboard, keyboard, search, locales, and axe.


// import the runner 🎭
import { expect, test } from '@playwright/test';
// import axe 🪓
import AxeBuilder from '@axe-core/playwright';
// import the splash-skipping opener 🚪
import { openPage } from './layout-helpers.ts';
// import the folder helper 📁
import { mkdirSync } from 'node:fs';
// import path joining 🧭
import { join } from 'node:path';


// 📁 screenshots
const ARTIFACTS = '/opt/cursor/artifacts';
// 📐 the four widths
const WIDTHS = [390, 768, 1180, 1920] as const;
// 🌗
const THEMES = ['light', 'dark'] as const;
// 🚨
const BLOCKING = new Set(['serious', 'critical']);


// 🗂️
test.beforeAll(() => {
  // 📁
  mkdirSync(ARTIFACTS, { recursive: true });
});


// 🔁 layout at every width and theme
for (const width of WIDTHS) {
  // 🌗
  for (const theme of THEMES) {
    // 🏷️
    test.describe(`icons layout ${width} ${theme}`, () => {
      // 📐
      test.use({ viewport: { width, height: width === 390 ? 844 : 900 }, colorScheme: theme });

      // 📜 the document stays at 0, and the inspector is an aside or a drawer
      test('scroll stays on the pane', async ({ page }) => {
        // 🚪 no selection yet, so the drawer is not covering the theme control
        await openPage(page, '/icons');
        // 🌗 the docs shell starts on light, so dark is a click
        if (theme === 'dark') {
          // 📱 under 768 the control is the header button
          if (width < 768) await page.getByRole('button', { name: 'Switch to dark theme' }).click();
          // 💊 otherwise the segmented pill
          else await page.getByRole('radio', { name: 'Dark', exact: true }).click();
          // 🎨
          await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        }
        // 🏠 select home (opens the drawer below 1180, fills the aside from 1180)
        await page.locator('#icon-cell-home').click();
        // 🎯 the cell
        const cell = page.locator('#icon-cell-home');
        // ⏳
        await expect(cell).toBeVisible();
        // 💻 from 1180 the aside is on screen and the drawer is shut
        if (width >= 1180) {
          // ℹ️
          await expect(page.getByRole('complementary', { name: 'Icon details' })).toBeVisible();
          // 🚪
          await expect(page.getByRole('dialog')).toHaveCount(0);
        } else {
          // 🚪 the right drawer
          await expect(page.getByRole('dialog', { name: 'Icon details' })).toBeVisible();
        }
        // 📸 the two widths the report asks for, before we scroll the pane
        if (width === 390) await page.getByRole('dialog', { name: 'Icon details' }).screenshot({ path: join(ARTIFACTS, `icons-${theme}-${width}.png`) });
        // 📸 the whole laptop, aside included
        if (width === 1920) await page.screenshot({ path: join(ARTIFACTS, `icons-${theme}-${width}.png`) });
        // 📜 scroll the pane
        await page.locator('[data-ab-part="main-content"]').evaluate((node) => { node.scrollTop = 400; });
        // 🪟 the document did not move
        expect(await page.evaluate(() => document.scrollingElement?.scrollTop ?? 0)).toBe(0);
      });
    });
  }
}


test.describe('icons controls 🔣', () => {
  // 💻
  test.use({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' });

  // 🔎 the filter keeps home and drops the rest of the first screen
  test('filter by name', async ({ page }) => {
    // 🚪
    await openPage(page, '/icons');
    // 🔤
    await page.getByLabel('Filter icons').fill('home');
    // 🏠
    await expect(page.locator('#icon-cell-home')).toBeVisible();
    // 🚫 a glyph that is not home
    await expect(page.locator('#icon-cell-check')).toHaveCount(0);
  });

  // ⬛ filled hides outlined-only check
  test('filled toggle hides outlined-only glyphs', async ({ page }) => {
    // 🚪
    await openPage(page, '/icons');
    // 🎚️
    await page.getByRole('button', { name: 'Filled' }).click();
    // 🔗
    await expect(page).toHaveURL(/variant=filled/);
    // 🚫
    await expect(page.locator('#icon-cell-check')).toHaveCount(0);
    // 🏠 home has a filled drawing
    await expect(page.locator('#icon-cell-home')).toBeVisible();
  });

  // 📏 the slider writes weight=300
  test('weight slider', async ({ page }) => {
    // 🚪
    await openPage(page, '/icons?icon=home');
    // 📏
    await page.getByRole('slider', { name: 'Weight' }).fill('300');
    // 🔗
    await expect(page).toHaveURL(/weight=300/);
  });

  // ⌨️ ArrowRight moves the roving cell
  test('arrow keys move the grid', async ({ page }) => {
    // 🚪
    await openPage(page, '/icons');
    // 🎯
    const first = page.locator('[data-ab-part="icon-grid"] button').first();
    // 🎯
    await first.focus();
    // →
    await page.keyboard.press('ArrowRight');
    // 🎯 the second cell
    await expect(page.locator('[data-ab-part="icon-grid"] button').nth(1)).toBeFocused();
  });

  // 📋 JSX lands on the clipboard and the button confirms
  test('copy JSX', async ({ page, context }) => {
    // 📋
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    // 🚪
    await openPage(page, '/icons?icon=home');
    // 💻
    await page.getByRole('button', { name: 'Copy JSX' }).click();
    // ✅
    await expect(page.getByRole('button', { name: 'Copied' }).first()).toBeVisible();
    // 📋
    const text = await page.evaluate(() => navigator.clipboard.readText());
    // 💻
    expect(text).toContain('<AbIcon name="home"');
  });

  // ⎋ Escape closes the phone drawer and returns to the cell
  test('escape closes the drawer', async ({ page }) => {
    // 📱
    await page.setViewportSize({ width: 390, height: 844 });
    // 🚪
    await openPage(page, '/icons?icon=home');
    // 🚪
    const dialog = page.getByRole('dialog', { name: 'Icon details' });
    // ⏳
    await expect(dialog).toBeVisible();
    // ⎋
    await page.keyboard.press('Escape');
    // 🚪
    await expect(dialog).toBeHidden();
    // 🎯
    await expect(page.locator('#icon-cell-home')).toBeFocused();
  });
});


test.describe('icons search 🔎', () => {
  // 🔎 a hit opens /icons?icon=
  test('search result opens the browser', async ({ page }) => {
    // 🚪
    await openPage(page, '/');
    // ⌨
    await page.keyboard.press('Control+K');
    // 💬
    const dialog = page.getByRole('dialog', { name: 'Search' });
    // 🔤
    await dialog.getByRole('combobox', { name: 'Search' }).fill('home');
    // 🔗 the icons row, not a docs page
    await dialog.locator('a[href*="/icons?icon=home"]').click();
    // 🔗
    await expect(page).toHaveURL(/\/icons\?icon=home/);
    // 🏠
    await expect(page.locator('#icon-cell-home')).toBeVisible();
  });
});


test.describe('icons locales 🌍', () => {
  // 🇫🇷 🇪🇸 🇷🇺 the heading is translated
  for (const [path, title] of [['/fr/icons', 'Icônes'], ['/es/icons', 'Iconos'], ['/ru/icons', 'Иконки']] as const) {
    // 🌍
    test(path, async ({ page }) => {
      // 🚪
      await openPage(page, path);
      // 🏷️
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    });
  }
});


test.describe('icons axe 🪓', () => {
  // 🪓 the aside open, then the drawer open
  test('no serious issues with the inspector open', async ({ page }) => {
    // 💻
    await page.setViewportSize({ width: 1280, height: 900 });
    // 🚪
    await openPage(page, '/icons?icon=home');
    // 🪓
    const wide = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    // 🚨
    expect(wide.violations.filter((item) => BLOCKING.has(item.impact ?? ''))).toEqual([]);
    // 📱
    await page.setViewportSize({ width: 390, height: 844 });
    // ⏳ the drawer
    await expect(page.getByRole('dialog', { name: 'Icon details' })).toBeVisible();
    // 🪓
    const narrow = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    // 🚨
    expect(narrow.violations.filter((item) => BLOCKING.has(item.impact ?? ''))).toEqual([]);
  });
});
