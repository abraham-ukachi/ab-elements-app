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
* @name: Icon browser unit tests
* @file: tests/unit/icon-browser.test.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm exec vitest run tests/unit/icon-browser.test.ts
*    -|>
*
* @since: 0.2.38
*/


// 🔣 filter, URL state, keyboard math, the shared index and its gate (0.2.38).


// import the test helpers 🧪
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
// import the rules 🔣
import {
  ICON_DEFAULT_WEIGHT,
  ICON_FILLED_COUNT,
  ICON_OUTLINED_COUNT,
  filterIcons,
  iconBrowserSearch,
  iconCatalogCounts,
  iconCatalogSentence,
  iconJsx,
  iconKeywords,
  moveIconGrid,
  parseIconBrowserState,
  type IconRecord,
} from '@/lib/icon-browser';
// import the catalog reader 📖
import { readIconCatalog } from '@/lib/icons-catalog';
// import the index 🔎
import { assertIconsIndex, buildIconsIndex } from '@/lib/icons-index';
import { searchIconNames } from '@/lib/icon-browser';
// import the drawer group 📦
import { toIconGroup } from '@/lib/icons-search';


// 🔣 a tiny catalog
const SAMPLE: IconRecord[] = [
  { name: 'home', filled: true, keywords: iconKeywords('home') }, // 🏠
  { name: 'account_circle', filled: true, keywords: iconKeywords('account_circle') }, // 👤
  { name: 'check', filled: false, keywords: iconKeywords('check') }, // ✅ outlined only
];


describe('icon keywords and filter 🔎', () => {
  it('splits snake_case into keywords', () => {
    // 🔎
    expect(iconKeywords('account_circle')).toEqual(['account_circle', 'account', 'circle']);
  });

  it('matches a name or a keyword, and drops outlined-only glyphs in the filled view', () => {
    // 🔎 circle finds account_circle
    expect(filterIcons(SAMPLE, 'circle', 'outlined').map((icon) => icon.name)).toEqual(['account_circle']);
    // ⬛ check has no filled drawing
    expect(filterIcons(SAMPLE, '', 'filled').map((icon) => icon.name)).toEqual(['account_circle', 'home']);
    // 🔤 case is ignored
    expect(filterIcons(SAMPLE, 'HOME', 'outlined').map((icon) => icon.name)).toEqual(['home']);
    // 🔤 A–Z, not the catalog's input order
    expect(filterIcons(SAMPLE, '', 'outlined').map((icon) => icon.name)).toEqual(['account_circle', 'check', 'home']);
  });

  it('writes weight for outlined icons and leaves it off a filled one', () => {
    // 🖊️ the default stop is still written
    expect(iconJsx('bolt', 'outlined', 200)).toBe('<AbIcon name="bolt" weight={200} />');
    // ⬛ no weight axis
    expect(iconJsx('bolt', 'filled', 200)).toBe('<AbIcon name="bolt" variant="filled" />');
  });
});


describe('icon URL state 🔗', () => {
  it('reads a shareable query and drops an unknown name', () => {
    // 🔗
    const state = parseIconBrowserState(new URLSearchParams('icon=home&variant=filled&weight=300'), SAMPLE);
    // ✅
    expect(state).toEqual({ icon: 'home', variant: 'filled', weight: 300 });
    // 🚫
    expect(parseIconBrowserState(new URLSearchParams('icon=nope'), SAMPLE).icon).toBeNull();
  });

  it('refuses filled on an outlined-only glyph and a weight that is not a step', () => {
    // ↩️
    const state = parseIconBrowserState(new URLSearchParams('icon=check&variant=filled&weight=250'), SAMPLE);
    // 🖊️ 200
    expect(state).toEqual({ icon: 'check', variant: 'outlined', weight: ICON_DEFAULT_WEIGHT });
  });

  it('omits the default variant and weight from the query', () => {
    // 🔗
    expect(iconBrowserSearch({ icon: 'home', variant: 'outlined', weight: 200 })).toBe('?icon=home');
    // ⬛ 📏
    expect(iconBrowserSearch({ icon: 'home', variant: 'filled', weight: 300 })).toBe('?icon=home&variant=filled&weight=300');
  });
});


describe('icon grid keyboard ⌨️', () => {
  it('steps, jumps rows, and stays inside the list', () => {
    // →
    expect(moveIconGrid(0, 4, 10, 'ArrowRight')).toBe(1);
    // ↓
    expect(moveIconGrid(1, 4, 10, 'ArrowDown')).toBe(5);
    // ↑ clamps
    expect(moveIconGrid(1, 4, 10, 'ArrowUp')).toBe(0);
    // ⏮ ⏭
    expect(moveIconGrid(5, 4, 10, 'Home')).toBe(0);
    expect(moveIconGrid(5, 4, 10, 'End')).toBe(9);
    // ⏬ 4 rows × 4 columns
    expect(moveIconGrid(0, 4, 40, 'PageDown')).toBe(16);
    // 📏 the last cell
    expect(moveIconGrid(9, 4, 10, 'ArrowRight')).toBe(9);
    // 🫥
    expect(moveIconGrid(0, 4, 0, 'End')).toBe(0);
  });
});


describe('icons search index 🔎', () => {
  it('builds the installed catalog and stays under 45 KiB', () => {
    // 📖
    const catalog = readIconCatalog();
    // 🖊️ ⬛
    expect(catalog).toHaveLength(ICON_OUTLINED_COUNT);
    expect(catalog.filter((icon) => icon.filled)).toHaveLength(ICON_FILLED_COUNT);
    // 📦
    const json = JSON.stringify(buildIconsIndex(catalog));
    // 🚦
    const report = assertIconsIndex(json);
    // 💨
    expect(report.gzipBytes).toBeLessThanOrEqual(46080);
    expect(report.outlined).toBe(275);
    expect(report.filled).toBe(248);
  });

  it('rejects an index over the cap', () => {
    // 📦 a valid document
    const json = JSON.stringify(buildIconsIndex(readIconCatalog()));
    // 🚨 a 1-byte cap cannot hold it
    expect(() => assertIconsIndex(json, 1)).toThrow(/over the 1 byte/);
  });

  it('derives the package counts and fills the translated sentence', () => {
    // 📖 the installed modules
    const catalog = readIconCatalog();
    // 🔢
    const counts = iconCatalogCounts(catalog);
    // ✅ the constants and the files agree
    expect(counts).toEqual({ outlined: ICON_OUTLINED_COUNT, filled: ICON_FILLED_COUNT });
    expect(counts.outlined).toBe(catalog.length);
    expect(counts.filled).toBe(catalog.filter((icon) => icon.filled).length);
    // 🌍 each locale's sentence carries those numbers and not the old 273
    for (const locale of ['en', 'fr', 'es', 'ru']) {
      const messages = JSON.parse(readFileSync(join(process.cwd(), 'messages', `${locale}.json`), 'utf8')) as { Icons: { catalogLine: string } };
      const sentence = iconCatalogSentence(messages.Icons.catalogLine, counts);
      expect(sentence).toContain(String(counts.outlined));
      expect(sentence).toContain(String(counts.filled));
      expect(sentence).not.toContain('273');
    }
    // 📄 the article no longer hard-codes a count
    const article = readFileSync(join(process.cwd(), 'content/docs/en/packages/icons/index.mdx'), 'utf8');
    expect(article).not.toContain('273');
  });

  it('every glyph the mocks use is in the installed set', () => {
    // 🔣 the designer's list, checked against 0.3.1 rather than redrawn
    const used = JSON.parse(readFileSync(join(process.cwd(), 'tests/fixtures/glyphs-used.json'), 'utf8')) as string[];
    // 📖
    const names = new Set(readIconCatalog().map((icon) => icon.name));
    // ✅
    expect(used.filter((name) => !names.has(name))).toEqual([]);
    // ⭐ the variant toggle needs a filled star
    expect(readIconCatalog().find((icon) => icon.name === 'star')?.filled).toBe(true);
  });

  it('limits drawer hits and links them to /icons', () => {
    // 🔎
    const hits = searchIconNames(readIconCatalog(), 'home');
    // 🏠
    expect(hits.some((icon) => icon.name === 'home')).toBe(true);
    // 📦
    const group = toIconGroup(hits, 'Icons');
    // 🔗
    expect(group?.id).toBe('icons');
    expect(group?.items[0]?.href).toMatch(/^\/icons\?icon=/);
    expect(group?.items[0]?.icon).toBe('interests');
  });
});
