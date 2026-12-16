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
* @name: First-load budget tests
* @file: tests/unit/first-load-budget.test.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm exec vitest run tests/unit/first-load-budget.test.ts
*    -|>
*
* @since: 0.2.38
*/


// 📏 /icons may sit at most 8192 gzip bytes above /docs/*.


// import the test helpers 🧪
import { describe, expect, it } from 'vitest';
// import the gate 🚦
import { ICONS_OVER_DOCS_LIMIT, assertIconsWithinDocsBudget, iconsOverDocs } from '@/lib/first-load-budget';


describe('icons first-load budget 📏', () => {
  it('passes when /icons is under /docs plus 8 KB', () => {
    // ✅ 2 KB over
    expect(assertIconsWithinDocsBudget(102000, 100000)).toBe(2000);
  });

  it('passes on the exact edge', () => {
    // ✅ docs + 8192 is still inside
    expect(assertIconsWithinDocsBudget(100000 + ICONS_OVER_DOCS_LIMIT, 100000)).toBe(ICONS_OVER_DOCS_LIMIT);
    // 📏 the difference helper matches
    expect(iconsOverDocs(108192, 100000)).toBe(8192);
  });

  it('fails one byte over the edge', () => {
    // 🚨
    expect(() => assertIconsWithinDocsBudget(100000 + ICONS_OVER_DOCS_LIMIT + 1, 100000)).toThrow(/8193 bytes over/);
  });
});
