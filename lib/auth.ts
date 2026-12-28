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
* @name: Lazy Better Auth Server
* @file: lib/auth.ts
* @type: TypeScript (server only, never imported by a client component)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> if (isAuthConfigured()) await getAuth().api.getSession({ headers })
*    -|> getTrustedOrigins()
*
* @since: 0.2.46
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🛡️ Next.js `server-only`: importing this module from a Client Component fails the build.
import 'server-only';


// 🔐 Lazy Better Auth server (0.2.46).
//    Importing this module NEVER reads secrets, NEVER opens TiDB, and NEVER
//    constructs `betterAuth()`. `next build` stays green when DATABASE_URL,
//    BETTER_AUTH_SECRET and BETTER_AUTH_URL are all unset.
//    Email + password land here; Resend mail is 0.2.48 and GitHub OAuth is 0.2.49.


// import Better Auth's server factory 🔐
import { betterAuth } from 'better-auth';
// import the Drizzle adapter (MySQL / TiDB) 🐬
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
// import the Next.js cookie plugin (MUST stay last in `plugins`) 🍪
import { nextCookies } from 'better-auth/next-js';
// import the lazy TiDB client 🗄️
import { getDb, isDatabaseConfigured } from '@/lib/db';
// import Better Auth tables (JS names match adapter model names) 📐
import { account, rateLimit, session, user, verification } from '@/database/schema';


// 🔑 Better Auth refuses secrets shorter than 32 characters; we fail closed instead of warning
export const AUTH_MIN_SECRET_LENGTH = 32;

// 🚫 Better Auth's built-in fallback. We never pass this string, and we reject it if it appears in env
export const BETTER_AUTH_DEFAULT_SECRET = 'better-auth-secret-12345678901234567890';

// 🌍 canonical production origin (exact match only; never a wildcard)
export const AUTH_PRODUCTION_ORIGIN = 'https://ab-elements.vercel.app';

// 🧪 local `next dev` origin. Included only when NODE_ENV is not production
export const AUTH_DEV_ORIGIN = 'http://localhost:3017';

// 🔒 password policy (scrypt stays Better Auth's default hasher)
export const AUTH_MIN_PASSWORD_LENGTH = 12;
export const AUTH_MAX_PASSWORD_LENGTH = 128;

// ⌛ 7-day sessions, refreshed at most once a day
export const AUTH_SESSION_EXPIRES_IN = 60 * 60 * 24 * 7;
export const AUTH_SESSION_UPDATE_AGE = 60 * 60 * 24;

// 🍪 signed cookie cache (~5 minutes) so most getSession() calls skip TiDB
export const AUTH_COOKIE_CACHE_MAX_AGE = 300;

// 🚦 default window for auth endpoints that are not sign-in / sign-up
export const AUTH_RATE_LIMIT_WINDOW = 60;
export const AUTH_RATE_LIMIT_MAX = 30;

// 🚦 tighter windows on credential endpoints (~5–10 / minute)
export const AUTH_SIGN_IN_RATE_LIMIT = { window: 60, max: 8 } as const;
export const AUTH_SIGN_UP_RATE_LIMIT = { window: 60, max: 5 } as const;


// 🧊 memoized Better Auth instance (one per process, created on first getAuth())
let cachedAuth: AbAuth | undefined;


/**
 * `createAuthInstance` - build Better Auth with Drizzle, cookies and CSRF 🛠️
 *
 * Called only from `getAuth()` after env checks. Kept separate so TypeScript
 * can infer the plugin-aware instance type.
 *
 * @returns { ReturnType<typeof betterAuth> }
 */
function createAuthInstance() {
  // 🔑 validated secret (never the Better Auth default)
  const secret = readAuthSecret();
  // 🛡️ TypeScript: isAuthConfigured already checked this
  if (!secret) throw new Error('Authentication is not configured.');

  // 🗄️ Drizzle MySQL adapter against the 4 auth tables + rateLimit
  const database = drizzleAdapter(getDb(), {
    provider: 'mysql',
    schema: { user, session, account, verification, rateLimit },
  });

  // 🔐 plugin-aware instance
  return betterAuth({
    // 🔑 explicit secret so Better Auth never uses its hardcoded fallback
    secret,
    // 🔗 canonical URL in Production; unset on Preview
    baseURL: getAuthBaseURL(),
    // 🗄️
    database,
    // 🛡️ cookies, CSRF, sessions, passwords, rate limits
    ...getAuthSecurityConfig(),
    // 🍪 nextCookies MUST stay last so Server Actions can Set-Cookie
    plugins: [nextCookies()],
  });
}


// 🔐 inferred Better Auth instance (includes `nextCookies`)
type AbAuth = ReturnType<typeof createAuthInstance>;


/**
 * `readEnv` - trimmed env value, or undefined when missing / blank 🔎
 *
 * @param { string | undefined } value
 * @returns { string | undefined }
 */
function readEnv(value: string | undefined): string | undefined {
  // ✂️
  const trimmed = value?.trim();
  // 🚫 blank counts as unset
  return trimmed ? trimmed : undefined;
}


/**
 * `isProductionRuntime` - true under `next start` / Vercel production builds 🏭
 *
 * @returns { boolean }
 */
function isProductionRuntime(): boolean {
  // 🏭
  return process.env.NODE_ENV === 'production';
}


/**
 * `readAuthSecret` - validated BETTER_AUTH_SECRET, or undefined 🔑
 *
 * Never returns a hardcoded fallback. Short secrets fail closed.
 *
 * @returns { string | undefined }
 */
export function readAuthSecret(): string | undefined {
  // 🔑
  const secret = readEnv(process.env.BETTER_AUTH_SECRET);
  // 🚫 missing
  if (!secret) return undefined;
  // 🚫 too short for HMAC / cookie signing
  if (secret.length < AUTH_MIN_SECRET_LENGTH) return undefined;
  // 🚫 reject Better Auth's published default even if someone pasted it
  if (secret === BETTER_AUTH_DEFAULT_SECRET) return undefined;
  // ✅
  return secret;
}


/**
 * `isAuthConfigured` - true when TiDB and a strong secret are both present ✅
 *
 * Safe at import / build time: never throws.
 *
 * @returns { boolean }
 */
export function isAuthConfigured(): boolean {
  // 🗄️ + 🔑
  return isDatabaseConfigured() && readAuthSecret() !== undefined;
}


/**
 * `parseExactOrigin` - http(s) origin with no path, or undefined 🌐
 *
 * Rejects wildcards (`*`, `*.vercel.app`) and non-URL strings.
 *
 * @param { string } raw
 * @returns { string | undefined }
 */
export function parseExactOrigin(raw: string): string | undefined {
  // ✂️
  const trimmed = raw.trim();
  // 🚫 empty or wildcard
  if (!trimmed || trimmed.includes('*')) return undefined;
  try {
    // 🌐 URL parser
    const url = new URL(trimmed);
    // 🚫 only http(s)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined;
    // 🚫 production cookies / CSRF origins must be HTTPS
    if (isProductionRuntime() && url.protocol !== 'https:') return undefined;
    // 🎯 origin only (scheme + host + port)
    return url.origin;
  } catch {
    // 🚫 not a URL
    return undefined;
  }
}


/**
 * `getTrustedOrigins` - exact CSRF / Origin allowlist 🛡️
 *
 * Always includes the production site. Adds localhost:3017 only outside
 * production. Merges BETTER_AUTH_URL, NEXT_PUBLIC_APP_URL and VERCEL_URL
 * when they parse as exact origins. Never includes `*` or `*.vercel.app`.
 *
 * @returns { string[] }
 */
export function getTrustedOrigins(): string[] {
  // 📦 insertion-ordered unique origins
  const origins = new Set<string>();
  // 🌍 production site is always trusted
  origins.add(AUTH_PRODUCTION_ORIGIN);
  // 🧪 localhost only in dev / test
  if (!isProductionRuntime()) origins.add(AUTH_DEV_ORIGIN);

  // 🔗 optional configured URLs
  for (const raw of [
    process.env.BETTER_AUTH_URL,
    process.env.NEXT_PUBLIC_APP_URL,
  ]) {
    // ⏭️ skip unset
    if (!raw) continue;
    // 🎯 exact origin or skip
    const origin = parseExactOrigin(raw);
    if (origin) origins.add(origin);
  }

  // ▲ Vercel injects VERCEL_URL as host only (no scheme) on Preview / Production
  const vercelHost = readEnv(process.env.VERCEL_URL);
  if (vercelHost && !vercelHost.includes('*')) {
    // 🔒 Vercel deployments are HTTPS
    const origin = parseExactOrigin(`https://${vercelHost.replace(/^https?:\/\//, '')}`);
    if (origin) origins.add(origin);
  }

  // 📋
  return [...origins];
}


/**
 * `getAuthBaseURL` - canonical BETTER_AUTH_URL, or undefined on Preview 🔗
 *
 * Production should set `https://ab-elements.vercel.app`. Preview leaves it
 * unset so Better Auth can infer the request origin.
 *
 * @returns { string | undefined }
 */
export function getAuthBaseURL(): string | undefined {
  // 🔗
  const raw = readEnv(process.env.BETTER_AUTH_URL);
  // 🚫 unset (Preview)
  if (!raw) return undefined;
  // 🎯 must be an exact origin
  return parseExactOrigin(raw);
}


/**
 * `getAuthSecurityConfig` - cookie, CSRF, session, password and rate-limit options 🛡️
 *
 * Pure: does not open TiDB and does not construct Better Auth. Unit tests
 * read this without env vars.
 *
 * @returns { object }
 */
export function getAuthSecurityConfig() {
  // 🏭 Secure cookies only in production
  const secure = isProductionRuntime();

  return {
    // 📧 email + password (UI forms land in 0.2.47)
    emailAndPassword: {
      enabled: true,
      minPasswordLength: AUTH_MIN_PASSWORD_LENGTH,
      maxPasswordLength: AUTH_MAX_PASSWORD_LENGTH,
      // ✉️ 0.2.48 (Resend): set `requireEmailVerification: true` once mail works
      requireEmailVerification: false,
      autoSignIn: true,
    },
    // ⌛ bounded server-side sessions
    session: {
      expiresIn: AUTH_SESSION_EXPIRES_IN,
      updateAge: AUTH_SESSION_UPDATE_AGE,
      cookieCache: {
        enabled: true,
        maxAge: AUTH_COOKIE_CACHE_MAX_AGE,
        // 🔏 HMAC-signed compact cache (not an unsigned blob)
        strategy: 'compact' as const,
      },
    },
    // 🚦 database-backed limiter (TiDB `rate_limit`; memory is not shared on Vercel)
    rateLimit: {
      enabled: true,
      storage: 'database' as const,
      modelName: 'rateLimit',
      window: AUTH_RATE_LIMIT_WINDOW,
      max: AUTH_RATE_LIMIT_MAX,
      customRules: {
        '/sign-in/email': { ...AUTH_SIGN_IN_RATE_LIMIT },
        '/sign-up/email': { ...AUTH_SIGN_UP_RATE_LIMIT },
      },
    },
    // 🛡️ CSRF / Origin checks stay on
    trustedOrigins: getTrustedOrigins(),
    advanced: {
      useSecureCookies: secure,
      disableCSRFCheck: false,
      disableOriginCheck: false,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: 'lax' as const,
        path: '/',
        secure,
      },
      // ▲ Vercel sets x-forwarded-for; list only that header
      ipAddress: {
        ipAddressHeaders: ['x-forwarded-for'],
      },
    },
  };
}


/**
 * `getAuth` - lazily construct and cache the Better Auth server 🔐
 *
 * Throws a generic error when called unconfigured. Callers that serve HTTP
 * should check `isAuthConfigured()` first and return 503.
 *
 * @returns { AbAuth }
 */
export function getAuth(): AbAuth {
  // 🧊 reuse the process-wide instance
  if (cachedAuth) return cachedAuth;
  // 🚫 fail closed: no DB or no strong secret
  if (!isAuthConfigured()) {
    throw new Error('Authentication is not configured.');
  }
  // 🔐 construct once, on the first runtime call
  const auth = createAuthInstance();
  // 🧊 cache the constructed instance
  cachedAuth = auth;
  // ✅
  return auth;
}


/**
 * `resetAuth` - drop the memoized instance (unit tests) 🧪
 *
 * @returns { void }
 */
export function resetAuth(): void {
  // 🧹 next getAuth() rebuilds from current env
  cachedAuth = undefined;
}
