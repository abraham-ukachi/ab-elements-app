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
* @name: Server Session Helpers
* @file: lib/auth-session.ts
* @type: TypeScript (server only, never imported by a client component)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> const session = await getServerSession()
*    -|> const user = await getCurrentUser()
*
* @since: 0.2.46
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🛡️ Next.js `server-only`: `next/headers` must stay out of client bundles.
import 'server-only';


// 🍪 Real session checks for Server Components, Server Actions and route handlers.
//    Cookie-only proxy redirects are not a substitute: always validate with
//    `auth.api.getSession({ headers: await headers() })`.


// NEXT headers (RSC / Actions)
import { headers } from 'next/headers';
// import the lazy Better Auth server 🔐
import { getAuth, isAuthConfigured } from '@/lib/auth';


// 👤 Better Auth session payload (user + session row)
export type AuthSession = NonNullable<
  Awaited<ReturnType<ReturnType<typeof getAuth>['api']['getSession']>>
>;


/**
 * `getServerSession` - validated session from the incoming request cookies 🍪
 *
 * Returns `null` when auth / DB env vars are unset, when no session exists,
 * or when the lookup fails. Never throws to the caller.
 *
 * @returns { Promise<AuthSession | null> }
 */
export async function getServerSession(): Promise<AuthSession | null> {
  // 🚫 build / CI without secrets: nobody is signed in
  if (!isAuthConfigured()) return null;
  try {
    // 🔐 real DB-backed check (not a cookie-presence guess)
    const session = await getAuth().api.getSession({
      headers: await headers(),
    });
    // 🫙 missing / expired
    return session ?? null;
  } catch {
    // 🤫 never leak adapter errors or secrets
    return null;
  }
}


/**
 * `getCurrentUser` - the signed-in user, or `null` 👤
 *
 * @returns { Promise<AuthSession['user'] | null> }
 */
export async function getCurrentUser(): Promise<AuthSession['user'] | null> {
  // 🍪
  const session = await getServerSession();
  // 👤
  return session?.user ?? null;
}
