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
* @name: abElements PWA Update Prompt Tests
* @file: tests/unit/pwa-update.test.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm test tests/unit/pwa-update.test.ts
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🛠️ 0.2.43: waiting-worker wiring, SKIP_WAITING, toast dedupe id, locale copy,
//    and the layout / package imports (AbToaster + useAbToastQueue, no app-local toast).

// import the file reader 📁
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
// import the test helpers 🧪
import { describe, expect, it, vi } from 'vitest';
// import the update helpers 🛠️
import {
  PWA_UPDATE_TOAST_ID,
  SKIP_WAITING_MESSAGE,
  postSkipWaiting,
  reloadOnceOnControllerChange,
  waitingWorkerOf,
  watchWaitingWorker,
  type WaitingRegistrationLike,
  type WaitingWorkerLike,
} from '@/lib/pwa-update';
// import the app manifest 📦
import packageJson from '@/package.json';


// 📂 read a repo file as text
const read = (file: string): string => readFileSync(join(process.cwd(), file), 'utf8');

// 🌍 locales
const LOCALES = ['en', 'fr', 'es', 'ru'] as const;

// 📖 Pwa messages of one locale
const pwaMessages = (locale: string): Record<string, string> =>
  JSON.parse(read(`messages/${locale}.json`)).Pwa as Record<string, string>;


// 👷 a fake waiting worker that records postMessage
function fakeWorker(): WaitingWorkerLike & { posted: unknown[] } {
  // 📨
  const posted: unknown[] = [];
  return {
    posted,
    postMessage: (message) => {
      posted.push(message); // 📨
    },
  };
}


// 📋 a fake registration
function fakeRegistration(waiting: WaitingWorkerLike | null): WaitingRegistrationLike & {
  emit: (type: string) => void;
} {
  // 👂
  const listeners = new Map<string, Set<() => void>>();
  return {
    waiting,
    installing: null,
    addEventListener: (type, listener) => {
      const set = listeners.get(type) ?? new Set();
      set.add(listener);
      listeners.set(type, set);
    },
    removeEventListener: (type, listener) => {
      listeners.get(type)?.delete(listener);
    },
    emit: (type) => {
      listeners.get(type)?.forEach((listener) => listener());
    },
  };
}


describe('SKIP_WAITING 📨', () => {
  it('posts { type: SKIP_WAITING } to the waiting worker', () => {
    // 👷
    const worker = fakeWorker();
    // ✅ posted
    expect(postSkipWaiting(worker)).toBe(true);
    expect(worker.posted).toEqual([SKIP_WAITING_MESSAGE]);
    expect(SKIP_WAITING_MESSAGE).toEqual({ type: 'SKIP_WAITING' });
  });

  it('returns false when nothing is waiting', () => {
    // 🚫
    expect(postSkipWaiting(null)).toBe(false);
    expect(postSkipWaiting(undefined)).toBe(false);
  });

  it('keeps skipWaiting false and documents SKIP_WAITING in app/sw.ts', () => {
    // 👷 Serwist handles the message when skipWaiting is false
    const sw = read('app/sw.ts');
    expect(sw).toMatch(/skipWaiting:\s*false/);
    expect(sw).toContain('SKIP_WAITING');
    expect(sw).toContain('addEventListeners');
  });
});


describe('waiting worker gate ⏸️', () => {
  it('ignores a waiting worker on the first visit (no controller)', () => {
    // 👷
    const worker = fakeWorker();
    const registration = fakeRegistration(worker);
    // 🚫 first install
    expect(waitingWorkerOf(registration, null)).toBeNull();
  });

  it('returns registration.waiting once a controller exists', () => {
    // 👷
    const worker = fakeWorker();
    const registration = fakeRegistration(worker);
    // ✅
    expect(waitingWorkerOf(registration, {})).toBe(worker);
  });

  it('watchWaitingWorker fires for registration.waiting and the waiting event', async () => {
    // 👷
    const worker = fakeWorker();
    const registration = fakeRegistration(worker);
    const seen: WaitingWorkerLike[] = [];
    // 🌐 fake container
    const sw = {
      controller: {},
      ready: Promise.resolve(registration),
      getRegistration: async () => registration,
      addEventListener: () => undefined,
    };
    // 👂
    const stop = watchWaitingWorker(sw, (found) => seen.push(found));
    // ⏳ ready / getRegistration is async
    await expect.poll(() => seen.length).toBe(1);
    expect(seen).toEqual([worker]);
    // 🔁 waiting event re-notifies (the toast id dedupes in the UI)
    registration.emit('waiting');
    expect(seen).toEqual([worker, worker]);
    // 🧹
    stop();
  });
});


describe('controllerchange reload 🔁', () => {
  it('reloads once after arm(), and ignores earlier controllerchange', () => {
    // 🔁
    const reload = vi.fn();
    const listeners = new Set<() => void>();
    const sw = {
      controller: {},
      getRegistration: async () => undefined,
      addEventListener: (_type: string, listener: () => void) => {
        listeners.add(listener);
      },
      removeEventListener: (_type: string, listener: () => void) => {
        listeners.delete(listener);
      },
    };
    const handle = reloadOnceOnControllerChange(sw, reload);
    // 🚫 first claim is not a Reload tap
    listeners.forEach((listener) => listener());
    expect(reload).not.toHaveBeenCalled();
    // 🔫 visitor tapped Reload
    handle.arm();
    listeners.forEach((listener) => listener());
    listeners.forEach((listener) => listener());
    // 1️⃣ once
    expect(reload).toHaveBeenCalledTimes(1);
    handle.dispose();
  });
});


describe('update prompt wiring 🍞', () => {
  it('uses AbToaster, AbToast path and useAbToastQueue from the Ab packages', () => {
    // 🧩 no app-local toast substitute
    const shell = read('components/app/pwa/shell.tsx');
    const prompt = read('components/app/pwa/update-prompt.tsx');
    expect(shell).toContain("from 'ab-nextjs-components/ab-toaster'");
    expect(shell).toContain('AbToaster');
    expect(prompt).toContain("from 'ab-nextjs-hooks/useAbToastQueue'");
    expect(prompt).toContain('PWA_UPDATE_TOAST_ID');
    expect(prompt).toContain('persistent: true');
    expect(prompt).toContain('postSkipWaiting');
    expect(PWA_UPDATE_TOAST_ID).toBe('ab-pwa-update');
  });

  it('mounts PwaShell from the locale layout', () => {
    // 🌍
    const layout = read('app/[locale]/layout.tsx');
    expect(layout).toContain('PwaShell');
    expect(layout).toContain('@/components/app/pwa/shell');
  });

  it('bumps ab-nextjs-components to ^0.9.0 and keeps hooks at ^0.2.0', () => {
    // 📦
    expect(packageJson.dependencies['ab-nextjs-components']).toBe('^0.9.0');
    expect(packageJson.dependencies['ab-nextjs-hooks']).toBe('^0.2.0');
    // ⏳ zero D33 pins
    expect(read('pnpm-workspace.yaml')).not.toMatch(/^minimumReleaseAgeExclude:/m);
  });
});


describe('Pwa messages 🌐', () => {
  it('en uses the spec update copy', () => {
    // 🇺🇸
    const en = pwaMessages('en');
    expect(en.updateAvailable).toBe('A new version is available');
    expect(en.reload).toBe('Reload');
    expect(en.installTitle).toBe('Install AbElements');
  });

  it('fr / es / ru keep the same keys and localize the update copy', () => {
    // 🇺🇸
    const en = pwaMessages('en');
    for (const locale of LOCALES.filter((code) => code !== 'en')) {
      const messages = pwaMessages(locale);
      expect(Object.keys(messages).sort(), locale).toEqual(Object.keys(en).sort());
      expect(messages.updateAvailable, locale).not.toBe(en.updateAvailable);
      expect(messages.reload, locale).not.toBe(en.reload);
      expect(messages.installTitle, locale).not.toBe(en.installTitle);
    }
    expect(pwaMessages('fr').updateAvailable).toBe('Une nouvelle version est disponible');
    expect(pwaMessages('es').updateAvailable).toBe('Hay una nueva versión disponible');
    expect(pwaMessages('ru').updateAvailable).toBe('Доступна новая версия');
  });
});
