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
* @name: Icons first-load budget
* @file: scripts/icons-budget.mts
* @type: build script
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> node --experimental-strip-types scripts/icons-budget.mts
*    -|>
*
* @since: 0.2.38
*/


// 📏 After `next build`: /icons first-load JS gzip must be within 8 KB of /docs/*.
//    Each route is the sum of gzipSync over firstLoadChunkPaths.


// import the file reader 📁
import { readFileSync } from 'node:fs';
// import the compressor 💨
import { gzipSync } from 'node:zlib';
// import the gate 🚦
import { assertIconsWithinDocsBudget } from '../lib/first-load-budget.ts';


// 🧾 one route from Next's diagnostics
type RouteStat = { route: string; firstLoadChunkPaths: string[] };


/**
 * `gzipOf` - sum of per-chunk gzip for one route 💨
 *
 * @param { RouteStat } entry
 * @returns { number }
 */
function gzipOf(entry: RouteStat): number {
  // 💨
  let total = 0;
  // 📦
  for (const path of entry.firstLoadChunkPaths) total += gzipSync(readFileSync(path)).length;
  // 💨
  return total;
}


// 📖
const stats = JSON.parse(readFileSync('.next/diagnostics/route-bundle-stats.json', 'utf8')) as RouteStat[];

// 🧭
const home = stats.find((entry) => entry.route === '/[locale]');
// 📚
const docs = stats.find((entry) => entry.route === '/[locale]/docs/[[...slug]]');
// 🔣
const icons = stats.find((entry) => entry.route === '/[locale]/icons');

// 🚫
if (!home || !docs || !icons) throw new Error('icons-budget: missing / , /docs/* or /icons in route-bundle-stats');

// 💨
const homeGzip = gzipOf(home);
// 💨
const docsGzip = gzipOf(docs);
// 💨
const iconsGzip = gzipOf(icons);

// 🚦 throws when /icons is more than 8 KB over /docs
const over = assertIconsWithinDocsBudget(iconsGzip, docsGzip);

// ✅
console.log(`icons-budget: home=${homeGzip} docs=${docsGzip} icons=${iconsGzip} icons-docs=${over}`);
