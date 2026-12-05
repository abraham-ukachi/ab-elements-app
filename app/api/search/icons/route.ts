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
* @name: Icons search route
* @file: app/api/search/icons/route.ts
* @type: route
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> GET /api/search/icons
*    -|>
*
* @since: 0.2.38
*/


// 🔎 One static icons index for every locale (0.2.38). prebuild writes data/search/icons.json.
//    This route only reads that file. It does not import zbsearch.


// import the file reader 📁
import { readFileSync } from 'node:fs';
// import the snapshot path 🧭
import { iconsIndexPath } from '@/lib/icons-index';


// 🧊 built once
export const dynamic = 'force-static';

// 🧊 never revalidate
export const revalidate = false;


/**
 * `GET` - the shared icons index 🔎
 *
 * @returns { Response }
 */
export function GET(): Response {
  // 📖
  let body = '';
  try {
    body = readFileSync(iconsIndexPath(), 'utf8');
  } catch {
    // 🚫 prebuild has not written the file
    return new Response('Not found', { status: 404 });
  }
  // 📦
  return new Response(body, {
    headers: {
      'content-type': 'application/json; charset=utf-8', // 🧾
      'cache-control': 'public, max-age=3600, stale-while-revalidate=86400', // 🧊
      'x-content-type-options': 'nosniff', // 🔒
    },
  });
}
