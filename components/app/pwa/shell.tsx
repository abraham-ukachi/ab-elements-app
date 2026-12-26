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
* @name: abElements PWA Shell
* @file: components/app/pwa/shell.tsx
* @type: TypeScript + JSX (client)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> <PwaShell />
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


'use client';

// 📱 0.2.43: locale-layout island. Mounts AbToaster (components 0.9.0), wires the
//    G12 update prompt, and paints the iOS Add to Home Screen hint.

// REACT
import type { ReactElement } from 'react';
// import the packaged toaster from `ab-nextjs-components` 0.9.0 🍞
import { AbToaster } from 'ab-nextjs-components/ab-toaster';
// import the client translations from `ab-nextjs-i18n` 🌐
import { useAbTranslations } from 'ab-nextjs-i18n';
// import the waiting-worker prompt 🛠️
import PwaUpdatePrompt from './update-prompt';
// import the iOS install hint 📱
import IosA2hsHint from './ios-a2hs';


/**
 * `PwaShell` - Client Component 📱
 *
 * Lives in the locale layout so every route shares one toaster and one hint.
 *
 * @returns { ReactElement }
 */
export default function PwaShell(): ReactElement {
  // 🌐 Pwa strings of the current locale
  const t = useAbTranslations('Pwa');

  // return the toaster, the invisible update watcher, and the iOS hint
  return (
    <>
      {/* 🍞 G12 viewport toaster */}
      <AbToaster label={t('notifications')} dismissLabel={t('dismissToast')} />
      {/* 🛠️ waiting worker → one update toast */}
      <PwaUpdatePrompt message={t('updateAvailable')} reloadLabel={t('reload')} />
      {/* 📱 iOS Safari Add to Home Screen */}
      <IosA2hsHint
        title={t('installTitle')}
        hintBefore={t('installHintBefore')}
        shareLabel={t('installShare')}
        hintAfter={t('installHintAfter')}
        dismissLabel={t('dismissInstall')}
      />
    </>
  );
}
