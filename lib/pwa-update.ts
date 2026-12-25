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
* @file: lib/pwa-update.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> watchWaitingWorker(navigator.serviceWorker, (worker) => prompt(worker))
*    -|> postSkipWaiting(worker) // → { type: 'SKIP_WAITING' }
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🛠️ 0.2.43 (G12): helpers that find Serwist's waiting worker, post SKIP_WAITING,
//    and keep a single update toast id so the prompt never stacks.


// 🆔 one toast id: `show({ id })` updates in place instead of stacking 🔁
export const PWA_UPDATE_TOAST_ID = 'ab-pwa-update';

// 📨 the message `app/sw.ts` (via Serwist) already handles when skipWaiting is false
export const SKIP_WAITING_MESSAGE = { type: 'SKIP_WAITING' } as const;


// 👷 a waiting worker only needs `postMessage` for the Reload action
export type WaitingWorkerLike = {
  postMessage: (message: typeof SKIP_WAITING_MESSAGE) => void; // 📨
};


// 📋 a registration slice the watcher reads (`waiting` + update events)
export type WaitingRegistrationLike = {
  waiting: WaitingWorkerLike | null; // ⏸️ Serwist's waiting worker
  installing: { state: string; addEventListener: (type: 'statechange', listener: () => void) => void } | null; // 🛠️
  addEventListener: (type: string, listener: () => void) => void; // 👂 updatefound / waiting
  removeEventListener?: (type: string, listener: () => void) => void; // 🧹
};


// 🌐 the container slice (`controller` + `getRegistration` + controllerchange)
export type ServiceWorkerContainerLike = {
  controller: unknown; // 🎮 present once a worker already controls the page
  ready?: Promise<WaitingRegistrationLike>; // ⏳ resolves after register
  getRegistration: () => Promise<WaitingRegistrationLike | undefined>; // 🔎
  addEventListener: (type: string, listener: () => void) => void; // 👂
  removeEventListener?: (type: string, listener: () => void) => void; // 🧹
};


/**
 * `postSkipWaiting` - ask the waiting worker to activate 📨
 *
 * @param { WaitingWorkerLike | null | undefined } worker
 * @returns { boolean } true when a worker received the message
 */
export function postSkipWaiting(worker: WaitingWorkerLike | null | undefined): boolean {
  // 🚫 nothing waiting
  if (!worker) return false;
  // 📨 Serwist calls skipWaiting() for `{ type: 'SKIP_WAITING' }`
  worker.postMessage(SKIP_WAITING_MESSAGE);
  // ✅ posted
  return true;
}


/**
 * `waitingWorkerOf` - the waiting worker, only after a controller already exists ⏸️
 *
 * The first install has no controller, so that visit must not show the reload toast.
 *
 * @param { WaitingRegistrationLike | undefined } registration
 * @param { unknown } controller
 * @returns { WaitingWorkerLike | null }
 */
export function waitingWorkerOf(
  registration: WaitingRegistrationLike | undefined,
  controller: unknown,
): WaitingWorkerLike | null {
  // 🚫 first visit: no controller yet
  if (!controller) return null;
  // ⏸️ Serwist's waiting worker, or none
  return registration?.waiting ?? null;
}


/**
 * `watchWaitingWorker` - call `onWaiting` for `registration.waiting` and later updates 👂
 *
 * Listens for `updatefound` → installing `installed`, the registration `waiting` event,
 * and an immediate `registration.waiting` check.
 *
 * @param { ServiceWorkerContainerLike } sw
 * @param { (worker: WaitingWorkerLike) => void } onWaiting
 * @returns { () => void } unsubscribe
 */
export function watchWaitingWorker(
  sw: ServiceWorkerContainerLike,
  onWaiting: (worker: WaitingWorkerLike) => void,
): () => void {
  // 🛑 flipped on unsubscribe so a late getRegistration cannot fire
  let cancelled = false;
  // 📌 the registration we attached listeners to
  let registration: WaitingRegistrationLike | undefined;

  // 🎯 notify when a waiting worker is ready and a controller already exists
  const consider = (): void => {
    // 🚫 unsubscribed
    if (cancelled) return;
    // 👷 the waiting worker, if this page is already controlled
    const worker = waitingWorkerOf(registration, sw.controller);
    // 📣 one prompt
    if (worker) onWaiting(worker);
  };

  // 🛠️ a new worker finished installing: it may now be waiting
  const onInstallingState = (): void => {
    // 📦 installed + controller → waiting
    if (registration?.installing?.state === 'installed') consider();
  };

  // 🔎 a new worker started installing
  const onUpdateFound = (): void => {
    // 👷 the installing worker
    const installing = registration?.installing;
    // 🚫 none
    if (!installing) return;
    // 👂 wait until it reaches installed
    installing.addEventListener('statechange', onInstallingState);
    // ⚡ already installed
    onInstallingState();
  };

  // 👂 newer browsers fire `waiting` on the registration
  const onWaitingEvent = (): void => {
    // 🎯 same gate as the initial check
    consider();
  };

  // 🔎 attach once the registration exists (retry on controllerchange if register is still in flight)
  const attach = async (): Promise<void> => {
    // ⏳ prefer `ready` so the first paint after register still sees the worker
    const found = sw.ready ? await sw.ready : await sw.getRegistration();
    // 🚫 unsubscribed while waiting
    if (cancelled) return;
    // 🚫 still nothing
    if (!found) return;
    // 🔁 already attached to this registration
    if (registration === found) {
      consider();
      return;
    }
    // 📌 keep it for consider()
    registration = found;
    // ⏸️ already waiting (reload after a deploy)
    consider();
    // 👂 later updates
    found.addEventListener('updatefound', onUpdateFound);
    // 👂 `waiting` event
    found.addEventListener('waiting', onWaitingEvent);
  };

  // 🚀 first try
  void attach();
  // 👂 a later claim means register finished
  const onControllerChange = (): void => {
    void attach();
  };
  sw.addEventListener('controllerchange', onControllerChange);

  // 🧹 detach
  return () => {
    // 🛑 ignore late work
    cancelled = true;
    // 🧹 registration listeners
    registration?.removeEventListener?.('updatefound', onUpdateFound);
    registration?.removeEventListener?.('waiting', onWaitingEvent);
    // 🧹 container listener
    sw.removeEventListener?.('controllerchange', onControllerChange);
  };
}


/**
 * `reloadOnceOnControllerChange` - reload a single time after SKIP_WAITING 🔁
 *
 * @param { ServiceWorkerContainerLike } sw
 * @param { () => void } reload
 * @returns { { arm: () => void; dispose: () => void } }
 */
export function reloadOnceOnControllerChange(
  sw: ServiceWorkerContainerLike,
  reload: () => void,
): { arm: () => void; dispose: () => void } {
  // 🔫 only reload after the visitor tapped Reload
  let armed = false;
  // 1️⃣ already reloaded
  let reloaded = false;

  // 👂 the new worker took control
  const onControllerChange = (): void => {
    // 🚫 not our Reload tap, or already reloaded
    if (!armed || reloaded) return;
    // 1️⃣ once
    reloaded = true;
    // 🔁 pick up the new assets
    reload();
  };

  // 👂 listen
  sw.addEventListener('controllerchange', onControllerChange);

  // 🎁 arm from the Reload click; dispose on unmount
  return {
    arm: () => {
      armed = true; // 🔫
    },
    dispose: () => {
      sw.removeEventListener?.('controllerchange', onControllerChange); // 🧹
    },
  };
}
