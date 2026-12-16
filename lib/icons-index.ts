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
* @name: Icons search index
* @file: lib/icons-index.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> buildIconsIndex(catalog) // the shared /api/search/icons file
*    -|>
*
* @since: 0.2.38
*/


// 🔎 The shared icon index (0.2.38). It is NOT a locale zbsearch snapshot. One file,
//    fetched the first time search runs, then cached. Hits link to `/icons?icon=<name>`.


// import the compressor 💨
import { gzipSync } from 'node:zlib';
// import the path joiner 🧭
import { join } from 'node:path';
// import the filter and the caps 🔣
import {
  ICON_FILLED_COUNT,
  ICON_OUTLINED_COUNT,
  filterIcons,
  type IconRecord,
} from './icon-browser.ts';


// 📁 next to the locale snapshots, but its own file (gitignored with data/search)
export const ICONS_INDEX_FILE = 'icons.json';

// 💨 45 KiB, the top of the planned range
export const ICONS_GZIP_LIMIT = 46080;

// 📁 the sibling glyph payload the page fetches (not part of the search cap)
export const ICONS_GLYPHS_FILE = 'glyphs.json';


// 🔎 one row of the shared index
export type IconIndexRow = {
  name: string; // 🏷️
  keywords: string[]; // 🔎
  filled: boolean; // ⬛
};

// 📦 the file `/api/search/icons` serves
export type IconsIndexFile = {
  kind: 'ab-icons'; // 🔎 not zbsearch
  outlined: number; // 🖊️ 275
  filled: number; // ⬛ 248
  icons: IconIndexRow[]; // 🔣
};


/**
 * `iconsIndexPath` - `data/search/icons.json` 📁
 *
 * @param { string } root
 * @returns { string }
 */
export function iconsIndexPath(root: string = process.cwd()): string {
  // 📁
  return join(root, 'data', 'search', ICONS_INDEX_FILE);
}


/**
 * `iconsGlyphsPath` - `data/icons/glyphs.json` 📁
 *
 * @param { string } root
 * @returns { string }
 */
export function iconsGlyphsPath(root: string = process.cwd()): string {
  // 📁
  return join(root, 'data', 'icons', ICONS_GLYPHS_FILE);
}


/**
 * `buildIconsIndex` - the JSON document for a catalog 🔎
 *
 * @param { readonly IconRecord[] } icons
 * @returns { IconsIndexFile }
 */
export function buildIconsIndex(icons: readonly IconRecord[]): IconsIndexFile {
  // 📦 names and keywords only (no svg: that would blow the 45 KiB cap)
  return {
    kind: 'ab-icons', // 🔎
    outlined: icons.length, // 🖊️
    filled: icons.filter((icon) => icon.filled).length, // ⬛
    icons: icons.map((icon) => ({ name: icon.name, keywords: icon.keywords, filled: icon.filled })),
  };
}


/**
 * `iconsGzipSize` - gzip bytes of a JSON string 💨
 *
 * @param { string } json
 * @returns { number }
 */
export function iconsGzipSize(json: string): number {
  // 💨
  return gzipSync(Buffer.from(json)).length;
}


/**
 * `assertIconsIndex` - the file is the real catalog and under the cap 🚦
 *
 * @param { string } json
 * @param { number } [gzipLimit]
 * @returns { { outlined: number; filled: number; gzipBytes: number } }
 */
export function assertIconsIndex(json: string, gzipLimit: number = ICONS_GZIP_LIMIT): { outlined: number; filled: number; gzipBytes: number } {
  // 📦
  let file: IconsIndexFile;
  try {
    file = JSON.parse(json) as IconsIndexFile;
  } catch {
    throw new Error('icons-index: invalid JSON');
  }
  // 🔎 this is not a locale snapshot
  if (file.kind !== 'ab-icons') throw new Error('icons-index: kind is not ab-icons');
  // 🖊️
  if (file.outlined !== ICON_OUTLINED_COUNT) throw new Error(`icons-index: outlined ${file.outlined} is not ${ICON_OUTLINED_COUNT}`);
  // ⬛
  if (file.filled !== ICON_FILLED_COUNT) throw new Error(`icons-index: filled ${file.filled} is not ${ICON_FILLED_COUNT}`);
  // 📋
  if (!Array.isArray(file.icons) || file.icons.length !== ICON_OUTLINED_COUNT) throw new Error('icons-index: icon list length does not match');
  // 🆔 unique names
  const names = new Set<string>();
  // 🚶
  for (const row of file.icons) {
    // 🏷️
    if (!row || typeof row.name !== 'string' || !Array.isArray(row.keywords)) throw new Error('icons-index: a row is missing name or keywords');
    // 🔁
    if (names.has(row.name)) throw new Error(`icons-index: duplicate ${row.name}`);
    // 🆔
    names.add(row.name);
  }
  // 🚬 home must be findable
  const home = filterIcons(file.icons.map((row) => ({ ...row })), 'home', 'outlined');
  // 🫥
  if (!home.some((icon) => icon.name === 'home')) throw new Error('icons-index: home is not searchable');
  // 💨
  const gzipBytes = iconsGzipSize(json);
  // 🚨
  if (gzipBytes > gzipLimit) throw new Error(`icons-index: ${gzipBytes} bytes gzip, over the ${gzipLimit} byte limit`);
  // ✅
  return { outlined: file.outlined, filled: file.filled, gzipBytes };
}


