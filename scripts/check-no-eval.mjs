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
* @name: check-no-eval
* @file: scripts/check-no-eval.mjs
* @type: Node.js script
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm build && pnpm check:no-eval
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🛡️ CSP-friendly client bundle (0.2.26 live previews, D45): the browser JavaScript Next.js ships
//    (`.next/static/**/*.js`) must never call `eval(…)` or `new Function(…)`, so the site keeps working under a
//    `script-src` WITHOUT 'unsafe-eval' (next.config.ts only adds it in dev). Live previews are compiled MDX, so they
//    add nothing here. 0.2.41 also scans the built Serwist worker under `.next/` (`sw.js` and `/serwist/` artifacts).
//    Exits 1 (and lists each hit) on a match, 0 otherwise ✅. `NEXT_DIST=…` to scan another build.

// import the file helpers 📁
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';


// 📁 the Next.js build output (`NEXT_DIST` overrides)
const DIST = process.env.NEXT_DIST || '.next';
// 📁 the client bundle
const ROOT = join(DIST, 'static');
// 🚫 the dynamic-code patterns (a property such as `x.eval` or a word such as `evaluate(` is not a call to eval)
const PATTERNS = [
  { id: 'eval', re: /(?<![\w$.])eval\s*\(/g },
  { id: 'new Function', re: /\bnew\s+Function\s*\(/g },
];


/**
 * `walk` 🚶🏽 - every `.js` file under a folder
 *
 * @param { string } dir
 * @returns { Promise<string[]> }
 */
async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path))); // 🔁
    else if (entry.name.endsWith('.js')) out.push(path); // 📄
  }
  return out;
}


/**
 * `isSerwistArtifact` 🛠️ - a built Serwist worker file under `.next/`
 *
 * Matches `sw.js`, `sw.js.body` (App Router prerender) and other `sw*` worker files under `/serwist/`.
 * The route handler bundle (`route.js`) stays out: that is server code, not the worker.
 *
 * @param { string } path
 * @param { string } name
 * @returns { boolean }
 */
function isSerwistArtifact(path, name) {
  // 📄 the compiled worker or its prerender body
  if (name === 'sw.js' || name === 'sw.js.body' || name.startsWith('sw.js')) return true;
  // 📁 other worker chunks under a `serwist` folder (`sw.js.map` is not JavaScript we execute)
  return path.split(/[/\\]/).includes('serwist') && name.startsWith('sw') && (name.endsWith('.js') || name.endsWith('.body'));
}


/**
 * `walkSerwist` 🛠️ - every Serwist worker artifact under the build output
 *
 * @param { string } dir
 * @returns { Promise<string[]> }
 */
async function walkSerwist(dir) {
  const out = [];
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walkSerwist(path))); // 🔁
    else if (isSerwistArtifact(path, entry.name)) out.push(path); // 🛠️
  }
  return out;
}


// 🔍 scan the client bundle
let files;
try {
  files = await walk(ROOT);
} catch {
  console.error(`❌ no client bundle at ${ROOT}: run \`pnpm build\` first`);
  process.exit(1);
}
// 🛠️ 0.2.41: also the built Serwist worker (skip the `static` tree we already walked)
const serwistFiles = (await walkSerwist(DIST)).filter((file) => !file.startsWith(ROOT));
if (serwistFiles.length === 0) {
  console.error(`❌ no Serwist worker artifact under ${DIST}: run \`pnpm build\` first`);
  process.exit(1);
}
files = [...files, ...serwistFiles];
const hits = [];
for (const file of files) {
  const js = await readFile(file, 'utf8');
  for (const { id, re } of PATTERNS) {
    for (const m of js.matchAll(re)) hits.push(`${file}: ${id} → …${js.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, ' ')}…`);
  }
}

// 🧾 the verdict
if (hits.length) {
  console.error(`❌ ${hits.length} dynamic-code call(s) in the client bundle:\n  ${hits.join('\n  ')}`);
  process.exit(1);
}
console.log(`✅ no eval / new Function in ${files.length} client bundle file(s)`);

// 🔎 0.2.35: the dynamic 404 must not trace a runtime disk read of the search snapshots
//    or of an Ab package's package.json / index. The drawer fetches `/api/search/<locale>`.
const SERVER = join(ROOT, '..', 'server', 'app');
const traced = [];
async function walkNft(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walkNft(path);
    else if (entry.name.endsWith('.nft.json') && path.includes('not-found')) traced.push(path);
  }
}
await walkNft(SERVER);
if (traced.length === 0) {
  console.error(`❌ no not-found trace under ${SERVER}: run \`pnpm build\` first`);
  process.exit(1);
}
const diskRead = /(?:^|\/)data\/search\/|node_modules\/ab-nextjs-[^/]+\/(?:package\.json|index\.(?:ts|tsx|js))$/;
const tracedHits = [];
for (const file of traced) {
  const json = JSON.parse(await readFile(file, 'utf8'));
  for (const rel of json.files ?? []) {
    if (diskRead.test(String(rel))) tracedHits.push(`${file}: ${rel}`);
  }
}
if (tracedHits.length) {
  console.error(`❌ 404 trace still reads search or package files from disk:\n  ${tracedHits.join('\n  ')}`);
  process.exit(1);
}
console.log(`✅ 404 trace has no search-snapshot or Ab package index reads (${traced.length} file(s))`);
