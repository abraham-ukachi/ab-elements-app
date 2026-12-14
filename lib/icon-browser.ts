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
* @name: Icon browser rules
* @file: lib/icon-browser.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> filterIcons(catalog, 'home', 'outlined')
*    -|>
*
* @since: 0.2.38
*/


// 🔣 Pure rules for the icon browser (0.2.38). No disk, no React: the page, the search
//    index and the unit tests all share this file. Counts are the installed 0.3.1 set.


/**
 * `iconCatalogCounts` - outlined and filled totals from a catalog 🔢
 *
 * The numbers come from the installed icon modules, not from a sentence in the docs.
 *
 * @param { readonly { filled: boolean }[] } icons
 * @returns { { outlined: number; filled: number } }
 */
export function iconCatalogCounts(icons: readonly { filled: boolean }[]): { outlined: number; filled: number } {
  // 🖊️ every module is an outlined name
  // ⬛ the filled drawing is the subset
  return { outlined: icons.length, filled: icons.filter((icon) => icon.filled).length };
}


/**
 * `iconCatalogSentence` - the translated "{outlined} … {filled} …" line 🔢
 *
 * @param { string } template
 * @param { { outlined: number; filled: number } } counts
 * @returns { string }
 */
export function iconCatalogSentence(template: string, counts: { outlined: number; filled: number }): string {
  // 🔁 the locale owns the words; the catalog owns the numbers
  return template.replaceAll('{outlined}', String(counts.outlined)).replaceAll('{filled}', String(counts.filled));
}


// 🖊️ outlined modules in ab-nextjs-icons 0.3.1
export const ICON_OUTLINED_COUNT = 275;

// ⬛ filled modules in ab-nextjs-icons 0.3.1 (a subset of the outlined names)
export const ICON_FILLED_COUNT = 248;

// 📏 the weight stops AbSlider offers (and AbIcon understands)
export const ICON_WEIGHTS = [100, 200, 300, 400, 500, 600, 700] as const;

// 📏 the published default stroke step
export const ICON_DEFAULT_WEIGHT = 200;

// 📄 PageUp / PageDown jump this many rows
export const ICON_PAGE_ROWS = 4;

// 🔎 how many icon rows the search drawer will show
export const ICON_SEARCH_LIMIT = 24;


/**
 * `searchIconNames` - up to 24 outlined names for a drawer query 🔎
 *
 * @param { readonly IconRecord[] } icons
 * @param { string } query
 * @returns { IconRecord[] }
 */
export function searchIconNames(icons: readonly IconRecord[], query: string): IconRecord[] {
  // 🔎 outlined pool, so a filled-only miss still finds the name
  return filterIcons(icons, query, 'outlined').slice(0, ICON_SEARCH_LIMIT);
}


// 🎚️ outlined or filled
export type IconVariant = 'outlined' | 'filled';

// 📏 one of the seven weights
export type IconWeight = (typeof ICON_WEIGHTS)[number];

// 🔣 one glyph the browser can list
export type IconRecord = {
  name: string; // 🏷️ snake_case
  filled: boolean; // ⬛ true when a filled svg exists
  keywords: string[]; // 🔎 the name plus each underscore token
};


/**
 * `iconKeywords` - the words a filter or the search index can match 🔎
 *
 * names.json ships no separate keyword list, so the tokens of the snake_case name are the keywords.
 *
 * @param { string } name
 * @returns { string[] }
 */
export function iconKeywords(name: string): string[] {
  // ✂️ home, account_circle → account, circle
  const parts = name.split('_').filter((part) => part.length > 0);
  // 🆔 the full name is always a keyword, then each piece, once
  return [...new Set([name, ...parts])];
}


/**
 * `isIconWeight` - whether `value` is a slider stop 📏
 *
 * @param { number } value
 * @returns { value is IconWeight }
 */
export function isIconWeight(value: number): value is IconWeight {
  // ✅ one of 100…700
  return (ICON_WEIGHTS as readonly number[]).includes(value);
}


/**
 * `filterIcons` - the grid (or the search hits) for one query and variant 🔎
 *
 * Filled view drops glyphs that have no filled drawing. The query matches the name or any keyword.
 *
 * @param { readonly IconRecord[] } icons
 * @param { string } query
 * @param { IconVariant } variant
 * @returns { IconRecord[] }
 */
export function filterIcons(icons: readonly IconRecord[], query: string, variant: IconVariant): IconRecord[] {
  // ⬛ filled view is the subset
  const pool = variant === 'filled' ? icons.filter((icon) => icon.filled) : icons;
  // 🔤 empty query keeps the whole pool
  const needle = query.trim().toLowerCase();
  // 🔎 an empty query keeps the pool. A name or a keyword contains the needle.
  const matched = needle
    ? pool.filter((icon) => icon.name.includes(needle) || icon.keywords.some((word) => word.includes(needle)))
    : [...pool];
  // 🔤 A–Z. names.json has no categories, so the grid is one sorted list
  return matched.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}


// 📏 the published stroke names (the page translates these keys)
export const ICON_WEIGHT_NAMES = {
  100: 'Thin',
  200: 'ExtraLight',
  300: 'Light',
  400: 'Regular',
  500: 'Medium',
  600: 'SemiBold',
  700: 'Bold',
} as const;


/**
 * `iconJsx` - the snippet the JSX button copies 💻
 *
 * Outlined icons keep `weight`. Filled icons leave it out: 0.3.1 has no filled weights.
 *
 * @param { string } name
 * @param { IconVariant } variant
 * @param { IconWeight } weight
 * @returns { string }
 */
export function iconJsx(name: string, variant: IconVariant, weight: IconWeight): string {
  // ⬛ no weight axis on a filled glyph
  if (variant === 'filled') return `<AbIcon name="${name}" variant="filled" />`;
  // 🖊️ the chosen stop, including the default 200
  return `<AbIcon name="${name}" weight={${weight}} />`;
}


// 🔗 the shareable query the page writes
export type IconBrowserState = {
  icon: string | null; // 🎯 selected name, or none
  variant: IconVariant; // 🎚️
  weight: IconWeight; // 📏
};


/**
 * `parseIconBrowserState` - read `?icon=&variant=&weight=` 🔗
 *
 * An unknown name is ignored. Filled is refused when that glyph has no filled drawing.
 * A weight that is not a step falls back to 200.
 *
 * @param { URLSearchParams } params
 * @param { readonly IconRecord[] } icons
 * @returns { IconBrowserState }
 */
export function parseIconBrowserState(params: URLSearchParams, icons: readonly IconRecord[]): IconBrowserState {
  // 🎯 the requested name, only when we know it
  const requested = params.get('icon') ?? '';
  // 🔣
  const known = icons.find((icon) => icon.name === requested);
  // 🎚️ filled only when asked and the glyph has it
  let variant: IconVariant = params.get('variant') === 'filled' ? 'filled' : 'outlined';
  // ↩️ a filled request on an outlined-only glyph stays outlined
  if (variant === 'filled' && known && !known.filled) variant = 'outlined';
  // 📏
  const weightNumber = Number(params.get('weight'));
  // 📏 200 unless the query names a real stop
  const weight: IconWeight = isIconWeight(weightNumber) ? weightNumber : ICON_DEFAULT_WEIGHT;
  // 🔗
  return { icon: known ? known.name : null, variant, weight };
}


/**
 * `iconBrowserSearch` - the query string for a state (no leading path) 🔗
 *
 * Defaults are omitted so a plain outlined icon at weight 200 is `?icon=name`.
 *
 * @param { IconBrowserState } state
 * @returns { string }
 */
export function iconBrowserSearch(state: IconBrowserState): string {
  // 🔗
  const params = new URLSearchParams();
  // 🎯
  if (state.icon) params.set('icon', state.icon);
  // ⬛ only the non-default variant is written
  if (state.variant === 'filled') params.set('variant', 'filled');
  // 📏 only a non-default weight is written
  if (state.weight !== ICON_DEFAULT_WEIGHT) params.set('weight', String(state.weight));
  // 📄
  const text = params.toString();
  // 🔗 `?icon=home` or ''
  return text ? `?${text}` : '';
}


/**
 * `moveIconGrid` - the next cell for one key ⌨️
 *
 * Arrows step by one cell or one row. Home and End jump to the ends.
 * PageUp and PageDown jump `pageRows` rows. The index stays inside the list.
 *
 * @param { number } index - the current cell (clamped if it is out of range)
 * @param { number } columns - how many cells sit in one row (at least 1)
 * @param { number } count - how many cells the grid has
 * @param { string } key - a KeyboardEvent key
 * @param { number } [pageRows] - rows per PageUp / PageDown
 * @returns { number }
 */
export function moveIconGrid(index: number, columns: number, count: number, key: string, pageRows: number = ICON_PAGE_ROWS): number {
  // 🫥 an empty grid stays at 0
  if (count <= 0) return 0;
  // 📐 never a zero-wide row
  const cols = Math.max(1, Math.floor(columns));
  // 🎯 the current cell, inside the list
  const current = Math.min(Math.max(Math.floor(index), 0), count - 1);
  // ⏭️ where the key wants to go, before clamping
  let next = current;
  // → one cell to the right
  if (key === 'ArrowRight') next = current + 1;
  // ← one cell to the left
  else if (key === 'ArrowLeft') next = current - 1;
  // ↓ the cell under this one
  else if (key === 'ArrowDown') next = current + cols;
  // ↑ the cell above this one
  else if (key === 'ArrowUp') next = current - cols;
  // ⏮ first cell
  else if (key === 'Home') next = 0;
  // ⏭ last cell
  else if (key === 'End') next = count - 1;
  // ⏬ a page of rows down
  else if (key === 'PageDown') next = current + cols * pageRows;
  // ⏫ a page of rows up
  else if (key === 'PageUp') next = current - cols * pageRows;
  // 📏 stay inside the list
  return Math.min(Math.max(next, 0), count - 1);
}
