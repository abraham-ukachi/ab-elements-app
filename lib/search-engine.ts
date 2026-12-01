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
* @name: abElements Search Engine
* @file: lib/search-engine.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> openSearchSnapshot('fr', file.snapshot) // the same database the build wrote 🔎
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🔎 The zbsearch database the indexer writes and the drawer searches (0.2.35).
//    No filesystem here: the build passes rows in, and the browser passes a fetched snapshot in.
//    The tokenizer is not stored inside the snapshot, so both sides create it for the same locale ✂️.

// import the engine (the browser build when this file is in a client chunk) 🔎
import { create, load, search } from 'zbsearch';
// import the snapshot type 📦
import type { RawData } from 'zbsearch';
// import the locale union (type only: the meta module also names a disk path) 🌍
import type { AppLocale } from './search-meta.ts';
// import the tokenizer the index was built with, and the suggestion dictionary ✂️💡
import { createSearchTokenizer, suggestSearchTerms } from './search-text.ts';


// 🧾 zbsearch schema. Full text is title, section, description, content and identifiers (all `string`).
//    id, url, group, record type, package name, kind, status and content locale are enums.
//    Sorting stays off: hits come back by score, and the sorter's copy of every string blew the gzip budget.
export const SEARCH_SCHEMA = {
  id: 'enum', // 🆔 exact id, not tokenized
  url: 'enum', // 🔗 exact path, not tokenized
  title: 'string', // 🏷️
  section: 'string', // 🧭 breadcrumb (tokenized; short)
  description: 'string', // 📝 lede, only filled on page and package rows
  content: 'string', // 📄 excerpt, prop type, changelog note
  group: 'enum', // 📦 drawer group
  recordType: 'enum', // 🏷️
  packageName: 'enum', // 📛 exact package name (also listed in `identifiers`)
  kind: 'enum', // 🖥️
  status: 'enum', // 🚦
  contentLocale: 'enum', // 🏳️
  isFallback: 'boolean', // 🏳️
  identifiers: 'string', // 🧩 raw code names, so a stemmer cannot hide them
} as const;

// 🚫 no sort tables (score order is enough)
export const SEARCH_CREATE = {
  schema: SEARCH_SCHEMA, // 🧾
  sort: { enabled: false }, // 🚫
} as const;

// 🔤 the fields a query searches (enums stay exact filters, not words)
const SEARCH_FIELDS = ['title', 'section', 'description', 'content', 'identifiers'] as const;


/**
 * `openSearchSnapshot` - a database ready to `search`, from a saved snapshot 🔎
 *
 * The tokenizer is not inside the snapshot. Pass the same locale the file was built for.
 *
 * @param { AppLocale } locale
 * @param { RawData } raw - `file.snapshot`
 * @returns the zbsearch database
 */
export function openSearchSnapshot(locale: AppLocale, raw: RawData) {
  // 🔎 the same schema, sorter and tokenizer the build used (the tokenizer owns the language)
  const db = create({
    ...SEARCH_CREATE, // 🧾
    components: { tokenizer: createSearchTokenizer(locale) }, // ✂️
  });
  // 📥 restore the rows and the index
  load(db, raw);
  // 🔎 ready to search
  return db;
}


/**
 * `bindSearchSnapshot` - one open database plus its suggestion dictionary 🗄️
 *
 * The drawer searches many times against the same file. Opening once keeps every keystroke
 * off the parser. The node engine answers synchronously; the browser engine may return a promise.
 *
 * @param { AppLocale } locale
 * @param { RawData } raw
 * @param { readonly string[] } dictionary
 * @returns {{ search: (term: string) => Promise<unknown[]>; suggest: (query: string) => string | null }}
 */
export function bindSearchSnapshot(locale: AppLocale, raw: RawData, dictionary: readonly string[]): {
  search: (term: string) => Promise<unknown[]>; // 🔎
  suggest: (query: string) => string | null; // 💡
} {
  // 🗄️ parse the snapshot once
  const db = openSearchSnapshot(locale, raw);
  // 🗄️
  return {
    // 💡
    suggest: (query: string) => suggestSnapshotTerm(query, dictionary),
    // 🔎 the same database
    async search(term: string): Promise<unknown[]> {
      // 🔎 title, section, description, content and the raw identifier field
      const result = await search(db, { term, prefix: false, limit: 24, properties: [...SEARCH_FIELDS] });
      // 📄
      return result.hits.map((hit) => hit.document);
    },
  };
}


/**
 * `suggestSnapshotTerm` - the closest dictionary term, or null 💡
 *
 * An exact dictionary word returns null. The drawer calls this only after a successful load.
 *
 * @param { string } query
 * @param { readonly string[] } dictionary
 * @returns { string | null }
 */
export function suggestSnapshotTerm(query: string, dictionary: readonly string[]): string | null {
  // 💡 distance ≤ 2, one term
  const [first] = suggestSearchTerms(query, dictionary, 1);
  // 💡 or nothing
  return first ?? null;
}
