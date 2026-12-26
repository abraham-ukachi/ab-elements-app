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
* @name: abElements iOS Add to Home Screen Tests
* @file: tests/unit/ios-a2hs.test.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm test tests/unit/ios-a2hs.test.ts
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📱 0.2.43: iOS Safari detection, standalone exclusion, localStorage dismiss,
//    G12 toast deferral, visual spec tokens, and localized install copy.

// import the file reader 📁
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
// import the test helpers 🧪
import { describe, expect, it } from 'vitest';
// import the detector + storage helpers 📱
import {
  IOS_A2HS_DISMISS_KEY,
  IOS_A2HS_LOGO_SRC,
  isIosSafari,
  isIosStandalone,
  readA2hsDismissed,
  shouldShowIosA2hsHint,
  writeA2hsDismissed,
} from '@/lib/ios-a2hs';


// 📂 read a repo file as text
const read = (file: string): string => readFileSync(join(process.cwd(), file), 'utf8');

// 🦁 iPhone Safari
const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
// 🦁 iPad Safari
const IPAD_SAFARI =
  'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
// 🦁 iPadOS 13+ desktop UA
const IPADOS_SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
// 🚫 other iOS browsers
const IPHONE_CHROME =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1';
const IPHONE_FIREFOX =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/121.0 Mobile/15E148 Safari/605.1.15';
const IPHONE_EDGE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 EdgiOS/120.0.2210.86 Mobile/15E148 Safari/604.1';
const IPHONE_OPERA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1 OPiOS/4.5.0';
// 💻 desktop Chrome
const DESKTOP_CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

// 🌍 locales
const LOCALES = ['en', 'fr', 'es', 'ru'] as const;

// 📖 Pwa messages
const pwaMessages = (locale: string): Record<string, string> =>
  JSON.parse(read(`messages/${locale}.json`)).Pwa as Record<string, string>;


// 🗄️ in-memory Storage slice
function memoryStorage(initial: Record<string, string> = {}): Pick<Storage, 'getItem' | 'setItem'> {
  const data = { ...initial };
  return {
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
    },
  };
}


describe('iOS Safari detection 🦁', () => {
  it('accepts iPhone, iPad and iPadOS Safari', () => {
    expect(isIosSafari({ userAgent: IPHONE_SAFARI })).toBe(true);
    expect(isIosSafari({ userAgent: IPAD_SAFARI })).toBe(true);
    expect(isIosSafari({ userAgent: IPADOS_SAFARI, platform: 'MacIntel', maxTouchPoints: 5 })).toBe(true);
  });

  it('rejects Chrome, Firefox, Edge and Opera on iOS', () => {
    expect(isIosSafari({ userAgent: IPHONE_CHROME })).toBe(false);
    expect(isIosSafari({ userAgent: IPHONE_FIREFOX })).toBe(false);
    expect(isIosSafari({ userAgent: IPHONE_EDGE })).toBe(false);
    expect(isIosSafari({ userAgent: IPHONE_OPERA })).toBe(false);
  });

  it('rejects desktop Chrome and a Mac without touch', () => {
    expect(isIosSafari({ userAgent: DESKTOP_CHROME })).toBe(false);
    expect(isIosSafari({ userAgent: IPADOS_SAFARI, platform: 'MacIntel', maxTouchPoints: 0 })).toBe(false);
  });

  it('treats navigator.standalone === true as installed', () => {
    expect(isIosStandalone({ userAgent: IPHONE_SAFARI, standalone: true })).toBe(true);
    expect(isIosStandalone({ userAgent: IPHONE_SAFARI, standalone: false })).toBe(false);
    expect(isIosStandalone({ userAgent: IPHONE_SAFARI })).toBe(false);
  });
});


describe('localStorage dismiss 🗄️', () => {
  it('reads and writes ab-ios-a2hs-dismissed', () => {
    const storage = memoryStorage();
    expect(IOS_A2HS_DISMISS_KEY).toBe('ab-ios-a2hs-dismissed');
    expect(readA2hsDismissed(storage)).toBe(false);
    expect(writeA2hsDismissed(storage)).toBe(true);
    expect(readA2hsDismissed(storage)).toBe(true);
    expect(storage.getItem(IOS_A2HS_DISMISS_KEY)).toBe('1');
  });
});


describe('hint visibility gate 🚦', () => {
  const safari = { userAgent: IPHONE_SAFARI, standalone: false };

  it('shows on iOS Safari when not dismissed and no update toast', () => {
    expect(shouldShowIosA2hsHint({ navigator: safari, dismissed: false, updateToastVisible: false })).toBe(true);
  });

  it('hides in standalone mode, after dismiss, and while the G12 toast is visible', () => {
    expect(shouldShowIosA2hsHint({ navigator: { ...safari, standalone: true }, dismissed: false, updateToastVisible: false })).toBe(false);
    expect(shouldShowIosA2hsHint({ navigator: safari, dismissed: true, updateToastVisible: false })).toBe(false);
    expect(shouldShowIosA2hsHint({ navigator: safari, dismissed: false, updateToastVisible: true })).toBe(false);
  });

  it('hides on Chrome for iOS', () => {
    expect(
      shouldShowIosA2hsHint({
        navigator: { userAgent: IPHONE_CHROME, standalone: false },
        dismissed: false,
        updateToastVisible: false,
      }),
    ).toBe(false);
  });
});


describe('hint wiring & visual spec 🎨', () => {
  it('uses the brand logo, share/close icons, and defers to the update toast', () => {
    const hint = read('components/app/pwa/ios-a2hs.tsx');
    expect(hint).toContain("from 'ab-nextjs-icons/ab-icons/icons/share'");
    expect(hint).toContain("from 'ab-nextjs-icons/ab-icons/icons/close'");
    expect(hint).toContain('PWA_UPDATE_TOAST_ID');
    expect(hint).toContain('useAbLocalStorage');
    expect(IOS_A2HS_LOGO_SRC).toBe('/_brand/ab-logo.svg');
    expect(read('public/_brand/ab-logo.svg')).toContain('#A67C52');
  });

  it('matches the floating banner spec', () => {
    const css = read('components/app/pwa/ios-a2hs.module.css');
    expect(css).toContain('bottom: calc(84px + 12px + env(safe-area-inset-bottom))');
    expect(css).toContain('left: 16px');
    expect(css).toContain('right: 16px');
    expect(css).toContain('max-width: 420px');
    expect(css).toContain('margin: 0 auto');
    expect(css).toContain('z-index: 50');
    expect(css).toContain('background: #ffffff');
    expect(css).toContain('background: #241b14');
    expect(css).toContain('border-radius: 14px');
    expect(css).toContain('padding: 12px 12px 12px 14px');
    expect(css).toContain('gap: 12px');
    expect(css).toContain('width: 36px');
    expect(css).toContain('border-radius: 9px');
    expect(css).toContain('#fff8f5');
    expect(css).toContain('width: 22px');
    expect(css).toContain('font-weight: 700');
    expect(css).toContain('font-size: 14px');
    expect(css).toContain('font-size: 13px');
    expect(css).toContain('width: 15px');
    expect(css).toContain('#88603d');
    expect(css).toContain('#d8b085');
    expect(css).toContain('width: 44px');
    expect(css).toContain('@media (hover: hover)');
    expect(css).toContain('outline: 2px solid');
  });
});


describe('install copy 🌐', () => {
  it('en uses Install AbElements and localizes fr / es / ru', () => {
    expect(pwaMessages('en').installTitle).toBe('Install AbElements');
    expect(pwaMessages('fr').installTitle).toBe('Installer AbElements');
    expect(pwaMessages('es').installTitle).toBe('Instalar AbElements');
    expect(pwaMessages('ru').installTitle).toBe('Установить AbElements');
    const en = pwaMessages('en');
    for (const locale of LOCALES.filter((code) => code !== 'en')) {
      expect(pwaMessages(locale).installShare, locale).not.toBe(en.installShare);
      expect(pwaMessages(locale).installHintAfter, locale).not.toBe(en.installHintAfter);
    }
  });
});
