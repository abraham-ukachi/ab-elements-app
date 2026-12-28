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
* @name: Better Auth Core Tests
* @file: tests/unit/auth.test.ts
* @type: TypeScript (Vitest)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm test tests/unit/auth.test.ts
*    -|>
*
* @since: 0.2.46
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🧪 Lazy Better Auth: import with env unset, trusted origins, cookies / CSRF /
//    rate limits, 503 on the catch-all route, and Drizzle adapter table wiring.

// NODE fs / path
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
// Vitest
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// Better Auth expected tables
import { getAuthTables } from 'better-auth/db';
// Drizzle table helpers
import { getTableColumns, getTableName } from 'drizzle-orm';
// schema tables
import { account, rateLimit, session, user, verification } from '../../database/schema';


// 📂 read a repo file as text
const read = (file: string): string => readFileSync(join(process.cwd(), file), 'utf8');

// 🔑 32+ character test secret (never a real credential)
const TEST_SECRET = 'unit-test-better-auth-secret-32b!';

// 🌍 originals so each test can restore process.env
const ORIGINAL_ENV = {
  DATABASE_URL: process.env.DATABASE_URL,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  VERCEL_URL: process.env.VERCEL_URL,
  NODE_ENV: process.env.NODE_ENV,
};


/**
 * `restoreEnv` - put process.env back after a test ♻️
 *
 * @returns { void }
 */
function restoreEnv(): void {
  // 🔁
  for (const [key, value] of Object.entries(ORIGINAL_ENV)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}


/**
 * `unsetAuthEnv` - drop every auth / DB env var 🚫
 *
 * @returns { void }
 */
function unsetAuthEnv(): void {
  // 🧹
  delete process.env.DATABASE_URL;
  delete process.env.BETTER_AUTH_SECRET;
  delete process.env.BETTER_AUTH_URL;
  delete process.env.NEXT_PUBLIC_APP_URL;
  delete process.env.VERCEL_URL;
}


// 🎭 mock next/headers so getServerSession can run in Node
vi.mock('next/headers', () => ({
  headers: async () => new Headers(),
}));


describe('🔐 lazy Better Auth init', () => {
  beforeEach(async () => {
    unsetAuthEnv();
    const { resetAuth } = await import('../../lib/auth');
    resetAuth();
  });

  afterEach(async () => {
    restoreEnv();
    const { resetAuth } = await import('../../lib/auth');
    resetAuth();
  });

  it('imports lib/auth, lib/auth-client, the route and the session helper with env unset', async () => {
    unsetAuthEnv();
    await expect(import('../../lib/auth')).resolves.toBeDefined();
    await expect(import('../../lib/auth-client')).resolves.toBeDefined();
    await expect(import('../../lib/auth-session')).resolves.toBeDefined();
    await expect(import('../../app/api/auth/[...all]/route')).resolves.toBeDefined();
  });

  it('reports isAuthConfigured() false when DATABASE_URL or the secret is missing / short', async () => {
    const { isAuthConfigured } = await import('../../lib/auth');
    unsetAuthEnv();
    expect(isAuthConfigured()).toBe(false);
    process.env.DATABASE_URL = 'mysql://user:pass@host:4000/ab_elements';
    expect(isAuthConfigured()).toBe(false);
    process.env.BETTER_AUTH_SECRET = 'too-short';
    expect(isAuthConfigured()).toBe(false);
    process.env.BETTER_AUTH_SECRET = TEST_SECRET;
    expect(isAuthConfigured()).toBe(true);
  });

  it('rejects Better Auth\'s published default secret', async () => {
    const { isAuthConfigured, BETTER_AUTH_DEFAULT_SECRET } = await import('../../lib/auth');
    process.env.DATABASE_URL = 'mysql://user:pass@host:4000/ab_elements';
    process.env.BETTER_AUTH_SECRET = BETTER_AUTH_DEFAULT_SECRET;
    expect(isAuthConfigured()).toBe(false);
  });

  it('throws a generic error from getAuth() when unconfigured', async () => {
    const { getAuth } = await import('../../lib/auth');
    unsetAuthEnv();
    expect(() => getAuth()).toThrow('Authentication is not configured.');
  });

  it('returns null from getServerSession() and getCurrentUser() when unconfigured', async () => {
    const { getServerSession, getCurrentUser } = await import('../../lib/auth-session');
    unsetAuthEnv();
    await expect(getServerSession()).resolves.toBeNull();
    await expect(getCurrentUser()).resolves.toBeNull();
  });
});


describe('🛡️ trustedOrigins', () => {
  beforeEach(() => {
    unsetAuthEnv();
  });

  afterEach(() => {
    restoreEnv();
  });

  it('defaults to the production origin and localhost:3017 outside production', async () => {
    const { getTrustedOrigins, AUTH_PRODUCTION_ORIGIN, AUTH_DEV_ORIGIN } = await import('../../lib/auth');
    vi.stubEnv('NODE_ENV', 'test');
    const origins = getTrustedOrigins();
    expect(origins).toContain(AUTH_PRODUCTION_ORIGIN);
    expect(origins).toContain(AUTH_DEV_ORIGIN);
    expect(origins.some((origin) => origin.includes('*'))).toBe(false);
    vi.unstubAllEnvs();
  });

  it('omits localhost:3017 in production', async () => {
    const { getTrustedOrigins, AUTH_DEV_ORIGIN, AUTH_PRODUCTION_ORIGIN } = await import('../../lib/auth');
    vi.stubEnv('NODE_ENV', 'production');
    const origins = getTrustedOrigins();
    expect(origins).toContain(AUTH_PRODUCTION_ORIGIN);
    expect(origins).not.toContain(AUTH_DEV_ORIGIN);
    vi.unstubAllEnvs();
  });

  it('merges exact BETTER_AUTH_URL and NEXT_PUBLIC_APP_URL origins and drops wildcards', async () => {
    const { getTrustedOrigins } = await import('../../lib/auth');
    vi.stubEnv('NODE_ENV', 'test');
    process.env.BETTER_AUTH_URL = 'https://preview.example.test/path';
    process.env.NEXT_PUBLIC_APP_URL = 'https://ab-elements.vercel.app';
    const origins = getTrustedOrigins();
    expect(origins).toContain('https://preview.example.test');
    expect(origins.filter((origin) => origin === 'https://ab-elements.vercel.app')).toHaveLength(1);
    process.env.BETTER_AUTH_URL = 'https://*.vercel.app';
    expect(getTrustedOrigins()).not.toContain('https://*.vercel.app');
    vi.unstubAllEnvs();
  });
});


describe('🍪 cookies, CSRF, passwords and rate limits', () => {
  afterEach(() => {
    restoreEnv();
    vi.unstubAllEnvs();
  });

  it('sets HttpOnly, SameSite=lax, Path=/, Secure in production, CSRF on', async () => {
    const { getAuthSecurityConfig } = await import('../../lib/auth');
    vi.stubEnv('NODE_ENV', 'production');
    const config = getAuthSecurityConfig();
    expect(config.advanced.defaultCookieAttributes).toMatchObject({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: true,
    });
    expect(config.advanced.useSecureCookies).toBe(true);
    expect(config.advanced.disableCSRFCheck).toBe(false);
    expect(config.advanced.disableOriginCheck).toBe(false);
  });

  it('keeps Secure cookies off in non-production so localhost HTTP still works', async () => {
    const { getAuthSecurityConfig } = await import('../../lib/auth');
    vi.stubEnv('NODE_ENV', 'test');
    const config = getAuthSecurityConfig();
    expect(config.advanced.useSecureCookies).toBe(false);
    expect(config.advanced.defaultCookieAttributes.secure).toBe(false);
  });

  it('uses a 7-day session, 1-day refresh and a signed 5-minute cookie cache', async () => {
    const { getAuthSecurityConfig } = await import('../../lib/auth');
    const config = getAuthSecurityConfig();
    expect(config.session.expiresIn).toBe(60 * 60 * 24 * 7);
    expect(config.session.updateAge).toBe(60 * 60 * 24);
    expect(config.session.cookieCache).toEqual({
      enabled: true,
      maxAge: 300,
      strategy: 'compact',
    });
  });

  it('enables email + password with min 12 / max 128 and leaves email verification for 0.2.48', async () => {
    const { getAuthSecurityConfig } = await import('../../lib/auth');
    const config = getAuthSecurityConfig();
    expect(config.emailAndPassword.enabled).toBe(true);
    expect(config.emailAndPassword.minPasswordLength).toBe(12);
    expect(config.emailAndPassword.maxPasswordLength).toBe(128);
    expect(config.emailAndPassword.requireEmailVerification).toBe(false);
    expect(read('lib/auth.ts')).toContain('requireEmailVerification: true');
    expect(read('lib/auth.ts')).not.toMatch(/password:\s*\{[^}]*hash/);
  });

  it('rate-limits auth endpoints in the database with tighter sign-in / sign-up rules', async () => {
    const { getAuthSecurityConfig } = await import('../../lib/auth');
    const config = getAuthSecurityConfig();
    expect(config.rateLimit.enabled).toBe(true);
    expect(config.rateLimit.storage).toBe('database');
    expect(config.rateLimit.modelName).toBe('rateLimit');
    expect(config.rateLimit.customRules['/sign-in/email']).toEqual({ window: 60, max: 8 });
    expect(config.rateLimit.customRules['/sign-up/email']).toEqual({ window: 60, max: 5 });
  });

  it('keeps nextCookies last and never disables CSRF in source', () => {
    const source = read('lib/auth.ts');
    expect(source).toContain('plugins: [nextCookies()]');
    expect(source).toContain('disableCSRFCheck: false');
    expect(source).not.toContain('disableCSRFCheck: true');
    expect(source).toContain('secret,');
    expect(source).not.toMatch(/secret:\s*['"]better-auth-secret/);
  });
});


describe('🗄️ Drizzle adapter wiring', () => {
  it('maps Better Auth fields onto user, session, account and verification', () => {
    const tables = getAuthTables({
      emailAndPassword: { enabled: true },
      rateLimit: { storage: 'database', enabled: true },
    });
    const mapping = {
      user,
      session,
      account,
      verification,
      rateLimit,
    } as const;

    for (const [model, table] of Object.entries(mapping)) {
      const expected = tables[model];
      expect(expected).toBeDefined();
      const columns = getTableColumns(table);
      for (const field of Object.keys(expected!.fields)) {
        expect(columns).toHaveProperty(field);
      }
      expect(columns).toHaveProperty('id');
    }

    expect(getTableName(rateLimit)).toBe('rate_limit');
    expect(getTableColumns(rateLimit).lastRequest.getSQLType()).toMatch(/bigint/i);
  });

  it('constructs drizzleAdapter with provider mysql and the five auth tables', () => {
    const source = read('lib/auth.ts');
    expect(source).toContain("provider: 'mysql'");
    expect(source).toContain('schema: { user, session, account, verification, rateLimit }');
    expect(source).toContain("from 'better-auth/adapters/drizzle'");
    expect(source).toContain('getDb()');
  });
});


describe('🚫 /api/auth 503 when unconfigured', () => {
  beforeEach(() => {
    unsetAuthEnv();
  });

  afterEach(() => {
    restoreEnv();
  });

  it('returns 503 JSON with Cache-Control no-store when DATABASE_URL is unset', async () => {
    process.env.BETTER_AUTH_SECRET = TEST_SECRET;
    delete process.env.DATABASE_URL;
    const { GET } = await import('../../app/api/auth/[...all]/route');
    const response = await GET(new Request('http://localhost:3017/api/auth/ok') as never);
    expect(response.status).toBe(503);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const body = await response.json();
    expect(body).toEqual({ error: 'Authentication is not configured.' });
    expect(JSON.stringify(body)).not.toMatch(/secret|DATABASE_URL|stack/i);
  });

  it('returns 503 JSON when BETTER_AUTH_SECRET is unset', async () => {
    process.env.DATABASE_URL = 'mysql://user:pass@host:4000/ab_elements';
    delete process.env.BETTER_AUTH_SECRET;
    const { POST } = await import('../../app/api/auth/[...all]/route');
    const response = await POST(new Request('http://localhost:3017/api/auth/sign-in/email', { method: 'POST' }) as never);
    expect(response.status).toBe(503);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    await expect(response.json()).resolves.toEqual({ error: 'Authentication is not configured.' });
  });

  it('exports only GET and POST plus route segment config', () => {
    const source = read('app/api/auth/[...all]/route.ts');
    expect(source).toContain('export async function GET');
    expect(source).toContain('export async function POST');
    expect(source).toContain('export const dynamic = \'force-dynamic\'');
    expect(source).toContain('export const runtime = \'nodejs\'');
    expect(source).not.toMatch(/export async function (PUT|PATCH|DELETE|OPTIONS)/);
    expect(source).not.toContain('console.error');
  });
});


describe('🌐 auth client', () => {
  it('creates a same-origin client with no hardcoded localhost baseURL or secrets', () => {
    const source = read('lib/auth-client.ts');
    expect(source).toContain('createAuthClient()');
    expect(source).not.toMatch(/baseURL\s*:/);
    expect(source).not.toMatch(/localhost:\d+/);
    expect(source).not.toContain('BETTER_AUTH_SECRET');
    expect(source).not.toContain("import 'server-only'");
    expect(source).not.toContain("from 'next/headers'");
    expect(source).not.toContain("from '@/lib/auth'");
    expect(source).not.toContain("from '@/lib/db'");
  });
});


describe('📴 service worker and headers', () => {
  it('never caches /api/auth/* in the service worker', () => {
    const sw = read('app/sw.ts');
    const authAt = sw.indexOf('const authCaching');
    const defaultAt = sw.indexOf('...defaultCache');
    expect(authAt).toBeGreaterThan(-1);
    expect(authAt).toBeLessThan(defaultAt);
    expect(sw).toContain('NetworkOnly');
    expect(sw).toContain("url.pathname.startsWith('/api/auth/')");
  });

  it('sends Cache-Control no-store on /api/auth/:path*', async () => {
    const { default: nextConfig } = await import('../../next.config');
    const rules = await nextConfig.headers!();
    const auth = rules.find((rule) => rule.source === '/api/auth/:path*');
    expect(auth?.headers).toEqual(
      expect.arrayContaining([{ key: 'Cache-Control', value: 'no-store' }]),
    );
  });
});
