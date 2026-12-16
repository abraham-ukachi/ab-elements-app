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
* @name: Icon catalog reader
* @file: lib/icons-catalog.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> readIconCatalog() // the 275 outlined names from the installed package
*    -|>
*
* @since: 0.2.38
*/


// 📖 Server and build-script only. The client browser receives the records as props,
//    so this file's disk read never lands in the page's JavaScript.


// import the file reader 📁
import { readFileSync } from 'node:fs';
// import the path joiner 🧭
import { join } from 'node:path';
// import the record builder 🔣
import { iconKeywords, type IconRecord } from './icon-browser.ts';


// 📁 where 0.3.1 keeps the name lists
const NAMES_FILE = 'ab-icons/names.json';


// 🧾 the slice of names.json this reader needs
type NamesFile = {
  outlined?: unknown; // 🖊️
  filled?: unknown; // ⬛
};


/**
 * `asNames` - a string array, or an empty list 📋
 *
 * @param { unknown } value
 * @returns { string[] }
 */
function asNames(value: unknown): string[] {
  // 🚫
  if (!Array.isArray(value)) return [];
  // 🏷️ strings only, in file order
  return value.filter((name): name is string => typeof name === 'string' && name.length > 0);
}


/**
 * `readIconCatalog` - every outlined glyph, flagged when a filled drawing exists 🔣
 *
 * @param { string } [root] - the app root
 * @returns { IconRecord[] }
 */
export function readIconCatalog(root: string = process.cwd()): IconRecord[] {
  // 📁 the installed package
  const file = join(root, 'node_modules', 'ab-nextjs-icons', NAMES_FILE);
  // 📖
  const parsed = JSON.parse(readFileSync(file, 'utf8')) as NamesFile;
  // 🖊️
  const outlined = asNames(parsed.outlined);
  // ⬛ a set, so the flag is a lookup
  const filled = new Set(asNames(parsed.filled));
  // 🔣 one record per outlined name
  return outlined.map((name) => ({ name, filled: filled.has(name), keywords: iconKeywords(name) }));
}
