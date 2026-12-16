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
* @name: Icons search client
* @file: lib/icons-search.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> queryIconHits('home') // one fetch of /api/search/icons, then a name match
*    -|>
*
* @since: 0.2.38
*/


// 🔎 The drawer's extra Icons group (0.2.38). The file is fetched once, shared by every
//    locale, and a second caller waits on the same promise. A failure is not cached.


// import the drawer row type 🔎
import type { AbSearchDrawerGroup, AbSearchDrawerItem } from 'ab-nextjs-components/ab-search-drawer';
// import the matcher 🔣
import { searchIconNames, type IconRecord } from './icon-browser.ts';


// 📦 the slice of /api/search/icons this client reads (kept here so the page bundle does not import zlib)
type IconsIndexFile = {
  icons?: Array<{ name: string; keywords?: string[]; filled?: boolean }>; // 🔣
};


// 🗄️ the loaded rows
let cached: IconRecord[] | null = null;

// ⏳ the one in-flight fetch
let inflight: Promise<IconRecord[]> | null = null;


/**
 * `loadIconsIndex` - `/api/search/icons`, once 🔎
 *
 * @returns { Promise<IconRecord[]> }
 */
export function loadIconsIndex(): Promise<IconRecord[]> {
  // ✅ already here
  if (cached) return Promise.resolve(cached);
  // ⏳ share the flight
  if (inflight) return inflight;
  // 🌐
  inflight = fetch('/api/search/icons')
    .then((response) => {
      // 🚫
      if (!response.ok) throw new Error(`icons search: ${response.status}`);
      // 📦
      return response.json() as Promise<IconsIndexFile>;
    })
    .then((file) => {
      // 📋 rows only
      const icons = Array.isArray(file.icons) ? file.icons.filter((row) => typeof row?.name === 'string') : [];
      // 🗄️
      cached = icons.map((row) => ({ name: row.name, filled: Boolean(row.filled), keywords: row.keywords ?? [row.name] }));
      // ⏳
      inflight = null;
      // 📋
      return cached;
    }, (error: unknown) => {
      // ⏳ a failure can be retried
      inflight = null;
      // 🛑
      throw error;
    });
  // ⏳
  return inflight;
}


/**
 * `queryIconHits` - up to 24 icon names, or [] when the file cannot be loaded 🔎
 *
 * @param { string } query
 * @returns { Promise<IconRecord[]> }
 */
export async function queryIconHits(query: string): Promise<IconRecord[]> {
  try {
    // 🗄️ fetch or reuse
    const icons = await loadIconsIndex();
    // 🔎
    return searchIconNames(icons, query);
  } catch {
    // 🫥 the locale groups still show
    return [];
  }
}


/**
 * `toIconGroup` - the drawer group, or null when nothing matched 🔎
 *
 * Every row uses the already-registered `interests` glyph so the shell does not
 * pull in 275 svg modules. The title is the icon name. The link is `/icons?icon=`.
 *
 * @param { readonly IconRecord[] } hits
 * @param { string } label
 * @returns { AbSearchDrawerGroup | null }
 */
export function toIconGroup(hits: readonly IconRecord[], label: string): AbSearchDrawerGroup | null {
  // 🫥
  if (hits.length === 0) return null;
  // 📄
  const items: AbSearchDrawerItem[] = hits.map((hit) => ({
    id: `icon-${hit.name}`, // 🆔
    href: `/icons?icon=${hit.name}`, // 🔗 unprefixed
    title: hit.name, // 🏷️
    icon: 'interests', // 🔣 already in the shell registry
  }));
  // 📦
  return { id: 'icons', label, items };
}


/**
 * `resetIconsSearch` - drop the cache (tests) 🧪
 *
 * @returns { void }
 */
export function resetIconsSearch(): void {
  // 🗄️
  cached = null;
  // ⏳
  inflight = null;
}
