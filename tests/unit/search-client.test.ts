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
* @name: abElements Search Client Tests
* @file: tests/unit/search-client.test.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm vitest run tests/unit/search-client.test.ts
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🧪 The drawer client (0.2.35): the snapshot is fetched, not imported and not read from disk.
//    One in-flight promise per locale. A failure is not cached. `EN` is only on a fallback hit.

// 💥 mock disk reads of package files and search snapshots BEFORE the client loads.
//    Reading `lib/search-client.ts` (the source assertion) still works.
import { vi } from 'vitest';

vi.mock('node:fs', async () => {
  // 📁 the real module, for the one source read this file does
  const actual = await vi.importActual<typeof import('node:fs')>('node:fs');
  // 📁
  return {
    ...actual,
    // 💥 a traced 404 cannot open these; the search client must not need them
    readFileSync: (path: Parameters<typeof actual.readFileSync>[0], ...args: unknown[]) => {
      const name = String(path); // 📁
      if (name.includes('node_modules') || name.includes('data/search') || name.includes('data\\search')) {
        throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }); // 💥
      }
      // 📄 anything else (this test reading its own assertion target)
      return actual.readFileSync(path, ...(args as []));
    },
  };
});

// import the filesystem reader (only for the source assertion) 📁
import { readFileSync } from 'node:fs';
// import the test helpers 🧪
import { afterEach, describe, expect, it } from 'vitest';
// import zbsearch, to build a tiny snapshot the mocked fetch returns 🔎
import { create, insert, save } from 'zbsearch';
// import the shared schema 🧾
import { SEARCH_CREATE } from '@/lib/search-engine';
// import the tokenizer the snapshot must be built with ✂️
import { createSearchTokenizer } from '@/lib/search-text';
// import the client under test 🔎
import {
  loadSearchIndex,
  querySearchHits,
  resetSearchClient,
  suggestCachedSearch,
  toSearchGroups,
} from '@/lib/search-client';
import type { SearchHit } from '@/lib/search-client';
// import the card order, so the drawer cannot drift from the sidebar 📦
import { AB_PACKAGE_IDS } from '@/lib/packages';
// import the shared icon map 🔣
import { PACKAGE_ICON_IDS, PACKAGE_ICONS } from '@/lib/package-icons';
// import the record type 📄
import type { SearchRecord } from '@/lib/search-meta';
// import the locale union 🌍
import type { AppLocale } from '@/lib/search-meta';


// 📚 the leading group title the shell translates (English here)
const DOCS_LABEL = 'Docs';

// 🏳️ the badge the drawer shows on a leftover English hit
const BADGE = { badge: 'EN', badgeLabel: 'English only' };


/**
 * `row` - one complete record, with the test's overrides 📄
 *
 * @param { Partial<SearchRecord> } over
 * @returns { SearchRecord }
 */
function row(over: Partial<SearchRecord>): SearchRecord {
  // 📄 the required fields, then the override
  return {
    id: 'page:layout', // 🆔
    url: '/docs/layout', // 🔗
    title: 'Layout', // 🏷️
    section: '', // 🧭
    description: 'The layout rule', // 📝
    content: 'The layout rule', // 📄
    group: 'docs', // 📦
    recordType: 'page', // 🏷️
    packageName: '', // 📛
    kind: '', // 🖥️
    status: '', // 🚦
    contentLocale: 'fr', // 🏳️
    isFallback: false, // 🏳️ a real translation
    identifiers: 'layout', // 🧩
    ...over, // 🧾
  };
}


/**
 * `snapshotFile` - a `/api/search/<locale>` body with two rows 📦
 *
 * @param { AppLocale } locale
 * @returns the JSON the route would send
 */
function snapshotFile(locale: AppLocale) {
  // 🔎 a database with this locale's tokenizer
  const db = create({ ...SEARCH_CREATE, components: { tokenizer: createSearchTokenizer(locale) } });
  // 📚 a translated page (no EN badge)
  insert(db, row({ id: 'page:layout', title: 'Layout', group: 'docs', isFallback: false, url: '/docs/layout' }));
  // 🏳️ the same word still in English (EN badge)
  insert(db, row({
    id: 'guide:layout', // 🆔
    title: 'Layout', // 🏷️
    group: 'guides', // 🧭
    isFallback: true, // 🏳️
    url: '/docs/guides/layout', // 🔗
    contentLocale: 'en', // 🏳️
  }));
  // 📦 the file
  return {
    locale, // 🌍
    engine: 'zbsearch', // 🔎
    engineVersion: '4.0.1', // 🔢
    language: locale, // 🗣️ the client does not read this
    schemaVersion: 1, // 🧾
    suggestions: ['layout', 'button'], // 💡 layot → layout
    snapshot: save(db), // 📦
  };
}


// 🧹 every test starts with an empty memory cache and the real fetch / navigator
afterEach(() => {
  resetSearchClient(); // 🗄️
  vi.unstubAllGlobals(); // 🌐
  vi.restoreAllMocks(); // 📁
});


describe('search client 🔎', () => {
  it('does not read the snapshot until a query, and then only once 🔥', async () => {
    // 📦 the body
    const file = snapshotFile('en');
    // 🔢 how many times the route was hit
    let calls = 0;
    // 🌐 the route
    vi.stubGlobal('fetch', async (url: string) => {
      calls += 1; // 🔢
      expect(url).toBe('/api/search/en'); // 🌐 same origin, this locale only
      return Response.json(file); // 📦
    });
    // 😴 importing and resetting does not fetch
    expect(calls).toBe(0);
    // 🔎 the first query fetches
    const first = await querySearchHits('en', 'layout');
    expect(calls).toBe(1);
    expect(first.length).toBeGreaterThan(0);
    // 🗄️ the second query reuses the memory cache
    const second = await querySearchHits('en', 'layout');
    expect(calls).toBe(1);
    expect(second.map((hit) => hit.id)).toEqual(first.map((hit) => hit.id));
  });

  it('shares one in-flight promise per locale ⏳', async () => {
    // 📦
    const file = snapshotFile('fr');
    // 🔢
    let calls = 0;
    // 🚪 held until both callers have subscribed
    let release: () => void = () => {};
    // ⏳
    const gate = new Promise<void>((resolve) => { release = resolve; });
    // 🌐
    vi.stubGlobal('fetch', async () => {
      calls += 1; // 🔢
      await gate; // ⏳
      return Response.json(file); // 📦
    });
    // ⏳ two callers, one fetch
    const pending = Promise.all([loadSearchIndex('fr'), loadSearchIndex('fr')]);
    expect(calls).toBe(1);
    // 🚪
    release();
    // ✅ both get the same cache entry
    const [left, right] = await pending;
    expect(left).toBe(right);
    expect(calls).toBe(1);
  });

  it('still fetches offline so a cached snapshot can answer, and does not cache a miss 📴', async () => {
    // 🌐 the browser says there is no network
    vi.stubGlobal('navigator', { onLine: false });
    // 📦 a service-worker cache hit still returns the snapshot
    const file = snapshotFile('en');
    vi.stubGlobal('fetch', async () => Response.json(file));
    // 🔎 cached search works offline
    const hits = await querySearchHits('en', 'layout');
    expect(hits.length).toBeGreaterThan(0);
    resetSearchClient();
    // 📴 a miss while offline is the calm offline error, not a raw fetch failure
    const fetchMock = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    vi.stubGlobal('fetch', fetchMock);
    await expect(loadSearchIndex('en')).rejects.toMatchObject({ name: 'AbSearchOfflineError' });
    expect(fetchMock).toHaveBeenCalled();
    // 🔁 a second try still rejects (the failure was not stored as an empty index)
    await expect(loadSearchIndex('en')).rejects.toMatchObject({ name: 'AbSearchOfflineError' });
  });

  it('does not cache a failed response as an empty success 🛑', async () => {
    // 📦 the good body, served only on the retry
    const file = snapshotFile('es');
    // 🔢
    let calls = 0;
    // 🌐 the first response is a 500
    vi.stubGlobal('fetch', async () => {
      calls += 1; // 🔢
      if (calls === 1) return new Response('no', { status: 500 }); // 🛑
      return Response.json(file); // 📦
    });
    // 🛑
    await expect(loadSearchIndex('es')).rejects.toThrow(/500/);
    // 🔁 the retry fetches again and returns hits
    const hits = await querySearchHits('es', 'layout');
    expect(calls).toBe(2);
    expect(hits.length).toBeGreaterThan(0);
  });

  it('badges EN only on leftover fallback hits 🏳️', async () => {
    // 📦 a French file: one translated row, one English fallback
    const file = snapshotFile('fr');
    // 🌐
    vi.stubGlobal('fetch', async () => Response.json(file));
    // 🔎 both rows match "layout"
    const hits = await querySearchHits('fr', 'layout');
    // 📦
    const groups = toSearchGroups(hits, DOCS_LABEL, BADGE);
    // 📚 both rows are general pages, so they share the leading Docs group
    expect(groups.map((group) => group.id)).toEqual(['docs']);
    // 📄 every row
    const items = groups.flatMap((group) => group.items);
    // 📚 the translated page has no badge
    expect(items.find((item) => item.id === 'page:layout')?.badge).toBeUndefined();
    // 🏳️ the fallback page does
    expect(items.find((item) => item.id === 'guide:layout')?.badge).toBe('EN');
    expect(items.find((item) => item.id === 'guide:layout')?.badgeLabel).toBe('English only');
    // 💡 a typo suggests the dictionary term; an exact term does not
    expect(suggestCachedSearch('fr', 'layot')?.toLowerCase()).toBe('layout');
    expect(suggestCachedSearch('fr', 'layout')).toBeNull();
  });

  it('groups by package, and puts docs, guides and changelog in a leading Docs group 📦', () => {
    // 📄 a short hit
    const hit = (over: Partial<SearchHit>): SearchHit => ({
      id: 'x', url: '/x', title: 'T', section: '', description: '', content: '',
      group: 'packages', packageName: '', isFallback: false, ...over,
    });
    // 📦 hooks is before components in the card order, and Docs leads
    const groups = toSearchGroups([
      hit({ id: 'guide', title: 'Install', group: 'guides', url: '/docs/guides/layout' }),
      hit({ id: 'log', title: 'Components 0.8.0', group: 'changelog', packageName: 'ab-nextjs-components', url: '/changelog#components-0.8.0', isFallback: true }),
      hit({ id: 'page', title: 'Installation', group: 'docs', url: '/docs/installation' }),
      hit({ id: 'btn', title: 'AbButton', group: 'packages', packageName: 'ab-nextjs-components', url: '/docs/packages/components' }),
      hit({ id: 'hook', title: 'useAbTheme', group: 'packages', packageName: 'ab-nextjs-hooks', url: '/docs/packages/hooks' }),
      hit({ id: 'prop', title: 'open', group: 'props', packageName: 'ab-nextjs-components', url: '/docs/packages/components/drawer#open' }),
    ], DOCS_LABEL, BADGE);
    // 📚 then hooks, then components (card order, empty packages skipped)
    expect(groups.map((group) => group.id)).toEqual(['docs', 'ab-nextjs-hooks', 'ab-nextjs-components']);
    expect(groups[0]?.label).toBe('Docs');
    expect(groups[0]?.items.map((item) => item.id)).toEqual(['guide', 'log', 'page']);
    // 🏳️ the changelog row is a fallback; the translated page is not. The package name stays on the Docs row.
    expect(groups[0]?.items.find((item) => item.id === 'log')?.badge).toBe('EN');
    expect(groups[0]?.items.find((item) => item.id === 'page')?.badge).toBeUndefined();
    expect(groups[0]?.items.find((item) => item.id === 'log')?.meta).toBe('ab-nextjs-components');
    // 🪝 the header is the display name plus the mono package name; the row does not repeat it
    expect(groups[1]?.label).toBe('Hooks');
    expect(groups[1]?.meta).toBe('ab-nextjs-hooks');
    expect(groups[1]?.items[0]?.icon).toBe(PACKAGE_ICONS.hooks);
    expect(groups[1]?.items[0]?.meta).toBeUndefined();
    // 🧩 AbButton and its prop share Components, in the order they were found
    expect(groups[2]?.label).toBe('Components');
    expect(groups[2]?.meta).toBe('ab-nextjs-components');
    expect(groups[2]?.items.map((item) => item.id)).toEqual(['btn', 'prop']);
    expect(groups[2]?.items[0]?.icon).toBe(PACKAGE_ICONS.components);
    // 🔢 the icon map's order is the sidebar's card order
    expect([...PACKAGE_ICON_IDS]).toEqual([...AB_PACKAGE_IDS]);
  });

  it('still searches when package files cannot be read from disk 💥', async () => {
    // 📄 the client source itself has no filesystem API
    const source = readFileSync('lib/search-client.ts', 'utf8');
    expect(source).not.toContain("from 'node:fs'");
    expect(source).not.toContain('readFileSync');
    // 📦
    const file = snapshotFile('ru');
    // 🌐 the only IO is this fetch (`node_modules` and `data/search` reads throw, above)
    vi.stubGlobal('fetch', async () => Response.json(file));
    // 🔎 hits still come back
    const hits = await querySearchHits('ru', 'layout');
    expect(hits.length).toBeGreaterThan(0);
  });
});
