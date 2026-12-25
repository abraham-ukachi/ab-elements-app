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
* @name: Search drawer icon glyphs
* @file: search-icons.spec.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm exec playwright test tests/e2e/search-icons.spec.ts
*    -|>
*
* @since: 0.2.37
*/


// import the test runner 🎭
import { expect, test, type Page } from '@playwright/test';
// import the splash-skipping opener 🚪
import { openPage } from './layout-helpers.ts';
// import the path helper so screenshots land in one folder 📁
import { mkdirSync } from 'node:fs';
// import path joining 🧭
import { join } from 'node:path';


// 📁 where the light and dark shots are saved (the report lists these paths)
const ARTIFACTS = '/opt/cursor/artifacts';
// 📴 the slash through the wifi arcs — unique to the wifi_off module, not the word "offline"
const WIFI_OFF_STROKE = 'M3.2 4.8 L19.5 20.2';
// 🕘 the clock hands — unique to the history module
const HISTORY_STROKE = 'M12.8 8.1 V12.35 L15.4 14.2';
// 📱 the two widths the brief asks for
const WIDTHS = [390, 1280] as const;
// 🌗 both themes
const THEMES = ['light', 'dark'] as const;


/**
 * `paintTheme` 🌗
 *
 * The docs shell's theme engine starts on light (`useAbThemeMode('light')`), so a dark OS scheme
 * does not paint the page. This clicks the control that is on screen at this width.
 *
 * @param { Page } page - the Playwright page
 * @param { 'light' | 'dark' } theme - the theme the shots should show
 * @param { number } width - the viewport width (the control changes under 768)
 * @returns { Promise<void> }
 */
async function paintTheme(page: Page, theme: 'light' | 'dark', width: number): Promise<void> {
  // 🌙 only dark needs a click; light is the shell default
  if (theme === 'dark') {
    // 📱 under 768 the theme control is the mobile header button
    if (width < 768) {
      // 🔘 "Switch to dark theme"
      await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    } else {
      // 💊 the segmented pill in the bar
      await page.getByRole('radio', { name: 'Dark', exact: true }).click();
    }
  }
  // 🎨 the no-flash attribute the CSS actually reads
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
}


// 🗂️ make the artifact folder before any shot
test.beforeAll(() => {
  // 📁 create it (no error if it is already there)
  mkdirSync(ARTIFACTS, { recursive: true });
});


// 🔁 one pair of checks per width and theme
for (const width of WIDTHS) {
  // 🌗 light, then dark
  for (const theme of THEMES) {
    // 🏷️ group name shows up in the Playwright report
    test.describe(`search glyphs ${width} ${theme}`, () => {
      // 📐 this group's viewport and color scheme
      // 🚫 block the worker so the offline panel test is an uncached miss
      test.use({ viewport: { width, height: width === 390 ? 844 : 800 }, colorScheme: theme, serviceWorkers: 'block' });

      // 📴 the offline panel paints the wifi_off SVG, not a font ligature
      test('offline panel renders the wifi_off SVG', async ({ page }) => {
        // 🌗 the OS scheme (System is the default theme, so this is what gets painted)
        await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
        // 🔌 the page itself must load, so only the browser's onLine flag is false
        await page.addInitScript(() => {
          // 📴 0.2.42 still fetches; a miss while offline paints this panel
          Object.defineProperty(Navigator.prototype, 'onLine', { configurable: true, get: () => false });
        });
        // 🚫 the search snapshot never arrives
        await page.route('**/api/search/**', (route) => route.abort('internetdisconnected'));
        // 🚪 Home, splash already dismissed
        await openPage(page, '/');
        // 🌗 light is the shell default; dark is a click
        await paintTheme(page, theme, width);
        // ⌨ the one shell hotkey
        await page.keyboard.press('Control+K');
        // 💬 the sheet
        const dialog = page.getByRole('dialog', { name: 'Search' });
        // ⏳ it opened
        await expect(dialog).toBeVisible();
        // 🔤 a query, so the drawer asks the (offline) index
        await dialog.getByRole('combobox', { name: 'Search' }).fill('button');
        // 📴 the panel
        const panel = dialog.locator('[data-ab-part="search-offline"]');
        // ⏳ the offline copy
        await expect(panel).toBeVisible();
        // 🔣 the glyph AbIcon registered from ab-nextjs-icons
        const glyph = panel.locator('[data-icon="wifi_off"]');
        // 🖼️ it is the SVG path, not the Material font fallback
        await expect(glyph).toHaveCount(1);
        // 🚫 no font fallback attribute
        await expect(glyph).not.toHaveAttribute('data-ab-icon-fallback', 'font');
        // 🖍️ the slash stroke from wifi_off.ts
        await expect(glyph.locator('svg')).toHaveCount(1);
        // 🖍️ the name AbIcon stamps on the registered glyph
        await expect(glyph).toHaveAttribute('data-icon', 'wifi_off');
        // 🖍️ the path lives in the injected markup
        const markup = await glyph.innerHTML();
        // 🖍️ the slash
        expect(markup).toContain(WIFI_OFF_STROKE);
        // 📸 the panel, light or dark, at this width
        await panel.screenshot({ path: join(ARTIFACTS, `search-offline-${theme}-${width}.png`) });
      });

      // 🕘 a remembered query paints the history SVG on its row
      test('recent rows render the history SVG', async ({ page }) => {
        // 🌗 the OS scheme (System is the default theme, so this is what gets painted)
        await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
        // 🕘 one remembered query, written before the app reads localStorage
        await page.addInitScript(() => {
          // 🗄️ the key AbSearchDrawer reads
          localStorage.setItem('ab:search:recent', JSON.stringify(['layout']));
        });
        // 🚪 Home
        await openPage(page, '/');
        // 🌗 light is the shell default; dark is a click
        await paintTheme(page, theme, width);
        // ⌨ open the sheet before any typing, so the recent list is what shows
        await page.keyboard.press('Control+K');
        // 💬 the sheet
        const dialog = page.getByRole('dialog', { name: 'Search' });
        // ⏳ it opened
        await expect(dialog).toBeVisible();
        // 🔣 the history glyph on the remembered row
        const glyph = dialog.locator('[data-icon="history"]');
        // 🖼️ exactly the one recent row
        await expect(glyph).toHaveCount(1);
        // 🚫 not the font ligature
        await expect(glyph).not.toHaveAttribute('data-ab-icon-fallback', 'font');
        // 🖍️ the clock svg
        await expect(glyph.locator('svg')).toHaveCount(1);
        // 🖍️ the clock hands from history.ts
        expect(await glyph.innerHTML()).toContain(HISTORY_STROKE);
        // 📸 the sheet, so the row is in the frame
        await dialog.screenshot({ path: join(ARTIFACTS, `search-recent-${theme}-${width}.png`) });
      });
    });
  }
}
