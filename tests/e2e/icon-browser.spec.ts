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
import { openPage, swipe } from './layout-helpers.ts';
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
          await expect(page.getByRole('complementary', { name: 'home' })).toBeVisible();
          // 🚪
          await expect(page.getByRole('dialog')).toHaveCount(0);
        } else {
          // 🚪 the right drawer, named by the icon
          await expect(page.getByRole('dialog', { name: 'home' })).toBeVisible();
        }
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
    await page.getByRole('radio', { name: /Filled/ }).click();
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
    const dialog = page.getByRole('dialog', { name: 'home' });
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
    await expect(page.getByRole('dialog', { name: 'home' })).toBeVisible();
    // 🪓
    const narrow = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    // 🚨
    expect(narrow.violations.filter((item) => BLOCKING.has(item.impact ?? ''))).toEqual([]);
  });
});


test.describe('icons design 🎨', () => {
  // 📏 the weight label sits with the slider, and the search glyph sits on the field
  test('labels sit with their controls', async ({ page }) => {
    // 💻
    await page.setViewportSize({ width: 1280, height: 900 });
    // 🚪
    await openPage(page, '/icons?icon=bolt');
    // 🏷️
    const title = await page.getByRole('heading', { level: 1, name: 'Icons' }).boundingBox();
    // 📏
    const labelBox = await page.locator('label', { hasText: 'Weight' }).boundingBox();
    // 📏
    const sliderBox = await page.getByRole('slider', { name: 'Weight' }).boundingBox();
    // 📌 the label is below the title, not stuck above it
    expect(labelBox!.y).toBeGreaterThan((title?.y ?? 0) + (title?.height ?? 0) - 4);
    // 📏 the label and the track share the weight group
    const group = await page.locator('[data-ab-part="icon-weight"]').boundingBox();
    expect(labelBox!.y).toBeGreaterThanOrEqual((group?.y ?? 0) - 2);
    expect(labelBox!.y).toBeLessThan((group?.y ?? 0) + (group?.height ?? 0));
    expect(sliderBox!.y).toBeLessThan((group?.y ?? 0) + (group?.height ?? 0));
    // 🔎 the caption is clipped, not display:none. The name still comes from the label.
    const filterLabel = page.locator('label[for="icon-filter"]');
    await expect(page.getByRole('textbox', { name: 'Filter icons' })).toBeVisible();
    expect(await filterLabel.evaluate((el) => getComputedStyle(el).display)).not.toBe('none');
    const field = await page.locator('#icon-filter').boundingBox();
    // 🔎 the search glyph lines up with the text box
    const glyphBox = await page.locator('[data-ab-part="icon-search"]').boundingBox();
    const glyphMid = (glyphBox?.y ?? 0) + (glyphBox?.height ?? 0) / 2;
    const fieldMid = (field?.y ?? 0) + (field?.height ?? 0) / 2;
    expect(Math.abs(glyphMid - fieldMid)).toBeLessThan(14);
  });

  // 📱 the toolbar stacks, and the filter box stays short
  test('toolbar stacks at 390 and stays one row at 1920', async ({ page }) => {
    // 📱
    await page.setViewportSize({ width: 390, height: 844 });
    // 🚪
    await openPage(page, '/icons');
    // 📐
    const filter = await page.locator('[data-ab-part="icon-filter"]').boundingBox();
    const variant = await page.locator('[data-ab-part="icon-variant"]').boundingBox();
    const weight = await page.locator('[data-ab-part="icon-weight"]').boundingBox();
    // 📏 the filter is the field, not a stretched column
    expect(filter!.height).toBeLessThan(160);
    // ⬇️ variant under the filter, weight under the variant
    expect(variant!.y).toBeGreaterThan(filter!.y + filter!.height - 4);
    expect(weight!.y).toBeGreaterThan(variant!.y + variant!.height - 4);
    // ↔️ each control is essentially the content width
    expect(variant!.width).toBeGreaterThan(300);
    expect(weight!.width).toBeGreaterThan(300);
    // 💻 one row
    await page.setViewportSize({ width: 1920, height: 1080 });
    const wideFilter = await page.locator('[data-ab-part="icon-filter"]').boundingBox();
    const wideVariant = await page.locator('[data-ab-part="icon-variant"]').boundingBox();
    const filterBottom = wideFilter!.y + wideFilter!.height;
    const variantBottom = wideVariant!.y + wideVariant!.height;
    expect(Math.abs(filterBottom - variantBottom)).toBeLessThan(20);
  });

  // ⬛ filled turns the weight off and the JSX drops weight
  test('filled disables weight and omits it from the JSX', async ({ page, context }) => {
    // 📋
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    // 💻
    await page.setViewportSize({ width: 1280, height: 900 });
    // 🚪 bolt has a filled drawing
    await openPage(page, '/icons?icon=bolt');
    // 🎚️
    await page.getByRole('radio', { name: /Filled/ }).click();
    // 🚫
    await expect(page.getByRole('slider', { name: 'Weight' })).toBeDisabled();
    // 📏
    await expect(page.locator('[data-ab-part="icon-weight"]')).toContainText('Outlined only');
    // 💻
    await page.getByRole('button', { name: 'Copy JSX' }).click();
    // 📋
    const text = await page.evaluate(() => navigator.clipboard.readText());
    // ⬛
    expect(text).toBe('<AbIcon name="bolt" variant="filled" />');
  });

  // ✅ one button at a time, and the live region says so
  test('copied state is one button and is announced', async ({ page, context }) => {
    // 📋
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    // 💻
    await page.setViewportSize({ width: 1280, height: 900 });
    // 🚪
    await openPage(page, '/icons?icon=bolt');
    // 💻
    await page.getByRole('button', { name: 'Copy JSX' }).click();
    // ✅
    await expect(page.getByRole('button', { name: 'Copied' })).toHaveCount(1);
    // ♿
    await expect(page.locator('[aria-live="polite"]').filter({ hasText: 'Copied' })).toBeVisible();
    // 📦 the first button steps down
    await page.getByRole('button', { name: 'Copy import' }).click();
    // ✅
    await expect(page.getByRole('button', { name: 'Copied' })).toHaveCount(1);
    // 💻
    await expect(page.getByRole('button', { name: 'Copy JSX' })).toBeVisible();
  });

  // 🫥 Clear filter keeps the selection
  test('empty state clears the filter and keeps the icon', async ({ page }) => {
    // 💻
    await page.setViewportSize({ width: 1280, height: 900 });
    // 🚪
    await openPage(page, '/icons?icon=bolt');
    // 🔤
    await page.getByLabel('Filter icons').fill('zzzz-no-such-icon');
    // 🫥
    await expect(page.locator('[data-ab-part="icon-empty"]')).toBeVisible();
    // ✕ the empty-state action, not the field's clear
    await page.locator('[data-ab-part="icon-empty"]').getByRole('button', { name: 'Clear filter' }).click();
    // 🔤
    await expect(page.getByLabel('Filter icons')).toHaveValue('');
    // 🎯
    await expect(page).toHaveURL(/icon=bolt/);
    await expect(page.locator('#icon-cell-bolt')).toHaveAttribute('aria-selected', 'true');
  });

  // 🔎 no visible caption. The name is the sentence-case aria-label, and the placeholder stays.
  test('the filter has a name and no visible caption', async ({ page }) => {
    // 📱 the shot where the caption used to paint
    await page.setViewportSize({ width: 390, height: 844 });
    // 🌗
    for (const theme of ['light', 'dark'] as const) {
      // 🚪
      await openPage(page, '/icons');
      // 🎨
      const current = await page.locator('html').getAttribute('data-theme');
      if (theme === 'dark' && current !== 'dark') await page.getByRole('button', { name: 'Switch to dark theme' }).click();
      if (theme === 'light' && current === 'dark') await page.getByRole('button', { name: 'Switch to light theme' }).click();
      await expect(page.locator(`html[data-theme="${theme}"]`)).toHaveCount(1);
      // ♿ the name is the visually hidden label, not an aria-label and not display:none
      const field = page.getByRole('textbox', { name: 'Filter icons' });
      await expect(field).toBeVisible();
      await expect(field).toHaveAttribute('placeholder', 'Filter by name, e.g. arrow');
      const hidden = await page.locator('label[for="icon-filter"]').evaluate((el) => {
        const style = getComputedStyle(el);
        return { display: style.display, position: style.position, clip: style.clipPath };
      });
      expect(hidden.display).not.toBe('none');
      expect(hidden.position).toBe('absolute');
      expect(hidden.clip).toContain('inset');
    }
  });

  // 🔎 the placeholder is 14px Inter in the solid faint ink. The typed query stays the input's own size.
  test('the filter placeholder is the faint 14px ink', async ({ page }) => {
    // 💡 sRGB contrast
    const parse = (value: string) => value.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const lin = (channel: number) => { const c = channel / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const lum = (rgb: number[]) => 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
    const ratioOf = (fg: number[], bg: number[]) => {
      const hi = Math.max(lum(fg), lum(bg));
      const lo = Math.min(lum(fg), lum(bg));
      return (hi + 0.05) / (lo + 0.05);
    };
    // 🎨
    const expectInk = async (theme: 'light' | 'dark') => {
      const current = await page.locator('html').getAttribute('data-theme');
      if (current !== theme) {
        const narrow = (page.viewportSize()?.width ?? 0) < 768;
        const name = theme === 'dark' ? (narrow ? 'Switch to dark theme' : 'Dark') : (narrow ? 'Switch to light theme' : 'Light');
        await page.getByRole(narrow ? 'button' : 'radio', { name }).click();
      }
      await expect(page.locator(`html[data-theme="${theme}"]`)).toHaveCount(1);
      await page.waitForTimeout(400);
      const sample = await page.locator('#icon-filter').evaluate((input) => {
        const field = getComputedStyle(input);
        const placeholder = getComputedStyle(input, '::placeholder');
        let node: Element | null = input;
        let background = 'rgba(0, 0, 0, 0)';
        while (node) {
          const painted = getComputedStyle(node).backgroundColor;
          if (painted && painted !== 'rgba(0, 0, 0, 0)' && painted !== 'transparent') { background = painted; break; }
          node = node.parentElement;
        }
        const icon = input.closest('[data-ab-part="icon-filter"]')?.querySelector('[data-ab-part="icon-search"] svg');
        const glyph = icon ? getComputedStyle(icon) : null;
        return {
          placeholder: { color: placeholder.color, size: placeholder.fontSize, weight: placeholder.fontWeight, spacing: placeholder.letterSpacing, family: placeholder.fontFamily },
          typed: { color: field.color, size: field.fontSize, weight: field.fontWeight },
          background,
          icon: glyph ? { color: glyph.color, width: glyph.width } : null,
        };
      });
      // 🎨 the solid ink, 14px, weight 400, Inter, normal tracking
      expect(sample.placeholder.color).toBe(theme === 'light' ? 'rgb(128, 112, 98)' : 'rgb(148, 133, 121)');
      expect(sample.placeholder.size).toBe('14px');
      expect(sample.placeholder.weight).toBe('400');
      expect(sample.placeholder.spacing).toBe('normal');
      expect(sample.placeholder.family.toLowerCase()).toContain('inter');
      // 🔤 the typed query is the text colour at 500, and it keeps the input's own size
      expect(sample.typed.weight).toBe('500');
      expect(sample.typed.size).not.toBe('14px');
      expect(sample.typed.color).toBe(theme === 'light' ? 'rgb(33, 26, 22)' : 'rgb(244, 236, 229)');
      // 🔎 the search glyph matches the placeholder ink at 18px
      expect(sample.icon?.color).toBe(sample.placeholder.color);
      expect(sample.icon?.width).toBe('18px');
      // ✅ AA against the painted surface
      const ratio = ratioOf(parse(sample.placeholder.color), parse(sample.background));
      expect(ratio, JSON.stringify({ theme, background: sample.background, ratio })).toBeGreaterThanOrEqual(4.5);
    };
    // 📱 and 💻 the size does not change with the width
    for (const width of [390, 1920]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1080 });
      await openPage(page, '/icons');
      await expectInk('light');
      await expectInk('dark');
    }
  });

  // 💻 the JSX line wraps, in the aside and in the drawer
  test('the JSX snippet wraps', async ({ page }) => {
    // 📐
    const fits = async (selector: string) => {
      const box = await page.locator(selector).evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
      expect(box.scroll).toBeLessThanOrEqual(box.client);
    };
    // 💻 the aside
    await page.setViewportSize({ width: 1920, height: 1080 });
    await openPage(page, '/icons?icon=bolt');
    const aside = page.locator('[data-ab-part="icon-inspector"] [data-ab-part="icon-snippet"]');
    await expect(aside).toContainText('<AbIcon name="bolt" weight={200} />');
    await fits('[data-ab-part="icon-inspector"] [data-ab-part="icon-snippet"]');
    // 📱 the drawer
    await page.setViewportSize({ width: 390, height: 844 });
    await openPage(page, '/icons?icon=bolt');
    const drawer = page.getByRole('dialog', { name: 'bolt' }).locator('[data-ab-part="icon-snippet"]');
    await expect(drawer).toContainText('<AbIcon name="bolt" weight={200} />');
    await fits('[role="dialog"] [data-ab-part="icon-snippet"]');
  });

  // 🔤 the three copy buttons share one size and one weight at each width
  test('copy buttons share one type scale', async ({ page }) => {
    // 🏷️
    const names = ['Copy JSX', 'Copy import', 'Copy SVG'] as const;
    // 📐
    const read = async () => {
      const rows = [];
      for (const name of names) {
        const button = page.getByRole('button', { name, exact: true }).locator('visible=true').first();
        rows.push(await button.evaluate((el) => {
          const style = getComputedStyle(el);
          return { size: style.fontSize, weight: String(style.fontWeight) };
        }));
      }
      return rows;
    };
    // 💻
    await page.setViewportSize({ width: 1920, height: 1080 });
    await openPage(page, '/icons?icon=bolt');
    const wide = await read();
    expect(new Set(wide.map((row) => row.size)).size).toBe(1);
    expect(new Set(wide.map((row) => row.weight)).size).toBe(1);
    // 📱
    await page.setViewportSize({ width: 390, height: 844 });
    await openPage(page, '/icons?icon=bolt');
    const narrow = await read();
    expect(new Set(narrow.map((row) => row.size)).size).toBe(1);
    expect(new Set(narrow.map((row) => row.weight)).size).toBe(1);
  });

  // 🔢 the chip is the variant total, and the grid is A–Z
  test('count chip and A–Z order', async ({ page }) => {
    // 💻
    await page.setViewportSize({ width: 1280, height: 900 });
    // 🚪
    await openPage(page, '/icons');
    // 🔢
    await expect(page.locator('[data-ab-part="icon-count"]')).toHaveText('275');
    // 🔤 the first cell is the first name
    await expect(page.locator('[data-ab-part="icon-grid"] button').first()).toHaveAttribute('data-icon-name', 'account_circle');
    // 🎚️
    await page.getByRole('radio', { name: /Filled/ }).click();
    // 🔢
    await expect(page.locator('[data-ab-part="icon-count"]')).toHaveText('248');
  });
});


test.describe('icons nav 🧭', () => {
  // 🖥️ sidebar, top bar and breadcrumbs
  test('desktop nav', async ({ page }) => {
    // 💻
    await page.setViewportSize({ width: 1440, height: 900 });
    // 🚪
    await openPage(page, '/icons?icon=bolt');
    // 🔣 All icons, not a guide
    const sidebar = page.locator('[data-ab-part="sidebar"]');
    // 🗂️ All icons is a child of the Icons group, and it is the current page
    const iconsGroup = sidebar.locator('[data-ab-part="group"]').filter({ has: page.getByRole('button', { name: /Icons/ }) });
    const toggle = iconsGroup.getByRole('button', { name: /Icons/ });
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const allIcons = iconsGroup.getByRole('link', { name: 'All icons' });
    await expect(allIcons).toHaveAttribute('href', '/icons');
    await expect(allIcons).toHaveAttribute('aria-current', 'page');
    await expect(iconsGroup.getByRole('link', { name: 'Overview' })).not.toHaveAttribute('aria-current', 'page');
    // 🫥 the parent row has no tint
    expect(await toggle.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
    await expect(sidebar.getByRole('link', { name: 'Overview' })).toHaveAttribute('href', '/docs/packages/icons');
    await expect(sidebar.getByRole('link', { name: 'Icons & fonts' })).toHaveAttribute('href', '/docs/guides/icons-fonts');
    // 🔝 the top bar link is current
    const top = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Icons' });
    await expect(top).toBeVisible();
    await expect(top).toHaveAttribute('aria-current', 'page');
    // 🍞
    await expect(page.locator('[data-ab-part="icon-crumbs"]')).toContainText('All icons');
    // 📦 the package page card
    await openPage(page, '/docs/packages/icons');
    const open = page.locator('[data-ab-part="browse-icons"]');
    await expect(open).toBeVisible();
    await expect(open).toHaveAttribute('href', '/icons');
    // 🗂️ Overview is current, the parent stays expanded and untinted
    const packageGroup = page.locator('[data-ab-part="sidebar"] [data-ab-part="group"]').filter({ has: page.getByRole('button', { name: /Icons/ }) });
    await expect(packageGroup.getByRole('button', { name: /Icons/ })).toHaveAttribute('aria-expanded', 'true');
    await expect(packageGroup.getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');
    await expect(packageGroup.getByRole('link', { name: 'All icons' })).not.toHaveAttribute('aria-current', 'page');
    expect(await packageGroup.getByRole('button', { name: /Icons/ }).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
    // 🔤 the same rounded medium scale as the copy buttons
    const type = await open.evaluate((el) => {
      const style = getComputedStyle(el);
      return { size: style.fontSize, weight: String(style.fontWeight) };
    });
    expect(type.weight).toBe('650');
    expect(['14px', '14.5px']).toContain(type.size);
  });

  // 📱 the top bar is gone, the drawer lists All icons, Packages is current
  test('mobile nav', async ({ page }) => {
    // 📱
    await page.setViewportSize({ width: 390, height: 844 });
    // 🚪
    await openPage(page, '/icons');
    // 🔝 no top-bar Icons link on screen
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Icons' })).toBeHidden();
    // 📦
    await expect(page.locator('[data-ab-part="bottomBar"] a[href="/#packages"]')).toHaveAttribute('aria-current', 'page');
    // ⬅️
    await swipe(page, 4, 260, 420);
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    // 🗂️ the same nested group as the sidebar
    const drawerGroup = dialog.locator('[data-ab-part="group"]').filter({ has: page.getByRole('button', { name: /Icons/ }) });
    await expect(drawerGroup.getByRole('button', { name: /Icons/ })).toHaveAttribute('aria-expanded', 'true');
    const allIcons = drawerGroup.getByRole('link', { name: 'All icons' });
    await expect(allIcons).toHaveAttribute('href', '/icons');
    await expect(allIcons).toHaveAttribute('aria-current', 'page');
    await expect(allIcons).toHaveText('All icons');
    await expect(drawerGroup.getByRole('link', { name: 'Overview' })).toHaveAttribute('href', '/docs/packages/icons');
  });

  // 🗂️ collapsed off the icons routes, and a toggle is remembered for the session
  test('the Icons group remembers its toggle', async ({ page }) => {
    // 💻
    await page.setViewportSize({ width: 1440, height: 900 });
    // 🚪 a route outside the group
    await openPage(page, '/docs');
    const group = () => page.locator('[data-ab-part="sidebar"] [data-ab-part="group"]').filter({ has: page.getByRole('button', { name: /^Icons/ }) });
    const toggle = () => group().getByRole('button', { name: /^Icons/ });
    // 📁 closed until someone opens it
    await expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    await expect(group().locator('[data-ab-part="group-children"]')).toBeHidden();
    // 👆 click opens it, and the subtree id matches aria-controls
    await toggle().click();
    await expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    const controls = await toggle().getAttribute('aria-controls');
    await expect(page.locator(`[id="${controls}"]`)).toBeVisible();
    // 🔗 the open state survives a navigation that stays outside the group
    await openPage(page, '/docs/guides/layout-rule');
    await expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    // ⌨️ Space closes it
    await toggle().focus();
    await page.keyboard.press('Space');
    await expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    // 🔗 the closed state survives too
    await openPage(page, '/docs');
    await expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    // ⌨️ Enter opens it again
    await toggle().focus();
    await page.keyboard.press('Enter');
    await expect(toggle()).toHaveAttribute('aria-expanded', 'true');
  });

  // 🏷️ the parent row keeps the word Icons, in the sidebar and in the drawer
  test('the Icons group button shows its name', async ({ page }) => {
    // 💻
    await page.setViewportSize({ width: 1920, height: 1080 });
    await openPage(page, '/icons');
    const wide = page.locator('[data-ab-part="sidebar"]').getByRole('button', { name: /Icons/ });
    await expect(wide).toHaveAccessibleName(/Icons/);
    const wideText = await wide.evaluate((el) => {
      const span = [...el.querySelectorAll('span')].find((node) => node.textContent?.trim() === 'Icons');
      return { text: span?.textContent?.trim() ?? '', width: span?.getBoundingClientRect().width ?? 0 };
    });
    expect(wideText.text).toBe('Icons');
    expect(wideText.width).toBeGreaterThan(20);
    // 📱
    await page.setViewportSize({ width: 390, height: 844 });
    await openPage(page, '/icons');
    await swipe(page, 4, 260, 420);
    const nav = page.getByRole('dialog', { name: 'Site navigation' });
    await expect.poll(async () => {
      const box = await nav.boundingBox();
      return box != null && box.x >= -2 && box.x < 12 && box.width > 250;
    }).toBe(true);
    const narrow = nav.getByRole('button', { name: /Icons/ });
    await expect(narrow).toHaveAccessibleName(/Icons/);
    const narrowText = await narrow.evaluate((el) => {
      const span = [...el.querySelectorAll('span')].find((node) => node.textContent?.trim() === 'Icons');
      return { text: span?.textContent?.trim() ?? '', width: span?.getBoundingClientRect().width ?? 0 };
    });
    expect(narrowText.text).toBe('Icons');
    expect(narrowText.width).toBeGreaterThan(20);
  });

  // 🫥 the empty aside is a caption, a 40px glyph, and a 14px muted line
  test('the empty aside hint is a muted 14px line', async ({ page }) => {
    const parse = (value: string) => value.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const lin = (channel: number) => { const c = channel / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const lum = (rgb: number[]) => 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
    await page.setViewportSize({ width: 1920, height: 1080 });
    for (const theme of ['light', 'dark'] as const) {
      await openPage(page, '/icons');
      const current = await page.locator('html').getAttribute('data-theme');
      if (current !== theme) await page.getByRole('radio', { name: theme === 'dark' ? 'Dark' : 'Light' }).click();
      await expect(page.locator(`html[data-theme="${theme}"]`)).toHaveCount(1);
      await expect.poll(async () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(theme === 'dark' ? 'rgb(25, 18, 12)' : 'rgb(255, 248, 245)');
      const empty = page.locator('[data-ab-part="aside"] [data-ab-part="icon-aside-empty"]');
      await expect(empty.locator('p').first()).toHaveText('Selected icon');
      const hint = empty.locator('[data-ab-part="icon-aside-hint"]');
      const sample = await hint.evaluate((el) => {
        const style = getComputedStyle(el);
        let node: Element | null = el;
        let background = 'rgba(0, 0, 0, 0)';
        while (node) {
          const painted = getComputedStyle(node).backgroundColor;
          if (painted && painted !== 'rgba(0, 0, 0, 0)' && painted !== 'transparent') { background = painted; break; }
          node = node.parentElement;
        }
        const glyph = el.parentElement?.querySelector('svg');
        const box = glyph?.getBoundingClientRect();
        return { color: style.color, size: style.fontSize, weight: style.fontWeight, background, glyph: box ? Math.round(box.width) : 0 };
      });
      expect(sample.size).toBe('14px');
      expect(sample.weight).toBe('400');
      expect(sample.color).toBe(theme === 'light' ? 'rgb(107, 91, 80)' : 'rgb(181, 165, 151)');
      expect(sample.glyph).toBe(40);
      const fg = parse(sample.color);
      const bg = parse(sample.background);
      const hi = Math.max(lum(fg), lum(bg));
      const lo = Math.min(lum(fg), lum(bg));
      expect((hi + 0.05) / (lo + 0.05), JSON.stringify(sample)).toBeGreaterThanOrEqual(4.5);
    }
  });

  // 🦶 the last row stays above the sticky footer, scrolled to the end
  test('the last nav item clears the footer', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await openPage(page, '/docs/packages/icons');
    await page.locator('#ab-sidebar-list').evaluate((el) => { el.scrollTop = el.scrollHeight; });
    const side = await page.evaluate(() => {
      const last = [...document.querySelectorAll('#ab-sidebar-list a')].at(-1)!;
      const foot = document.querySelector('[data-ab-part="sidebar-footer"]')!;
      return { lastBottom: last.getBoundingClientRect().bottom, footTop: foot.getBoundingClientRect().top };
    });
    expect(side.lastBottom).toBeLessThanOrEqual(side.footTop + 1);
    await page.setViewportSize({ width: 390, height: 844 });
    await openPage(page, '/icons');
    await swipe(page, 4, 260, 420);
    const nav = page.getByRole('dialog', { name: 'Site navigation' });
    await expect.poll(async () => {
      const box = await nav.boundingBox();
      return box != null && box.x >= -2 && box.x < 12 && box.width > 250;
    }).toBe(true);
    await nav.locator('[data-ab-part="nav-drawer-nav"]').evaluate((el) => { el.scrollTop = el.scrollHeight; });
    const drawer = await nav.evaluate((dialog) => {
      const scroller = dialog.querySelector('[data-ab-part="nav-drawer-nav"]')!;
      const last = [...scroller.querySelectorAll('a, button')].at(-1)!;
      const foot = dialog.querySelector('[data-ab-part="nav-drawer-footer"]')!;
      return { lastBottom: last.getBoundingClientRect().bottom, footTop: foot.getBoundingClientRect().top };
    });
    expect(drawer.lastBottom).toBeLessThanOrEqual(drawer.footTop + 1);
  });

  // 🃏 glyphs on their own row. Open is beside the text at 1280 and under it at 390.
  test('the browse card stacks the same way at every width', async ({ page }) => {
    for (const width of [1280, 390] as const) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await openPage(page, '/docs/packages/icons');
      const card = page.locator('[data-ab-part="browse-card"]');
      const samples = card.locator('[data-ab-part="browse-samples"]');
      const copy = card.locator('[data-ab-part="browse-copy"]');
      const open = card.locator('[data-ab-part="browse-icons"]');
      // 📦 20px on every side
      const pad = await card.evaluate((el) => getComputedStyle(el).padding);
      expect(pad).toBe('20px');
      const glyph = await samples.locator('svg').first().boundingBox();
      expect(Math.round(glyph?.width ?? 0)).toBe(24);
      const s = (await samples.boundingBox())!;
      const c = (await copy.boundingBox())!;
      const o = (await open.boundingBox())!;
      // 🔣 the glyph row is above the text, and they share a left edge
      expect(s.y + s.height).toBeLessThanOrEqual(c.y);
      expect(Math.abs(s.x - c.x)).toBeLessThan(4);
      // 🔤 Open stays one line
      const line = await open.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
      expect(line.scroll).toBeLessThanOrEqual(line.client + 1);
      if (width === 1280) {
        // ➡️ beside the text, vertically centred
        expect(o.x).toBeGreaterThan(c.x + c.width - 4);
        expect(Math.abs((c.y + c.height / 2) - (o.y + o.height / 2))).toBeLessThan(8);
      } else {
        // ⬇️ under the text, left-aligned, about 12px down
        expect(o.y).toBeGreaterThanOrEqual(c.y + c.height + 8);
        expect(o.y).toBeLessThanOrEqual(c.y + c.height + 20);
        expect(Math.abs(o.x - c.x)).toBeLessThan(4);
        expect(o.width).toBeLessThan(c.width);
        // 🔣 one 24px line: each glyph is wholly inside it, or wholly clipped
        await expect(samples).toHaveAttribute('aria-hidden', 'true');
        const row = await samples.evaluate((el) => {
          const box = el.getBoundingClientRect();
          const glyphs = [...el.querySelectorAll('svg')].map((svg) => {
            const glyph = svg.getBoundingClientRect();
            const inside = glyph.top >= box.top - 1 && glyph.bottom <= box.bottom + 1 && glyph.left >= box.left - 1 && glyph.right <= box.right + 1;
            const outside = glyph.bottom <= box.top + 1 || glyph.top >= box.bottom - 1 || glyph.right <= box.left + 1 || glyph.left >= box.right + 1;
            return { inside, outside };
          });
          return { height: box.height, glyphs };
        });
        expect(Math.round(row.height)).toBe(24);
        expect(row.glyphs.length).toBeGreaterThan(0);
        expect(row.glyphs.every((glyph) => glyph.inside !== glyph.outside)).toBe(true);
        expect(row.glyphs.some((glyph) => glyph.outside)).toBe(true);
      }
    }
  });
});


test.describe('icons screenshots 📸', () => {
  // 📸 the states the mocks use
  test('the four review frames', async ({ page }) => {
    // 💻 bolt, outlined, weight 200
    await page.setViewportSize({ width: 1920, height: 1080 });
    await openPage(page, '/icons?icon=bolt');
    await expect(page.locator('#icon-cell-bolt')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#icon-cell-bolt svg').first()).toBeVisible();
    await expect(page.locator('[data-ab-part="icon-inspector"] svg').first()).toBeVisible();
    await page.screenshot({ path: join(ARTIFACTS, '01-icons-1920-light.png') });
    // 🌙 the Icons group expanded, All icons current
    await openPage(page, '/icons');
    await page.getByRole('radio', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    // 🌗 the body background fades for 200ms. The panes snap, so a shot in that window is a light shell with dark text.
    await expect.poll(async () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(25, 18, 12)');
    await page.evaluate(() => document.fonts.ready);
    const iconsLabel = page.locator('[data-ab-part="sidebar"]').getByRole('button', { name: /Icons/ });
    await expect(iconsLabel).toContainText('Icons');
    await expect(page.locator('[data-ab-part="sidebar"] [data-ab-part="group"]').getByRole('link', { name: 'All icons' })).toHaveAttribute('aria-current', 'page');
    await page.screenshot({ path: join(ARTIFACTS, '20-sidebar-icons-expanded-1920-dark.png') });
    // 📱 dark grid, nothing selected
    await page.setViewportSize({ width: 390, height: 844 });
    await openPage(page, '/icons');
    // 🌙 the 1920 frame already chose dark, and that choice is still in the session
    if (await page.locator('html').getAttribute('data-theme') !== 'dark') {
      await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    }
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('[data-ab-part="icon-grid"] svg').first()).toBeVisible();
    await page.screenshot({ path: join(ARTIFACTS, '08-icons-390-dark.png') });
    // 🚪 rocket_launch in the drawer, light
    await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await openPage(page, '/icons?icon=rocket_launch');
    const drawer = page.getByRole('dialog', { name: 'rocket_launch' });
    await expect(drawer).toBeVisible();
    await expect(drawer.locator('svg').first()).toBeVisible();
    await page.screenshot({ path: join(ARTIFACTS, '13-drawer-390-light.png') });
    // 📦 the package page at 1180
    await page.setViewportSize({ width: 1180, height: 820 });
    await openPage(page, '/docs/packages/icons');
    await expect(page.locator('[data-ab-part="browse-icons"]')).toBeVisible();
    await page.screenshot({ path: join(ARTIFACTS, '19-nav-package-page-1180-light.png') });
    // 🦶 sidebar scrolled to the last row, clear of the profile footer
    await page.setViewportSize({ width: 1280, height: 720 });
    await openPage(page, '/docs/packages/icons');
    await page.locator('#ab-sidebar-list').evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await page.screenshot({ path: join(ARTIFACTS, '22-sidebar-scrolled-bottom-1280x720-light.png') });
    // 🃏 the card at 1280: glyphs, then text with Open on the right
    await page.locator('[data-ab-part="browse-card"]').screenshot({ path: join(ARTIFACTS, '24-browse-card-1280-light.png') });
    // 🃏 the same card at 390: Open has dropped under the text
    await page.setViewportSize({ width: 390, height: 844 });
    await openPage(page, '/docs/packages/icons');
    await page.locator('[data-ab-part="browse-card"]').screenshot({ path: join(ARTIFACTS, '25-browse-card-390-light.png') });
    // ⬅️ the mobile left drawer, nested Icons group, light
    await openPage(page, '/icons');
    await swipe(page, 4, 260, 420);
    const nav = page.getByRole('dialog', { name: 'Site navigation' });
    await expect.poll(async () => {
      const box = await nav.boundingBox();
      return box != null && box.x >= -2 && box.x < 12 && box.width > 250;
    }).toBe(true);
    await expect(nav.locator('[data-ab-part="group-children"]').getByRole('link', { name: 'All icons' })).toBeVisible();
    await page.screenshot({ path: join(ARTIFACTS, '21-left-drawer-icons-390-light.png') });
    await nav.locator('[data-ab-part="nav-drawer-nav"]').evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await page.screenshot({ path: join(ARTIFACTS, '23-left-drawer-scrolled-bottom-390-light.png') });
  });
});
