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
* @name: First-load JS budget
* @file: lib/first-load-budget.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> assertIconsWithinDocsBudget(240000, 236000)
*    -|>
*
* @since: 0.2.38
*/


// 📏 /icons may cost at most 8 KB gzip more than /docs/*, measured the same way
//    (sum of per-chunk gzip over firstLoadChunkPaths).


// 💨 8 KiB of slack over the docs route
export const ICONS_OVER_DOCS_LIMIT = 8192;


/**
 * `iconsOverDocs` - how many gzip bytes `/icons` is above `/docs/*` 📏
 *
 * @param { number } iconsGzip
 * @param { number } docsGzip
 * @returns { number }
 */
export function iconsOverDocs(iconsGzip: number, docsGzip: number): number {
  // 📏
  return iconsGzip - docsGzip;
}


/**
 * `assertIconsWithinDocsBudget` - fail when `/icons` is more than 8 KB over `/docs/*` 🚦
 *
 * Equal to the cap passes. One byte over fails.
 *
 * @param { number } iconsGzip
 * @param { number } docsGzip
 * @param { number } [slack]
 * @returns { number } the signed difference (icons − docs)
 */
export function assertIconsWithinDocsBudget(iconsGzip: number, docsGzip: number, slack: number = ICONS_OVER_DOCS_LIMIT): number {
  // 📏
  const over = iconsOverDocs(iconsGzip, docsGzip);
  // 🚨
  if (over > slack) {
    throw new Error(`icons first-load JS is ${iconsGzip} gzip, ${over} bytes over /docs ${docsGzip} (limit +${slack})`);
  }
  // ✅
  return over;
}
