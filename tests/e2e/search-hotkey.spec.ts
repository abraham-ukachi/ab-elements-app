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
* @name: abElements Search Hotkey - e2e
* @file: tests/e2e/search-hotkey.spec.ts
* @type: TypeScript (Playwright)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm build && pnpm test:e2e tests/e2e/search-hotkey.spec.ts
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// ⌨️ components 0.8.0 is platform-strict: ⌘K (Meta) on Apple, Ctrl+K everywhere else.
//    The other modifier does not open search. The docs shell listens once (`allowInInputs: true`),
//    including while a text field is focused. A bare key and Shift added to the combo do not.
//    The bar fields pass `hotkey={false}` (no cap, no second listener). The 404 field shows the cap
//    (`shortcut`) and does not listen (`hotkey={false}`), so one press opens search once.
//    The Welcome is outside the shell, so the same keys do nothing there.
//    These tests cover both platforms: the CI browser is non-Apple, and one block spoofs macOS.

// import the test helpers and the page type from `@playwright/test` 🎭
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
// import the shared opener (Splash already seen, fonts ready) 🧰
import { openPage } from './layout-helpers';


// 🗄️ the search drawer (English title; other locales pass their own)
const searchDialog = (page: Page, name = 'Search') => page.getByRole('dialog', { name });

// 🧱 one focused field, appended for this press and removed afterwards ✍️
type Probe = 'input' | 'textarea' | 'select' | 'contenteditable' | 'textbox' | 'checkbox';

/**
 * `focusProbe` - put a real field on the page and focus it 🎯
 *
 * The closed shell has no text field of its own (the search box mounts with the drawer), so the
 * shortcut is pressed on a field we add. The listener is on `window` and reads the event target.
 *
 * @param { Page } page - the Playwright page
 * @param { Probe } kind - which editable (or not) element to focus
 * @returns { Promise<import('@playwright/test').Locator> }
 */
async function focusProbe(page: Page, kind: Probe) {
  // 🧱 create it in the page, then let Playwright focus the same node
  await page.evaluate((probe) => {
    document.getElementById('hotkey-probe')?.remove(); // 🧹 one probe at a time
    const el = probe === 'textarea'
      ? document.createElement('textarea')
      : probe === 'select'
        ? document.createElement('select')
        : document.createElement(probe === 'input' || probe === 'checkbox' ? 'input' : 'div');
    el.id = 'hotkey-probe'; // 🆔
    if (probe === 'checkbox' && el instanceof HTMLInputElement) el.type = 'checkbox'; // ☑️ not text
    if (probe === 'contenteditable') el.setAttribute('contenteditable', 'true'); // ✏️
    if (probe === 'textbox') { el.setAttribute('role', 'textbox'); el.tabIndex = 0; } // ♿
    if (el instanceof HTMLSelectElement) el.append(new Option('a')); // 📋 a select needs an option to focus cleanly
    el.setAttribute('aria-label', 'Hotkey probe'); // 🏷️
    document.body.append(el); // 📌
  }, kind);
  // 🎯 focus, so the key event's target is the field
  const probe = page.locator('#hotkey-probe');
  await probe.focus();
  return probe;
}

/**
 * `closeSearch` - Escape, and wait until the drawer is gone 🚪
 *
 * @param { Page } page - the Playwright page
 * @param { string } name - the dialog's accessible name
 * @returns { Promise<void> }
 */
async function closeSearch(page: Page, name = 'Search') {
  await page.keyboard.press('Escape'); // ⎋
  await expect(searchDialog(page, name)).toBeHidden(); // 🚪
}

/**
 * `spoofApple` - make hooks read this browser as macOS, before the next navigation 🍎
 *
 * `isAbApplePlatform` prefers `navigator.userAgentData.platform`, then `platform`.
 * The CI browser is Linux, so Meta+K is only `mod+k` after this spoof. Call it before `openPage`.
 *
 * @param { Page } page - the Playwright page
 * @returns { Promise<void> }
 */
async function spoofApple(page: Page): Promise<void> {
  // 🍎 both hints, so a Chromium `userAgentData.platform` of "Linux" cannot win
  await page.addInitScript(() => {
    const hints = { platform: 'macOS', mobile: false, brands: [] }; // 🍎
    Object.defineProperty(Navigator.prototype, 'userAgentData', { configurable: true, get: () => hints }); // 🆕
    Object.defineProperty(Navigator.prototype, 'platform', { configurable: true, get: () => 'MacIntel' }); // 🖥️
  });
}


test.describe('search shortcut inside fields ⌨️', () => {
  test('Ctrl+K opens search from a text field and leaves what was typed', async ({ page }) => {
    await openPage(page, '/'); // 🏠 the shell, whose bar fields do not listen themselves
    const probe = await focusProbe(page, 'input');
    await probe.fill('theme'); // 🔤
    await probe.press('Control+K'); // ⌃K
    await expect(searchDialog(page)).toBeVisible(); // 🗄️
    await expect(probe).toHaveValue('theme'); // ✍️ the combo did not type a "k"
  });

  test('Ctrl+K opens search from a textarea, a select, contenteditable and a textbox', async ({ page }) => {
    await openPage(page, '/docs/installation'); // 📚 another shell page
    for (const kind of ['textarea', 'select', 'contenteditable', 'textbox'] as const) {
      const probe = await focusProbe(page, kind); // 🎯
      await probe.press('Control+K'); // ⌃K
      await expect(searchDialog(page)).toBeVisible(); // 🗄️
      await closeSearch(page); // ⎋ ready for the next field
    }
  });

  test('a bare key, Ctrl+Shift+K and Meta+K do not open search from an input', async ({ page }) => {
    await openPage(page, '/'); // 🏠 Linux / the CI browser: `mod` is Ctrl, not Meta
    const probe = await focusProbe(page, 'input');
    await probe.press('k'); // 🔤 a character, not a shortcut
    await expect(searchDialog(page)).toBeHidden();
    await expect(probe).toHaveValue('k'); // ✍️ it was typed
    await probe.press('Control+Shift+K'); // ⇧ a different combo
    await expect(searchDialog(page)).toBeHidden();
    await probe.press('Meta+K'); // ⌘ not `mod+k` on this platform
    await expect(searchDialog(page)).toBeHidden();
  });

  test('Ctrl+K inside the search box keeps the query and the drawer', async ({ page }) => {
    await openPage(page, '/'); // 🏠
    const probe = await focusProbe(page, 'input');
    await probe.press('Control+K'); // ⌃K opens it; focus moves to the drawer's field
    const box = searchDialog(page).getByRole('combobox'); // 🔎 the real search input (type="search")
    await box.fill('layout'); // 🔤
    await box.press('Control+K'); // ⌃K again, now from inside the field
    await expect(searchDialog(page)).toBeVisible(); // 🗄️ still open
    await expect(box).toHaveValue('layout'); // ✍️ the letters stay
  });

  test('a checkbox still opens search (it is not a text field)', async ({ page }) => {
    await openPage(page, '/'); // 🏠
    const probe = await focusProbe(page, 'checkbox');
    await probe.press('Control+K'); // ⌃K
    await expect(searchDialog(page)).toBeVisible(); // 🗄️
  });
});


test.describe('the same shortcut on other screens 🌍', () => {
  test('Ctrl+K from an input opens the French search drawer', async ({ page }) => {
    await openPage(page, '/fr'); // 🇫🇷 the shell, in French
    const probe = await focusProbe(page, 'input');
    await probe.fill('bouton'); // 🔤
    await probe.press('Control+K'); // ⌃K
    await expect(searchDialog(page, 'Rechercher')).toBeVisible(); // 🗄️
    await expect(probe).toHaveValue('bouton'); // ✍️
  });

  test('the 404 still opens search from an input, and the field keeps its Ctrl cap', async ({ page }) => {
    await openPage(page, '/nope'); // 🤷🏽‍♂️ the shell, plus the field that shows the cap
    const field = page.locator('#main').getByRole('button', { name: /Search docs/ });
    await expect(field.locator('kbd')).toBeVisible(); // ⌨️ the mock's key cap
    await expect(field.locator('kbd')).toContainText('Ctrl'); // 🪟 this platform's cap, not ⌘
    // ♿ one pair. The old trigger announced "Meta+K Control+K" on every platform.
    await expect(field).toHaveAttribute('aria-keyshortcuts', 'Control+K');
    const probe = await focusProbe(page, 'input');
    await probe.fill('hooks'); // 🔤
    await probe.press('Control+K'); // ⌃K the shell's one listener
    await expect(searchDialog(page)).toBeVisible(); // 🗄️ once
    await expect(probe).toHaveValue('hooks'); // ✍️
  });

  test('the Welcome does not bind the shortcut', async ({ page }) => {
    await openPage(page, '/welcome'); // 🚪 outside the docs shell
    const probe = await focusProbe(page, 'input');
    await probe.press('Control+K'); // ⌃K
    await expect(searchDialog(page)).toHaveCount(0); // 🙅 no search drawer here
  });
});


test.describe('the same shortcut on Apple 🍎', () => {
  test('⌘K opens search from a text field, and Ctrl+K does not', async ({ page }) => {
    await spoofApple(page); // 🍎 before navigation, so the listener binds Meta
    await openPage(page, '/'); // 🏠
    const probe = await focusProbe(page, 'input');
    await probe.fill('theme'); // 🔤
    await probe.press('Control+K'); // ⌃ not `mod+k` on Apple
    await expect(searchDialog(page)).toBeHidden(); // 🙅
    await probe.press('Meta+K'); // ⌘ the one handler
    await expect(searchDialog(page)).toBeVisible(); // 🗄️ once
    await expect(probe).toHaveValue('theme'); // ✍️ the combo did not type a "k"
  });

  test('the 404 cap is ⌘K, and one ⌘K opens search once', async ({ page }) => {
    await spoofApple(page); // 🍎
    await openPage(page, '/nope'); // 🤷🏽‍♂️
    const field = page.locator('#main').getByRole('button', { name: /Search docs/ });
    await expect(field.locator('kbd')).toContainText('⌘'); // 👀 the cap, without a second listener
    await expect(field).toHaveAttribute('aria-keyshortcuts', 'Meta+K'); // ♿ this platform only
    const probe = await focusProbe(page, 'input');
    await probe.press('Meta+K'); // ⌘
    await expect(searchDialog(page)).toBeVisible(); // 🗄️
    await probe.press('Meta+K'); // ⌘ again, still one drawer
    await expect(searchDialog(page)).toHaveCount(1); // 1️⃣ not a second dialog
  });
});
