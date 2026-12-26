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
* @name: abElements iOS Add to Home Screen Hint
* @file: components/app/pwa/ios-a2hs.tsx
* @type: TypeScript + JSX (client)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> <IosA2hsHint title="Install AbElements" hintBefore="Tap" shareLabel="Share" hintAfter="→ Add to Home Screen" dismissLabel="Dismiss install hint" />
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


'use client';

// 📱 0.2.43: iOS Safari install hint. Hidden in standalone mode, after a
//    localStorage dismiss, and whenever the G12 update toast is visible.

// REACT
import { useSyncExternalStore, type ReactElement } from 'react';
// NEXT
import Image from 'next/image';
// import the shared toast queue so the hint can defer to G12 🍞
import { useAbToastQueue } from 'ab-nextjs-hooks/useAbToastQueue';
// import localStorage helpers from `ab-nextjs-hooks` 🗄️
import { useAbLocalStorage } from 'ab-nextjs-hooks/useAbLocalStorage';
// import the client AbIcon 🔣
import AbIcon from 'ab-nextjs-components/ab-icon';
// import the share + close glyphs from `ab-nextjs-icons` 🔣
import share from 'ab-nextjs-icons/ab-icons/icons/share';
import close from 'ab-nextjs-icons/ab-icons/icons/close';
// import detection, the storage key and the visibility gate 📱
import {
  IOS_A2HS_DISMISS_KEY,
  IOS_A2HS_LOGO_SRC,
  shouldShowIosA2hsHint,
} from '@/lib/ios-a2hs';
// import the G12 toast id so deferral tracks that one toast 🍞
import { PWA_UPDATE_TOAST_ID } from '@/lib/pwa-update';
// import the banner styles 🎨
import styles from './ios-a2hs.module.css';


// ✍️ store the dismiss flag as raw `'1'` / `''` (not JSON) so a later visit can read it plainly
const serializeDismiss = (value: string): string => value;
// 📖 raw `'1'` / `''`
const deserializeDismiss = (raw: string): string => raw;
// 🖥️ hydration: server snapshot is false, client snapshot is true
const subscribeReady = (): (() => void) => () => undefined;
const getReadyClient = (): boolean => true;
const getReadyServer = (): boolean => false;


// 🧾 localized copy
export type IosA2hsHintProps = Readonly<{
  title: string; // 🏷️ "Install AbElements"
  hintBefore: string; // 💬 "Tap"
  shareLabel: string; // 💬 "Share"
  hintAfter: string; // 💬 "→ Add to Home Screen"
  dismissLabel: string; // ❌ accessible name
}>;


/**
 * `IosA2hsHint` - Client Component 📱
 *
 * @param { IosA2hsHintProps } props
 * @returns { ReactElement | null }
 */
export default function IosA2hsHint({
  title,
  hintBefore,
  shareLabel,
  hintAfter,
  dismissLabel,
}: IosA2hsHintProps): ReactElement | null {
  // 💧 wait until the client can read navigator (avoids a hydration mismatch)
  const ready = useSyncExternalStore(subscribeReady, getReadyClient, getReadyServer);
  // 🗄️ `'1'` after dismiss; empty string = still showing
  const [dismissed, setDismissed] = useAbLocalStorage<string>(IOS_A2HS_DISMISS_KEY, '', {
    serialize: serializeDismiss, // ✍️
    deserialize: deserializeDismiss, // 📖
  });
  // 🍞 live queue: hide while the update toast is up
  const { toasts } = useAbToastQueue();

  // 🙈 server / first paint
  if (!ready) return null;
  // 🚫 no window
  if (typeof navigator === 'undefined') return null;

  // 🍞 G12 toast currently visible?
  const updateToastVisible = toasts.some((toast) => toast.id === PWA_UPDATE_TOAST_ID);
  // 🚦 Safari + !standalone + not dismissed + no update toast
  const visible = shouldShowIosA2hsHint({
    navigator: navigator as Navigator & { standalone?: boolean },
    dismissed: dismissed === '1',
    updateToastVisible,
  });
  // 🙈 gated off
  if (!visible) return null;

  // return the floating banner
  return (
    <aside className={styles.banner} data-ab-ios-a2hs="" role="complementary" aria-label={title}>
      {/* 🏷️ 36×36 badge with the 22×22 brand mark */}
      <div className={styles.badge} aria-hidden="true">
        {/* 🖼️ `_brand/ab-logo.svg` (#A67C52) */}
        <Image className={styles.logo} src={IOS_A2HS_LOGO_SRC} alt="" width={22} height={22} unoptimized />
      </div>
      {/* 📝 title + Tap [share] Share → Add to Home Screen */}
      <div className={styles.copy}>
        <p className={styles.title}>{title}</p>
        <p className={styles.hint}>
          <span>{hintBefore}</span>
          <span className={styles.share} aria-hidden="true">
            <AbIcon name="share" svg={share} size={15} />
          </span>
          <span>{shareLabel}</span>
          <span>{hintAfter}</span>
        </p>
      </div>
      {/* ❌ 44×44 dismiss */}
      <button
        type="button"
        className={styles.dismiss}
        aria-label={dismissLabel}
        data-ab-ios-a2hs-dismiss=""
        onClick={() => setDismissed('1')}
      >
        <AbIcon name="close" svg={close} size={20} />
      </button>
    </aside>
  );
}
