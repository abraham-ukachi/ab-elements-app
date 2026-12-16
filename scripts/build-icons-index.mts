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
* @name: Build the icons index
* @file: scripts/build-icons-index.mts
* @type: build script
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> node --experimental-strip-types scripts/build-icons-index.mts
*    -|>
*
* @since: 0.2.38
*/


// 🏗️ prebuild (0.2.38): write data/search/icons.json and data/icons/glyphs.json.
//    The locale snapshots are untouched. Glyph markup stays out of the search file.


// import the file helpers 📁
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
// import the path joiner 🧭
import { join } from 'node:path';
// import the catalog reader 🔣
import { readIconCatalog } from '../lib/icons-catalog.ts';
// import the index builder and the paths 🔎
import { buildIconsIndex, iconsGlyphsPath, iconsGzipSize, iconsIndexPath } from '../lib/icons-index.ts';


// 📁 the app root
const root = process.cwd();

// 🔣 the 275 names
const catalog = readIconCatalog(root);

// 📦 the search file (names and keywords only)
const index = buildIconsIndex(catalog);

// 📁 data/search
mkdirSync(join(root, 'data', 'search'), { recursive: true });

// 📝
const indexJson = `${JSON.stringify(index)}\n`;

// 💾
writeFileSync(iconsIndexPath(root), indexJson);

// 🖼️ one svg string per variant, read from the per-icon module
const glyphs: Record<string, { outlined: string; filled?: string }> = {};

/**
 * `svgOf` - the quoted svg string for one key, or '' 🖼️
 *
 * @param { string } source
 * @param { string } key
 * @returns { string }
 */
function svgOf(source: string, key: string): string {
  // 🔍 outlined: "...." or filled: "...."
  const match = new RegExp(`${key}: "((?:\\\\.|[^"\\\\])*)"`).exec(source);
  // 🫥 this variant is not in the module
  if (!match) return '';
  // 🧵 unescape the source string without evaluating it
  return JSON.parse(`"${match[1]}"`) as string;
}

// 🚶
for (const icon of catalog) {
  // 📖 the generated module
  const source = readFileSync(join(root, 'node_modules', 'ab-nextjs-icons', 'ab-icons', 'icons', `${icon.name}.ts`), 'utf8');
  // 🖊️
  const outlined = svgOf(source, 'outlined');
  // ⬛
  const filled = icon.filled ? svgOf(source, 'filled') : '';
  // 🖼️
  glyphs[icon.name] = filled ? { outlined, filled } : { outlined };
}

// 📁 data/icons
mkdirSync(join(root, 'data', 'icons'), { recursive: true });

// 💾
const glyphsJson = `${JSON.stringify({ icons: glyphs })}\n`;

// 💾
writeFileSync(iconsGlyphsPath(root), glyphsJson);

// 📊
console.log(`icons-index: ${catalog.length} outlined, ${index.filled} filled, search gzip ${iconsGzipSize(indexJson)}, glyphs gzip ${iconsGzipSize(glyphsJson)}`);
