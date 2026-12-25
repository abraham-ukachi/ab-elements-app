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
* @name: abElements iOS Add to Home Screen
* @file: lib/ios-a2hs.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> shouldShowIosA2hsHint({ ua, platform, maxTouchPoints, standalone, dismissed, updateToastVisible })
*    -|> IOS_A2HS_DISMISS_KEY // → `ab-ios-a2hs-dismissed`
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📱 0.2.43: detect iOS Safari (not Chrome / Firefox / Edge / Opera on iOS),
//    hide the hint in standalone mode, persist dismiss in localStorage, and
//    defer the banner while the G12 update toast is visible.


// 🔑 localStorage key: `'1'` means the visitor dismissed the hint
export const IOS_A2HS_DISMISS_KEY = 'ab-ios-a2hs-dismissed';

// 🖼️ brand mark in the 36×36 badge
export const IOS_A2HS_LOGO_SRC = '/_brand/ab-logo.svg';


// 🧭 the navigator slice the detector reads
export type IosSafariNavigatorLike = {
  userAgent: string; // 🧾
  platform?: string; // 💻 iPadOS 13+ reports MacIntel
  maxTouchPoints?: number; // 👆
  standalone?: boolean; // 📱 iOS home-screen launch
};


// 🎛️ inputs for the visibility gate
export type IosA2hsGate = {
  navigator: IosSafariNavigatorLike; // 🧭
  dismissed: boolean; // 🗄️ localStorage
  updateToastVisible: boolean; // 🍞 G12 toast
};


/**
 * `isIosDevice` - iPhone / iPad / iPod, including iPadOS desktop UA 📱
 *
 * @param { IosSafariNavigatorLike } nav
 * @returns { boolean }
 */
export function isIosDevice(nav: IosSafariNavigatorLike): boolean {
  // 🧾 classic iOS tokens
  if (/iPhone|iPad|iPod/.test(nav.userAgent)) return true;
  // 💻 iPadOS 13+ pretends to be a Mac, with touch
  return nav.platform === 'MacIntel' && (nav.maxTouchPoints ?? 0) > 1;
}


/**
 * `isIosNonSafariBrowser` - Chrome, Firefox, Edge or Opera on iOS 🚫
 *
 * Those browsers cannot Add to Home Screen the Safari way.
 *
 * @param { string } ua
 * @returns { boolean }
 */
export function isIosNonSafariBrowser(ua: string): boolean {
  // 🚫 CriOS · FxiOS · EdgiOS · OPiOS / OPT
  return /CriOS|FxiOS|EdgiOS|OPiOS|OPT\//.test(ua);
}


/**
 * `isIosSafari` - iOS device + Safari, excluding the other iOS browsers 🦁
 *
 * @param { IosSafariNavigatorLike } nav
 * @returns { boolean }
 */
export function isIosSafari(nav: IosSafariNavigatorLike): boolean {
  // 🚫 not an iOS device
  if (!isIosDevice(nav)) return false;
  // 🚫 Chrome / Firefox / Edge / Opera on iOS
  if (isIosNonSafariBrowser(nav.userAgent)) return false;
  // 🦁 Safari (and iPadOS Safari) keep `Safari` in the UA
  return /Safari/i.test(nav.userAgent);
}


/**
 * `isIosStandalone` - launched from the home screen (`navigator.standalone`) 📌
 *
 * @param { IosSafariNavigatorLike } nav
 * @returns { boolean }
 */
export function isIosStandalone(nav: IosSafariNavigatorLike): boolean {
  // 📱 iOS sets this only in standalone mode
  return nav.standalone === true;
}


/**
 * `readA2hsDismissed` - true when localStorage holds the dismiss flag 🗄️
 *
 * @param { Pick<Storage, 'getItem'> | null | undefined } storage
 * @returns { boolean }
 */
export function readA2hsDismissed(storage: Pick<Storage, 'getItem'> | null | undefined): boolean {
  // 🚫 no storage
  if (!storage) return false;
  // 🔑 `'1'` is dismissed
  try {
    return storage.getItem(IOS_A2HS_DISMISS_KEY) === '1';
  } catch {
    // 🙈 blocked storage
    return false;
  }
}


/**
 * `writeA2hsDismissed` - persist the dismiss flag ✍️
 *
 * @param { Pick<Storage, 'setItem'> | null | undefined } storage
 * @returns { boolean }
 */
export function writeA2hsDismissed(storage: Pick<Storage, 'setItem'> | null | undefined): boolean {
  // 🚫 no storage
  if (!storage) return false;
  // ✍️ `'1'`
  try {
    storage.setItem(IOS_A2HS_DISMISS_KEY, '1');
    return true;
  } catch {
    // 🙈 blocked storage
    return false;
  }
}


/**
 * `shouldShowIosA2hsHint` - Safari + not standalone + not dismissed + no G12 toast 🚦
 *
 * @param { IosA2hsGate } gate
 * @returns { boolean }
 */
export function shouldShowIosA2hsHint(gate: IosA2hsGate): boolean {
  // 🦁 iOS Safari only
  if (!isIosSafari(gate.navigator)) return false;
  // 📌 already installed
  if (isIosStandalone(gate.navigator)) return false;
  // 🗄️ visitor closed it
  if (gate.dismissed) return false;
  // 🍞 never overlap the update toast
  if (gate.updateToastVisible) return false;
  // ✅ show
  return true;
}
