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
* @name: Icons search fetch tests
* @file: tests/unit/icons-search.test.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm exec vitest run tests/unit/icons-search.test.ts
*    -|>
*
* @since: 0.2.38
*/


// 🔎 the shared icons fetch is cached and deduped (0.2.38).


// import the test helpers 🧪
import { afterEach, describe, expect, it, vi } from 'vitest';
// import the client 🔎
import { loadIconsIndex, queryIconHits, resetIconsSearch } from '@/lib/icons-search';


// 📦 a tiny file
const FILE = { kind: 'ab-icons', outlined: 1, filled: 1, icons: [{ name: 'home', keywords: ['home'], filled: true }] };


afterEach(() => {
  // 🧹
  resetIconsSearch();
  // 🧹
  vi.unstubAllGlobals();
});


describe('icons search fetch 🔎', () => {
  it('fetches once for two callers and then serves memory', async () => {
    // 🔢
    let calls = 0;
    // 🌐
    vi.stubGlobal('fetch', vi.fn(() => {
      calls += 1; // 🔢
      return Promise.resolve({ ok: true, json: () => Promise.resolve(FILE) });
    }));
    // ⏳ two at once
    const [a, b] = await Promise.all([loadIconsIndex(), loadIconsIndex()]);
    // 🔁 one flight
    expect(calls).toBe(1);
    expect(a).toEqual(b);
    // 🗄️ a later query does not fetch again
    await queryIconHits('home');
    expect(calls).toBe(1);
    // 🏠
    expect((await queryIconHits('home')).map((icon) => icon.name)).toEqual(['home']);
    // 🫥
    expect(await queryIconHits('zzzz')).toEqual([]);
  });

  it('returns no hits when the file is missing, and the next call can retry', async () => {
    // 🚫
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: false, json: () => Promise.resolve({}) })));
    // 🫥
    expect(await queryIconHits('home')).toEqual([]);
    // 🌐 the failure was not cached
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(FILE) })));
    // 🏠
    expect((await queryIconHits('home')).map((icon) => icon.name)).toEqual(['home']);
  });
});
