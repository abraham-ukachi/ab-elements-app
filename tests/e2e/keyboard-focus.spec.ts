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
* @name: Keyboard and focus e2e
* @file: tests/e2e/keyboard-focus.spec.ts
* @type: TypeScript (Playwright)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm exec playwright test tests/e2e/keyboard-focus.spec.ts
*    -|>
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// ⌨️ Keyboard and focus (0.2.39):
//   ⎋ a query in search clears on the first Escape and the drawer closes on the second;
//   🥞 search stacks on nav, Settings and the icon detail drawer, and Escape peels the top one;
//   🎯 a `#hash` result focuses that heading, and the other closers return to their opener;
//   👀 Tab across Home, docs, icons and the changelog never leaves focus fully covered.

// import the test runner & expect from `@playwright/test` 🎭
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
// import the layout helpers 🧰
import { openPage, swipe } from './layout-helpers';


// 📄 the four routes whose focused controls must stay in view
const FOCUS_ROUTES = ['/', '/docs/installation', '/icons', '/changelog'] as const;


/**
 * `dialogByName` 🗄️ - the open dialog whose label contains `name`
 *
 * @param { Page } page - the Playwright page
 * @param { string } name - accessible name fragment (`Search`, `Settings`, `home`)
 * @returns { import('@playwright/test').Locator }
 */
function dialogByName(page: Page, name: string) {
  return page.getByRole('dialog', { name });
}


/**
 * `focusLabel` 🎯 - where keyboard focus sits: `BODY`, a dialog name, or the control
 *
 * @param { Page } page - the Playwright page
 * @returns { Promise<string> }
 */
async function focusLabel(page: Page): Promise<string> {
  return page.evaluate(() => {
    const el = document.activeElement;
    // 🧍 nothing, or the page itself
    if (!(el instanceof HTMLElement) || el === document.body) return 'BODY';
    // 🗄️ a dialog owns the focus when the active node is inside one
    const dialog = el.closest('[role="dialog"]');
    if (dialog) {
      const by = dialog.getAttribute('aria-labelledby');
      const heading = by ? document.getElementById(by)?.textContent : '';
      return (dialog.getAttribute('aria-label') || heading || 'dialog').replace(/\s+/g, ' ').trim();
    }
    // 🔘 the control's own name
    return (el.getAttribute('aria-label') || el.id || el.tagName).replace(/\s+/g, ' ').trim();
  });
}


/**
 * `openSearch` 🔎 - Ctrl+K, then the search dialog
 *
 * @param { Page } page - the Playwright page
 * @returns { Promise<import('@playwright/test').Locator> }
 */
async function openSearch(page: Page) {
  await page.keyboard.press('Control+K'); // ⌃K
  const dialog = dialogByName(page, 'Search');
  await expect(dialog).toBeVisible();
  return dialog;
}


test.describe('search Escape ⌨️', () => {
  // ⎋ desktop: the field is empty after the first Escape, gone after the second
  test('Ctrl+K clears a query before it closes', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 }); // 💻
    await openPage(page, '/'); // 🏠
    const dialog = await openSearch(page); // 🔎
    const box = dialog.getByRole('combobox');
    await box.fill('button'); // 🔤
    await page.keyboard.press('Escape'); // ⎋ clear
    await expect(box).toHaveValue('');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape'); // ⎋ close
    await expect(dialog).toBeHidden();
    // ↩️ hotkey had no field opener, so focus falls back to the brand, not the page
    expect(await focusLabel(page)).not.toBe('BODY');
  });

  // 📱 the Search tab is the opener, so the second Escape returns there
  test('the phone Search tab clears, then closes, then is focused', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 }); // 📱
    await openPage(page, '/'); // 🏠
    const tab = page.locator('[data-ab-part="bottomBar"] button').filter({ hasText: 'Search' });
    await tab.click(); // 🔎
    const dialog = dialogByName(page, 'Search');
    await expect(dialog).toBeVisible();
    const box = dialog.getByRole('combobox');
    await box.fill('ab'); // 🔤
    await page.keyboard.press('Escape'); // ⎋ clear
    await expect(box).toHaveValue('');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape'); // ⎋ close
    await expect(dialog).toBeHidden();
    await expect(tab).toBeFocused(); // ↩️
  });
});


test.describe('stacked Escape 🥞', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  // ⬅️ nav stays open under search. Focus comes back inside it, then to the logo.
  test('search over the left nav', async ({ page }) => {
    await openPage(page, '/'); // 🏠
    await swipe(page, 4, 220, 420); // 👈
    const nav = dialogByName(page, 'Site navigation');
    await expect(nav).toBeVisible();
    const search = await openSearch(page); // 🔎 on top
    await expect(nav).toBeVisible();
    const box = search.getByRole('combobox');
    await box.fill('layout'); // 🔤
    await page.keyboard.press('Escape'); // ⎋ clear, both stay
    await expect(box).toHaveValue('');
    await expect(search).toBeVisible();
    await expect(nav).toBeVisible();
    await page.keyboard.press('Escape'); // ⎋ search only
    await expect(search).toBeHidden();
    await expect(nav).toBeVisible();
    expect(await focusLabel(page)).toContain('Site navigation'); // ↩️ inside the drawer
    await page.keyboard.press('Escape'); // ⎋ nav
    await expect(nav).toBeHidden();
    expect(await focusLabel(page)).not.toBe('BODY'); // ↩️ the logo, not the page
  });

  // 🌍 Settings stays open under search. The next Escape returns inside Settings.
  test('search over Settings', async ({ page }) => {
    await openPage(page, '/'); // 🏠
    const globe = page.locator('[data-ab-part="mobile-header-language"]');
    await globe.click(); // 🌍
    const settings = dialogByName(page, 'Settings');
    await expect(settings).toBeVisible();
    const search = await openSearch(page); // 🔎
    await expect(settings).toBeVisible();
    const box = search.getByRole('combobox');
    await box.fill('theme'); // 🔤
    await page.keyboard.press('Escape'); // ⎋ clear
    await expect(box).toHaveValue('');
    await expect(search).toBeVisible();
    await expect(settings).toBeVisible();
    await page.keyboard.press('Escape'); // ⎋ search
    await expect(search).toBeHidden();
    await expect(settings).toBeVisible();
    expect(await focusLabel(page)).toContain('Settings'); // ↩️
    await page.keyboard.press('Escape'); // ⎋ settings
    await expect(settings).toBeHidden();
    await expect(globe).toBeFocused(); // ↩️
  });

  // 🔣 the icon detail drawer stays open under search, then focus returns to its cell
  test('search over the icon detail drawer', async ({ page }) => {
    await openPage(page, '/icons?icon=home'); // 🔣
    const icon = dialogByName(page, 'home');
    await expect(icon).toBeVisible();
    const search = await openSearch(page); // 🔎
    await expect(icon).toBeVisible();
    const box = search.getByRole('combobox');
    await box.fill('bolt'); // 🔤
    await page.keyboard.press('Escape'); // ⎋ clear
    await expect(box).toHaveValue('');
    await expect(search).toBeVisible();
    await expect(icon).toBeVisible();
    await page.keyboard.press('Escape'); // ⎋ search
    await expect(search).toBeHidden();
    await expect(icon).toBeVisible();
    expect(await focusLabel(page)).toContain('home'); // ↩️ the detail drawer
    await page.keyboard.press('Escape'); // ⎋ detail
    await expect(icon).toBeHidden();
    await expect(page.locator('#icon-cell-home')).toBeFocused(); // 🎯 the cell
  });
});


test.describe('exact focus return 🎯', () => {
  // #️⃣ a hash result focuses the heading, not the page
  test('a #hash search result focuses the heading', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 }); // 💻
    await openPage(page, '/docs/installation'); // 📚
    const dialog = await openSearch(page); // 🔎
    await dialog.getByRole('combobox').fill('requirements'); // 🔤
    const link = dialog.locator('a[href*="#requirements"]').first();
    await expect(link).toBeVisible(); // ⏳ the index
    await link.click(); // 🔗
    await expect(page).toHaveURL(/#requirements/);
    // 🎯 the heading, after the pane scroll settles
    await expect.poll(() => page.evaluate(() => document.activeElement?.id ?? '')).toBe('requirements');
    expect(await focusLabel(page)).not.toBe('BODY');
  });

  // 🔗 a result without a hash still leaves focus on a control, not the page
  test('a page result does not leave focus on body', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 }); // 📱
    await openPage(page, '/'); // 🏠
    const tab = page.locator('[data-ab-part="bottomBar"] button').filter({ hasText: 'Search' });
    await tab.click(); // 🔎 the tab is the opener
    const dialog = dialogByName(page, 'Search');
    await dialog.getByRole('combobox').fill('installation'); // 🔤
    await expect(dialog.locator('a[href]').first()).toBeVisible(); // ⏳ the index
    // 🔗 a page row, not a `#section` row (those focus the heading instead)
    const plain = await dialog.locator('a[href]').evaluateAll((els) => {
      const hrefs = els.map((el) => el.getAttribute('href') || '');
      return hrefs.find((href) => href.length > 0 && !href.includes('#')) || '';
    });
    expect(plain).not.toBe('');
    await dialog.locator(`a[href="${plain}"]`).first().click(); // 🔗 focus returns to the opener
    await expect(page).toHaveURL(new RegExp(`${plain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
    await expect.poll(() => focusLabel(page)).not.toBe('BODY');
  });

  // 🗂️ the Icons group keeps focus when it opens and closes
  test('the Icons sidebar group keeps focus', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 }); // 💻
    await openPage(page, '/'); // 🏠
    const group = page.locator('[data-ab-part="sidebar"]').getByRole('button', { name: /^Icons\b/ });
    await group.click(); // 📂
    await expect(group).toBeFocused();
    await expect(group).toHaveAttribute('aria-expanded', 'true');
    await group.click(); // 📁
    await expect(group).toBeFocused();
    await expect(group).toHaveAttribute('aria-expanded', 'false');
  });

  // ⬅️ the same group inside the phone drawer, then Escape leaves the page
  test('the left drawer returns focus when it closes', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 }); // 📱
    await openPage(page, '/'); // 🏠
    await swipe(page, 4, 220, 420); // 👈
    const nav = dialogByName(page, 'Site navigation');
    await expect(nav).toBeVisible();
    const group = nav.getByRole('button', { name: /^Icons\b/ });
    await group.click(); // 📂 focus stays on the group
    await expect(group).toBeFocused();
    await page.keyboard.press('Escape'); // ⎋
    await expect(nav).toBeHidden();
    expect(await focusLabel(page)).not.toBe('BODY'); // ↩️
  });
});


test.describe('focus is not fully covered 👀', () => {
  // 🌗 both themes, the four routes, phone and laptop
  for (const scheme of ['light', 'dark'] as const) {
    test.describe(scheme, () => {
      test.use({ colorScheme: scheme });

      for (const path of FOCUS_ROUTES) {
        test(path, async ({ page }) => {
          for (const viewport of [{ width: 390, height: 844 }, { width: 1180, height: 800 }] as const) {
            await page.setViewportSize(viewport); // 📐
            await openPage(page, path); // 🚪
            // ⌨️ walk the first controls. A 1px skip link is allowed; anything real must be hit-testable.
            for (let i = 0; i < 18; i++) {
              await page.keyboard.press('Tab'); // ⇥
              const covered = await page.evaluate(() => {
                const el = document.activeElement;
                if (!(el instanceof HTMLElement) || el === document.body) return null; // 🧍
                const r = el.getBoundingClientRect();
                // 🙈 the skip link is a 1px box until its focus style runs
                if (r.width < 8 || r.height < 8) return null;
                let hits = 0;
                let inView = 0;
                for (let gy = 0; gy < 3; gy++) {
                  for (let gx = 0; gx < 3; gx++) {
                    const x = r.left + (r.width * (gx + 0.5)) / 3;
                    const y = r.top + (r.height * (gy + 0.5)) / 3;
                    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
                    inView += 1;
                    const hit = document.elementFromPoint(x, y);
                    if (hit && (hit === el || el.contains(hit) || hit.contains(el))) hits += 1;
                  }
                }
                if (inView === 0 || hits === 0) {
                  const name = (el.getAttribute('aria-label') || el.id || el.tagName).replace(/\s+/g, ' ').trim();
                  return name.slice(0, 60); // 🙈 fully covered, or scrolled out of the viewport
                }
                return null;
              });
              expect(covered, `${path} ${viewport.width}px Tab ${i + 1} ${scheme}`).toBeNull();
            }
          }
        });
      }
    });
  }
});
