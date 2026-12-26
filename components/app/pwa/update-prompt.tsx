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
* @name: abElements PWA Update Prompt
* @file: components/app/pwa/update-prompt.tsx
* @type: TypeScript + JSX (client)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> <PwaUpdatePrompt message="A new version is available" reloadLabel="Reload" />
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


'use client';

// 🍞 0.2.43 (G12): when Serwist has a waiting worker, show one persistent AbToast
//    via `useAbToastQueue`. Reload posts `{ type: 'SKIP_WAITING' }` and the page
//    reloads once on `controllerchange`. The shared toast id keeps a single prompt.

// REACT
import { useEffect, useRef, type ReactElement } from 'react';
// import the shared toast queue from `ab-nextjs-hooks` 0.2.0 🍞
import { useAbToastQueue } from 'ab-nextjs-hooks/useAbToastQueue';
// import the waiting-worker helpers 🛠️
import {
  PWA_UPDATE_TOAST_ID,
  postSkipWaiting,
  reloadOnceOnControllerChange,
  watchWaitingWorker,
  type WaitingWorkerLike,
} from '@/lib/pwa-update';


// 🧾 localized copy
export type PwaUpdatePromptProps = Readonly<{
  message: string; // 💬 "A new version is available"
  reloadLabel: string; // 🔁 "Reload"
}>;


/**
 * `PwaUpdatePrompt` - Client Component 🛠️
 *
 * Renders nothing itself: `AbToaster` paints the queued toast.
 *
 * @param { PwaUpdatePromptProps } props
 * @returns { ReactElement | null }
 */
export default function PwaUpdatePrompt({ message, reloadLabel }: PwaUpdatePromptProps): ReactElement | null {
  // 🍞 shared queue (AbToaster subscribes to the same store)
  const { show } = useAbToastQueue();
  // 👷 the waiting worker Reload will message
  const waitingRef = useRef<WaitingWorkerLike | null>(null);

  // 👂 watch Serwist's waiting worker for the lifetime of the shell
  useEffect(() => {
    // 🚫 no service workers (SSR / unsupported)
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    // 🌐 the container
    const sw = navigator.serviceWorker;
    // 🔁 reload once after the visitor taps Reload
    const reload = reloadOnceOnControllerChange(sw, () => window.location.reload());

    // 🍞 show (or refresh) the single update toast
    const prompt = (worker: WaitingWorkerLike): void => {
      // 📌 remember the worker
      waitingRef.current = worker;
      // 🍞 persistent toast with a Reload action; same id = one toast
      show({
        id: PWA_UPDATE_TOAST_ID, // 🔁 dedupe
        message, // 💬
        icon: 'refresh', // 🔄
        persistent: true, // 📌 stays until Reload / dismiss
        action: {
          label: reloadLabel, // 🔁
          onClick: () => {
            // 🔫 reload on the next controllerchange
            reload.arm();
            // 📨 `{ type: 'SKIP_WAITING' }`
            postSkipWaiting(waitingRef.current);
          },
        },
      });
    };

    // 👂 registration.waiting / waiting / updatefound
    const stop = watchWaitingWorker(sw, prompt);

    // 🧹
    return () => {
      stop(); // 👂
      reload.dispose(); // 🔁
    };
  }, [message, reloadLabel, show]);

  // 🙈 AbToaster paints the toast
  return null;
}
