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
* @name: abElements Search Client
* @file: lib/search-client.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> warmSearchIndex('fr') // fetch /api/search/fr once, then query it 🔎
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🔎 The drawer's search client (0.2.35). The snapshot stays a static file at `/api/search/<locale>`.
//    This module does not import that JSON, and it does not read the disk: a dynamic import loads
//    zbsearch on the first open, so the engine stays out of the first-load JS for `/` and `/docs/*`.
//    One in-flight fetch per locale. A failure is never stored, so a retry can succeed.
//    0.2.42: the fetch still runs while offline so the Serwist `ab-search` cache (and the
//    precached `/api/search/<locale>` snapshot) can answer. A miss then rejects with
//    `AbSearchOfflineError` (the drawer's check), which the drawer shows as the offline
//    panel, not as "No results" 📴.
//    0.2.44: idle warm can finish BEFORE the worker controls the page, so those first
//    responses never enter `ab-search`. `cacheSearchSnapshots` waits until the worker
//    is controlling, then fetches again so StaleWhileRevalidate stores the snapshots 🛠️.

// import the drawer row types (type only: this file does not pull the drawer into a server graph) 🔎
import type { AbSearchDrawerGroup, AbSearchDrawerItem } from 'ab-nextjs-components/ab-search-drawer';
// import the one-shot online check from hooks 0.2.0 (same `navigator.onLine` as `useAbOnline`) 📶
import { isAbOnlineNow } from 'ab-nextjs-hooks/useAbOnline';
// import the snapshot type (erased: the engine stays a dynamic import) 📦
import type { RawData } from 'zbsearch';
// import the package icon map and the display names (no SVG payloads) 🔣
import { PACKAGE_ICON_IDS, PACKAGE_ICONS, abPackageDisplayTitle, type PackageIconId } from './package-icons.ts';


// 🌍 the four locales this app indexes (the same order as i18n/config)
const SEARCH_LOCALES = ['en', 'fr', 'es', 'ru'] as const;

// 🌍 one of those four
type SearchLocale = (typeof SEARCH_LOCALES)[number];

// 📦 index buckets that are not a package: general docs, guides, and the changelog share one drawer group
const DOCS_INDEX_GROUPS = ['docs', 'guides', 'changelog'] as const;

// 📄 the fields the drawer reads off one indexed row
export type SearchHit = {
  id: string; // 🆔
  url: string; // 🔗 unprefixed, optional `#anchor`
  title: string; // 🏷️
  section: string; // 🧭
  description: string; // 📝
  content: string; // 📄
  group: 'docs' | 'guides' | 'packages' | 'props' | 'changelog'; // 📦 the index bucket, not the drawer group
  packageName: string; // 📛 or empty
  isFallback: boolean; // 🏳️ true when a fr/es/ru hit is still English
};

// 🏳️ the badge for a leftover English hit (`EN` + what it means)
export type SearchBadgeLabels = Readonly<{ badge: string; badgeLabel: string }>;

// 🗄️ one locale, after a successful fetch: the searcher and the suggestion dictionary
type CachedIndex = {
  suggest: (query: string) => string | null; // 💡 sync, from the loaded dictionary
  search: (term: string) => Promise<SearchHit[]>; // 🔎
};

// 🗄️ memory cache. A failed fetch is never written here 🧠
const cache = new Map<SearchLocale, CachedIndex>();

// ⏳ one promise per locale while the file is in flight
const inflight = new Map<SearchLocale, Promise<CachedIndex>>();


/**
 * `isClientLocale` - whether `value` is a locale we index 🌍
 *
 * @param { string } value
 * @returns { value is SearchLocale }
 */
function isClientLocale(value: string): value is SearchLocale {
  // ✅ one of the four
  return (SEARCH_LOCALES as readonly string[]).includes(value);
}


/**
 * `offlineError` - the rejection the drawer treats as "You're offline" 📴
 *
 * The name is what `isAbSearchOffline` checks, including across two copies of the class.
 *
 * @returns { Error }
 */
function offlineError(): Error {
  // 📴 a plain error with the published name (no second copy of the drawer module)
  const error = new Error('Search is offline');
  // 🏷️ the drawer's check
  error.name = 'AbSearchOfflineError';
  // 📴
  return error;
}


/**
 * `isOfflineNow` - the browser says there is no network 📴
 *
 * @returns { boolean }
 */
function isOfflineNow(): boolean {
  // 📶 hooks 0.2.0: missing navigator counts as online (Vitest / SSR), matching `useAbOnline`
  return !isAbOnlineNow(true);
}


/**
 * `asHit` - one stored document, or null when the row is not ours 📄
 *
 * @param { unknown } doc
 * @returns { SearchHit | null }
 */
function asHit(doc: unknown): SearchHit | null {
  // 🫥 not a row
  if (!doc || typeof doc !== 'object') return null;
  // 🧾 the fields we read
  const row = doc as Record<string, unknown>;
  // 🆔 a row without these three cannot be a result
  if (typeof row.id !== 'string' || typeof row.url !== 'string' || typeof row.title !== 'string') return null;
  // 📦 the drawer group
  const group = row.group;
  // ⏭️ not one of the five buckets
  if (group !== 'docs' && group !== 'guides' && group !== 'packages' && group !== 'props' && group !== 'changelog') return null;
  // 📄
  return {
    id: row.id, // 🆔
    url: row.url, // 🔗
    title: row.title, // 🏷️
    section: typeof row.section === 'string' ? row.section : '', // 🧭
    description: typeof row.description === 'string' ? row.description : '', // 📝
    content: typeof row.content === 'string' ? row.content : '', // 📄
    group, // 📦
    packageName: typeof row.packageName === 'string' ? row.packageName : '', // 📛
    isFallback: row.isFallback === true, // 🏳️
  };
}


/**
 * `readSnapshotFile` - fetch `/api/search/<locale>` and open it 🔎
 *
 * Throws (and therefore does not cache) when the response is not OK or the JSON is not a
 * snapshot. Offline still fetches: the service worker may serve a cached snapshot. A miss
 * while offline becomes `AbSearchOfflineError`. The engine import happens here, on the first real load.
 *
 * @param { SearchLocale } locale
 * @returns { Promise<CachedIndex> }
 */
async function readSnapshotFile(locale: SearchLocale): Promise<CachedIndex> {
  // 🌐 same origin only (`connect-src 'self'`). A relative URL cannot add a host.
  //    Offline still fetches so a precached / SWR snapshot can answer Ctrl+K.
  let response: Response;
  try {
    // 📦 the static JSON for this locale
    response = await fetch(`/api/search/${locale}`, { headers: { accept: 'application/json' } });
  } catch (error) {
    // 📴 a failed fetch while offline is the offline panel
    if (isOfflineNow()) throw offlineError();
    // 🛑 any other failure stays a failure (the drawer shows the error panel)
    throw error;
  }
  // 📴 a non-OK body while offline is still the calm offline panel, not a raw status
  if (!response.ok && isOfflineNow()) throw offlineError();
  // 🛑 404 / 500 is not an empty index
  if (!response.ok) throw new Error(`search: /api/search/${locale} returned ${response.status}`);
  // 📦 the file
  const file = await response.json() as { suggestions?: unknown; snapshot?: unknown };
  // 🛑 a body with no snapshot is not a success
  if (!file || typeof file !== 'object' || !file.snapshot || typeof file.snapshot !== 'object') {
    throw new Error(`search: /api/search/${locale} has no snapshot`);
  }
  // 💡 the dictionary, strings only
  const suggestions = Array.isArray(file.suggestions) ? file.suggestions.filter((term): term is string => typeof term === 'string') : [];
  // 🔎 load the engine now (a separate chunk, not the route's first JS). Stemmers ride along in that chunk.
  const { bindSearchSnapshot } = await import('./search-engine.ts');
  // 🗄️ one open database for every later keystroke
  const bound = bindSearchSnapshot(locale, file.snapshot as RawData, suggestions);
  // 🗄️
  return {
    // 💡 one near miss, or null when the query is already a dictionary word
    suggest: bound.suggest,
    // 🔎 one query against the cached database
    async search(term: string): Promise<SearchHit[]> {
      // 📄 documents, then the rows we understand
      const docs = await bound.search(term);
      // 📄 drop anything that is not a hit, and drop a repeated id
      const hits: SearchHit[] = [];
      // 🆔 seen ids
      const seen = new Set<string>();
      // 🚶 score order
      for (const doc of docs) {
        // 📄
        const hit = asHit(doc);
        // ⏭️
        if (!hit || seen.has(hit.id)) continue;
        // 🆔
        seen.add(hit.id);
        // 📄
        hits.push(hit);
      }
      // 📄
      return hits;
    },
  };
}


/**
 * `loadSearchIndex` - the cached index for `locale`, fetching once 🔎
 *
 * Concurrent callers share one promise. A rejection removes that promise and writes nothing.
 *
 * @param { string } locale
 * @returns { Promise<CachedIndex> }
 */
export function loadSearchIndex(locale: string): Promise<CachedIndex> {
  // 🚫 not a locale we ship
  if (!isClientLocale(locale)) return Promise.reject(new Error(`search: unknown locale ${locale}`));
  // ✅ already open
  const cached = cache.get(locale);
  // ✅
  if (cached) return Promise.resolve(cached);
  // ⏳ a fetch already running for this locale
  const pending = inflight.get(locale);
  // ⏳ the same promise
  if (pending) return pending;
  // 🌐 start the one fetch
  const job = readSnapshotFile(locale).then((index) => {
    // 🗄️ remember a success
    cache.set(locale, index);
    // ⏳ this flight is done
    inflight.delete(locale);
    // 🗄️
    return index;
  }, (error: unknown) => {
    // ⏳ a failure must be retryable
    inflight.delete(locale);
    // 🛑 and must not look like an empty index
    throw error;
  });
  // ⏳ publish it before any await, so a second caller sees it
  inflight.set(locale, job);
  // ⏳
  return job;
}


/**
 * `warmSearchIndex` - start the fetch without waiting 🔥
 *
 * Idle, hover and focus call this. A failure is swallowed here (it is not cached);
 * the next query surfaces the offline or error panel.
 *
 * @param { string } locale
 * @returns { void }
 */
export function warmSearchIndex(locale: string): void {
  // 🔥 fire and forget
  void loadSearchIndex(locale).catch(() => {
    // 🧯 the open path reports the error; a warm-up must not reject the page
  });
}


/**
 * `waitForSearchWorker` - resolve once Serwist controls this page 🛠️
 *
 * Idle warm often races the first registration: the fetch succeeds on the network,
 * the in-memory index is filled, and `ab-search` stays empty. Waiting for
 * `controller` (or the next `controllerchange`) puts the next fetch on the worker.
 *
 * @returns { Promise<boolean> } true when a worker is controlling
 */
async function waitForSearchWorker(): Promise<boolean> {
  // 🚫 SSR / Node: nothing to wait for
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return false;
  // ⏳ registration finished (or already active)
  await navigator.serviceWorker.ready;
  // ✅ already controlling
  if (navigator.serviceWorker.controller) return true;
  // 🔁 clientsClaim: the first visit gets a controller a moment later
  await new Promise<void>((resolve) => {
    // ⏱️ do not hang the warm if a claim never arrives
    const timer = setTimeout(() => {
      // 🧹
      navigator.serviceWorker.removeEventListener('controllerchange', onChange);
      // ✅
      resolve();
    }, 10_000);
    // 👂 one claim is enough
    const onChange = () => {
      // 🧹
      clearTimeout(timer);
      navigator.serviceWorker.removeEventListener('controllerchange', onChange);
      // ✅
      resolve();
    };
    // 👂
    navigator.serviceWorker.addEventListener('controllerchange', onChange);
  });
  // ✅
  return Boolean(navigator.serviceWorker.controller);
}


/**
 * `cacheSearchSnapshots` - refetch `/api/search/<locale>` + icons through the worker 📦
 *
 * The memory cache can already hold the index from a pre-controller fetch. This
 * second trip is what writes `ab-search`, so Ctrl+K still works after an offline reload.
 *
 * @param { string } locale
 * @returns { Promise<void> }
 */
export async function cacheSearchSnapshots(locale: string): Promise<void> {
  // 🚫 unknown locale
  if (!isClientLocale(locale)) return;
  // 🛠️ wait until Serwist can intercept
  const controlled = await waitForSearchWorker();
  // 🚫 no worker (or claim never arrived)
  if (!controlled) return;
  // 🌐 both snapshots, same headers as the drawer client
  await Promise.all([
    fetch(`/api/search/${locale}`, { headers: { accept: 'application/json' } }),
    fetch('/api/search/icons'),
  ]).catch(() => {
    // 🧯 a miss is reported when the drawer opens
  });
}


/**
 * `querySearchHits` - the hits for one query, after the index has loaded 🔎
 *
 * @param { string } locale
 * @param { string } term
 * @returns { Promise<SearchHit[]> }
 */
export async function querySearchHits(locale: string, term: string): Promise<SearchHit[]> {
  // 🗄️ fetch or reuse
  const index = await loadSearchIndex(locale);
  // 🔎
  return index.search(term);
}


/**
 * `suggestCachedSearch` - one "Did you mean" term, or null 💡
 *
 * Synchronous, because the drawer asks for a suggestion while painting an empty result.
 * The dictionary is only present after a successful load (the query that just finished).
 * An exact dictionary term returns null: the query is already a known word.
 *
 * @param { string } locale
 * @param { string } query
 * @returns { string | null }
 */
export function suggestCachedSearch(locale: string, query: string): string | null {
  // 🗄️ nothing loaded yet
  if (!isClientLocale(locale)) return null;
  // 🗄️
  const index = cache.get(locale);
  // 🫥 the empty state will not invent a suggestion from a failed fetch
  if (!index) return null;
  // 💡 the dictionary that arrived with this locale's snapshot
  return index.suggest(query);
}


/**
 * `packageIdOf` - `ab-nextjs-components` → `components`, or null when it is not one of the eight 📛
 *
 * @param { string } packageName
 * @returns { PackageIconId | null }
 */
function packageIdOf(packageName: string): PackageIconId | null {
  // 📛 the prefix the index stores
  const id = packageName.startsWith('ab-nextjs-') ? packageName.slice('ab-nextjs-'.length) : '';
  // ✅ one of the eight
  if ((PACKAGE_ICON_IDS as readonly string[]).includes(id)) return id as PackageIconId;
  // 📚 not a package row
  return null;
}


/**
 * `drawerPackageId` - the package group for a hit, or null when it belongs in Docs 📦
 *
 * General docs pages (`group: docs`), guides, and changelog rows share the Docs group even when a
 * changelog row names a package. Package cards, symbols, prop names, and package doc pages
 * (`group: packages` or `props`) use their `ab-nextjs-*` name.
 *
 * @param { SearchHit } hit
 * @returns { PackageIconId | null }
 */
function drawerPackageId(hit: SearchHit): PackageIconId | null {
  // 📚 docs, guides, and the changelog are not package groups
  if ((DOCS_INDEX_GROUPS as readonly string[]).includes(hit.group)) return null;
  // 📦 a known package, or Docs when the name is empty or not one of the eight
  return packageIdOf(hit.packageName);
}


/**
 * `iconFor` - an AbIcons name for one hit 🔣
 *
 * Package rows use `PACKAGE_ICONS`. The snapshot has no icon field.
 *
 * @param { SearchHit } hit
 * @param { PackageIconId | null } pkg
 * @returns { string }
 */
function iconFor(hit: SearchHit, pkg: PackageIconId | null): string {
  // 📦 the shared package glyph
  if (pkg) return PACKAGE_ICONS[pkg];
  // 📜 changelog rows
  if (hit.group === 'changelog') return 'north_east';
  // 🧭 guides
  if (hit.group === 'guides') return 'article';
  // 📚 a docs page
  return 'description';
}


/**
 * `blurb` - the one-line description under the title 📝
 *
 * @param { SearchHit } hit
 * @returns { string | undefined }
 */
function blurb(hit: SearchHit): string | undefined {
  // 📝 lede, else the breadcrumb, else the excerpt
  const text = (hit.description || hit.section || hit.content).replace(/\s+/g, ' ').trim();
  // 🫥 nothing extra, or the same words as the title
  if (!text || text.toLowerCase() === hit.title.toLowerCase()) return undefined;
  // 📏 one line
  return text.length > 120 ? `${text.slice(0, 117).trim()}…` : text;
}


/**
 * `toSearchItem` - one drawer row 🔎
 *
 * The `EN` badge is only for a leftover fallback hit. An English page, and a translated page, get none.
 *
 * @param { SearchHit } hit
 * @param { SearchBadgeLabels } badge
 * @param { PackageIconId | null } pkg - set when the row sits under that package's header
 * @returns { AbSearchDrawerItem }
 */
function toSearchItem(hit: SearchHit, badge: SearchBadgeLabels, pkg: PackageIconId | null): AbSearchDrawerItem {
  // 🔎 the row. `href` stays unprefixed; AbLink adds `/fr`
  return {
    id: hit.id, // 🆔
    href: hit.url, // 🔗
    title: hit.title, // 🏷️
    description: blurb(hit), // 📝
    // 📛 the package name is the group header for a package row; a Docs row keeps it when it has one
    meta: pkg ? undefined : (hit.packageName || undefined),
    icon: iconFor(hit, pkg), // 🔣
    badge: hit.isFallback ? badge.badge : undefined, // 🏳️ EN only on a fallback
    badgeLabel: hit.isFallback ? badge.badgeLabel : undefined, // ♿
  };
}


/**
 * `toSearchGroups` - one group per package, then nothing else except a leading Docs group 📦
 *
 * Docs is first when it has rows: general docs pages, guides, and changelog. Package groups follow
 * in card order (`fonts` … `i18n`). Empty groups are dropped. Score order is kept inside a group.
 * The `EN` badge is still only on a fallback hit.
 *
 * @param { readonly SearchHit[] } hits
 * @param { string } docsLabel - the translated "Docs" title
 * @param { SearchBadgeLabels } badge
 * @returns { AbSearchDrawerGroup[] }
 */
export function toSearchGroups(hits: readonly SearchHit[], docsLabel: string, badge: SearchBadgeLabels): AbSearchDrawerGroup[] {
  // 📚 rows that are not a package
  const docs: AbSearchDrawerItem[] = [];
  // 📦 one list per package id, filled in score order
  const byPackage = new Map<PackageIconId, AbSearchDrawerItem[]>();
  // 🚶
  for (const hit of hits) {
    // 📦 or Docs
    const pkg = drawerPackageId(hit);
    // 📄
    const item = toSearchItem(hit, badge, pkg);
    // 📚
    if (!pkg) {
      docs.push(item);
      continue;
    }
    // 📋 the package's list
    const list = byPackage.get(pkg) ?? [];
    // 📄
    list.push(item);
    // 🧺
    byPackage.set(pkg, list);
  }
  // 📚 the leading group, only when something landed there
  const groups: AbSearchDrawerGroup[] = docs.length > 0 ? [{ id: 'docs', label: docsLabel, items: docs }] : [];
  // 📦 fonts … i18n, skipping a package with no hits
  for (const id of PACKAGE_ICON_IDS) {
    // 📄
    const items = byPackage.get(id);
    // ⏭️
    if (!items || items.length === 0) continue;
    // 📦 display name + the mono package name (the design mock's header)
    groups.push({ id: `ab-nextjs-${id}`, label: abPackageDisplayTitle(id), meta: `ab-nextjs-${id}`, items });
  }
  // 📦
  return groups;
}


/**
 * `resetSearchClient` - drop the memory cache (tests) 🧪
 *
 * @returns { void }
 */
export function resetSearchClient(): void {
  // 🗄️
  cache.clear();
  // ⏳
  inflight.clear();
}
