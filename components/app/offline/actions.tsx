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
* @name: abElements Offline Actions
* @file: components/app/offline/actions.tsx
* @type: TypeScript + JSX (client)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> <OfflineActions tryAgain="Try again" backHome="Back to Home" homeHref="/" />
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


'use client';

// 📴 0.2.42: Try again reloads the current URL (the fallback keeps the address bar).
//    `useAbOnline` (hooks 0.2.0) reloads once the browser reports a connection again,
//    so a visitor who reconnects does not have to tap Try again.

// REACT
import { useEffect, useRef, type ReactElement } from 'react';
// import the live online / offline hook from `ab-nextjs-hooks` 0.2.0 📶
import { useAbOnline } from 'ab-nextjs-hooks/useAbOnline';
// import the client AbIcon (svg prop keeps this island small) 🔣
import AbIcon from 'ab-nextjs-components/ab-icon';
// import the refresh + home glyphs from `ab-nextjs-icons` 0.3.1 🔣
import refresh from 'ab-nextjs-icons/ab-icons/icons/refresh';
import home from 'ab-nextjs-icons/ab-icons/icons/home';

// import the offline empty-state styles 🎨
import styles from './offline.module.css';


// 🧾 the props of `OfflineActions`
export type OfflineActionsProps = Readonly<{
  tryAgain: string; // 🔁 localized "Try again"
  backHome: string; // 🏠 localized "Back to Home"
  homeHref: string; // 🔗 `/` · `/fr` · `/es` · `/ru`
}>;


/**
 * `OfflineActions` - Client Component 📴
 *
 * Primary reloads. Secondary goes Home. Coming back online reloads once.
 *
 * @param { OfflineActionsProps } props
 * @returns { ReactElement }
 */
export default function OfflineActions({ tryAgain, backHome, homeHref }: OfflineActionsProps): ReactElement {
  // 📶 live connection (SSR / hydration assume online, then the real value)
  const online = useAbOnline();
  // 📌 remember that we painted while offline, so the first online paint does not reload
  const sawOffline = useRef(false);

  // 🔁 auto-recovery: offline → online reloads the page the visitor asked for
  //    0.2.44: wait a beat and re-read `navigator.onLine` so a brief flicker cannot
  //    abort Back to Home (`window.location.reload()` would cancel that navigation)
  useEffect(() => {
    // 📴 currently offline: remember it
    if (!online) {
      sawOffline.current = true; // 📌
      return; // 🛑
    }
    // 🟢 only recover after we actually painted offline
    if (!sawOffline.current) return; // 🛑 first online paint
    // ⏳ confirm the connection stayed up
    const id = window.setTimeout(() => {
      // 📶 still online: retry the original URL
      if (navigator.onLine) window.location.reload();
    }, 500);
    // 🧹 a flicker back offline cancels the reload
    return () => window.clearTimeout(id);
  }, [online]);

  // return the two actions
  return (
    <div className={styles.actions}>
      {/* 🔁 Try again: reload the current URL */}
      <button type="button" className={styles.primary} onClick={() => window.location.reload()}>
        <AbIcon name="refresh" svg={refresh} size={18} />
        {tryAgain}
      </button>
      {/* 🏠 Back to Home of this locale */}
      <a className={styles.secondary} href={homeHref}>
        <AbIcon name="home" svg={home} size={18} />
        {backHome}
      </a>
    </div>
  );
}
