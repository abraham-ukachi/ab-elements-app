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
* @name: Open overlay axe e2e
* @file: tests/e2e/overlay-a11y.spec.ts
* @type: TypeScript (Playwright)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm exec playwright test tests/e2e/overlay-a11y.spec.ts
*    -|>
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🪓 Open overlays (0.2.39): one test per locale, theme and width, so the browser
//    starts once per cell and then opens every overlay that exists at that width.
//    390 search · Settings · nav · icon drawer
//    768 search · outline drawer · icon drawer
//    1180 / 1920 search · profile Settings · icon aside
//    Serious and critical axe violations fail. Moderate and minor are recorded.

// import the test runner & expect from `@playwright/test` 🎭
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
// import axe for Playwright 🪓
import AxeBuilder from '@axe-core/playwright';
// import the layout helpers 🧰
import { openPage, swipe } from './layout-helpers';


// 🏷️ the WCAG rule sets we hold the app to (2.2 AA)
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
// 🚨 impacts that fail the cell
const BLOCKING = new Set(['serious', 'critical']);
// 🌍 the four locales. English has no prefix.
const LOCALES = [
  { code: 'en', prefix: '' },
  { code: 'fr', prefix: '/fr' },
  { code: 'es', prefix: '/es' },
  { code: 'ru', prefix: '/ru' },
] as const;
// 📐 the matrix widths, with a tall enough frame for the open drawer
const WIDTHS = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1180, height: 800 },
  { width: 1920, height: 1080 },
] as const;


/**
 * `localePath` 🌍 - prefix a path for `fr` / `es` / `ru`
 *
 * @param { string } prefix - `''` or `/fr`
 * @param { string } path - a locale-free path
 * @returns { string }
 */
function localePath(prefix: string, path: string): string {
  if (path === '/') return prefix || '/'; // 🏠
  return `${prefix}${path}`;
}


/**
 * `axeOpen` 🪓 - analyse the open page and fail on serious / critical issues
 *
 * Moderate and minor issues are annotations, so the log names them without failing the cell.
 *
 * @param { Page } page - the Playwright page
 * @param { string } label - which overlay this pass is
 * @returns { Promise<void> }
 */
async function axeOpen(page: Page, label: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze(); // 🪓
  const blocking = violations.filter((item) => BLOCKING.has(item.impact ?? ''));
  const notes = violations.filter((item) => item.impact === 'moderate' || item.impact === 'minor');
  // 📝 keep the lesser issues on the test, visible in the reporter
  for (const item of notes) {
    const description = `${label}: ${item.id} (${item.nodes.length}) ${item.impact}`;
    test.info().annotations.push({ type: item.impact ?? 'note', description }); // 📝
    console.log(`axe ${description}`); // 📝 the list reporter keeps this line
  }
  expect(blocking.map((item) => `${item.id} (${item.nodes.length})`), label).toEqual([]);
}


/**
 * `closeTop` ⎋ - Escape until no dialog is left (a query-less search closes on one press)
 *
 * @param { Page } page - the Playwright page
 * @returns { Promise<void> }
 */
async function closeTop(page: Page): Promise<void> {
  for (let i = 0; i < 4; i++) {
    if ((await page.getByRole('dialog').count()) === 0) return; // ✅
    await page.keyboard.press('Escape'); // ⎋
    await page.waitForTimeout(250); // 🎞️
  }
}


for (const scheme of ['light', 'dark'] as const) {
  test.describe(`open overlays · ${scheme} 🌗`, () => {
    test.use({ colorScheme: scheme });

    for (const locale of LOCALES) {
      for (const viewport of WIDTHS) {
        test(`${locale.code} ${viewport.width}px`, async ({ page }) => {
          test.setTimeout(90_000); // ⏱️ four overlays, one browser
          await page.setViewportSize(viewport); // 📐
          await openPage(page, localePath(locale.prefix, '/')); // 🏠

          // 🔎 search, every width
          await page.keyboard.press('Control+K'); // ⌃K
          await expect(page.getByRole('dialog').last()).toBeVisible();
          await axeOpen(page, 'search');
          await closeTop(page);

          if (viewport.width < 768) {
            // 🌍 the globe opens Settings
            await page.locator('[data-ab-part="mobile-header-language"]').click();
            await expect(page.getByRole('dialog')).toBeVisible();
            await axeOpen(page, 'settings');
            await closeTop(page);
            // ⬅️ the left drawer
            await swipe(page, 4, 220, 420);
            await expect(page.getByRole('dialog')).toBeVisible();
            await axeOpen(page, 'nav');
            await closeTop(page);
          } else if (viewport.width < 1180) {
            // 📑 the outline drawer (the aside is not a column yet)
            const toggle = page.locator('button[aria-controls="ab-toc-drawer"]:visible');
            await toggle.click();
            await expect(page.getByRole('dialog')).toBeVisible();
            await axeOpen(page, 'toc');
            await closeTop(page);
          } else {
            // 👤 the sidebar profile opens Settings
            await page.locator('[data-ab-part="sidebar-profile"]').click();
            await expect(page.getByRole('dialog')).toBeVisible();
            await axeOpen(page, 'settings');
            await closeTop(page);
          }

          // 🔣 the icon inspector: a drawer below 1180, the aside from 1180
          await openPage(page, localePath(locale.prefix, '/icons?icon=home'));
          if (viewport.width < 1180) await expect(page.getByRole('dialog')).toBeVisible();
          await axeOpen(page, 'icons');
        });
      }
    }
  });
}
