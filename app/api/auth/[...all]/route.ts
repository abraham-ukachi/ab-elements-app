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
* @name: Better Auth Catch-all Route
* @file: app/api/auth/[...all]/route.ts
* @type: route
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> GET  /api/auth/ok
*    -|> POST /api/auth/sign-in/email
*
* @since: 0.2.46
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🔐 Better Auth App Router handler (0.2.46).
//    GET + POST only. Lazy: importing this file never constructs Better Auth.
//    Missing DATABASE_URL or BETTER_AUTH_SECRET → 503 JSON, Cache-Control: no-store,
//    no stack traces and no secret values.


// NEXT request type
import type { NextRequest } from 'next/server';
// import Better Auth's Next.js handler adapter 🔌
import { toNextJsHandler } from 'better-auth/next-js';
// import the lazy server + config gate 🔐
import { getAuth, isAuthConfigured } from '@/lib/auth';


// 🚫 never statically cache auth responses
export const dynamic = 'force-dynamic';
// 🟢 Node.js runtime (Drizzle + TiDB HTTP driver)
export const runtime = 'nodejs';


// 🧊 handlers created on the first configured request
let cachedHandlers: ReturnType<typeof toNextJsHandler> | undefined;


/**
 * `authUnavailableResponse` - clean 503 when auth cannot run 🚫
 *
 * @returns { Response }
 */
function authUnavailableResponse(): Response {
  // 📭 no-store so CDNs / the service worker never keep this
  return Response.json(
    { error: 'Authentication is not configured.' },
    {
      status: 503,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}


/**
 * `getAuthHandlers` - Better Auth GET/POST pair, built lazily 🛠️
 *
 * @returns { ReturnType<typeof toNextJsHandler> }
 */
function getAuthHandlers(): ReturnType<typeof toNextJsHandler> {
  // 🧊
  if (cachedHandlers) return cachedHandlers;
  // 🔌 wrap the lazy Better Auth instance
  cachedHandlers = toNextJsHandler(getAuth());
  return cachedHandlers;
}


/**
 * `handleAuthRequest` - 503 when unconfigured, otherwise Better Auth 🔐
 *
 * @param { NextRequest } request
 * @param { 'GET' | 'POST' } method
 * @returns { Promise<Response> }
 */
async function handleAuthRequest(
  request: NextRequest,
  method: 'GET' | 'POST',
): Promise<Response> {
  // 🚫 fail closed without leaking why a secret is short
  if (!isAuthConfigured()) return authUnavailableResponse();
  try {
    // 🔌
    const handlers = getAuthHandlers();
    // 📨
    const response = await handlers[method](request);
    // 🚫 auth responses must not be stored
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch {
    // 🤫 generic 503, no stack
    return authUnavailableResponse();
  }
}


/**
 * `GET` - Better Auth GET endpoints (`/ok`, `/get-session`, …) 📥
 *
 * @param { NextRequest } request
 * @returns { Promise<Response> }
 */
export async function GET(request: NextRequest): Promise<Response> {
  // 🔐
  return handleAuthRequest(request, 'GET');
}


/**
 * `POST` - Better Auth POST endpoints (`/sign-in/email`, `/sign-up/email`, …) 📤
 *
 * @param { NextRequest } request
 * @returns { Promise<Response> }
 */
export async function POST(request: NextRequest): Promise<Response> {
  // 🔐
  return handleAuthRequest(request, 'POST');
}
