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
* @name: abElements Search Scroll
* @file: lib/search-scroll.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> scrollSearchHit('/docs/installation#requirements') // scrolls #main-content, then focuses the heading 📜
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📜 A search result with a hash scrolls the main pane (0.2.35).
//    The layout rule: the document never scrolls. `scrollToAbSection` gets `#main-content`
//    (`getAbMainScroller`), never `document.scrollingElement`. The outline's `useAbScrollSpy`
//    listens to that same pane, so the active `AbToc` row follows the scroll 📑.

// import the packaged scroller lookup 🔎
import { getAbMainScroller } from 'ab-nextjs-components/ab-toc';
// import the packaged section scroll 📜
import { scrollToAbSection } from 'ab-nextjs-hooks/useAbScrollSpy';


// ⏱️ how long to keep correcting after a click (client navigation mounts the target a frame or two later)
const SCROLL_WINDOW_MS = 800;


/**
 * `canTakeFocus` - true when the element can already be focused 🎯
 *
 * A `tabindex` of any value counts (including `-1`). Links need an href. The rest of the
 * usual controls are buttons and fields.
 *
 * @param { HTMLElement } el - the hash target
 * @returns { boolean }
 */
function canTakeFocus(el: HTMLElement): boolean {
  // 🔢 tabindex="-1" is already a programmatic target
  if (el.hasAttribute('tabindex')) return true;
  // 🔗
  if (el.tagName === 'A') return el.hasAttribute('href');
  // 🔘
  return el.tagName === 'BUTTON' || el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA';
}


/**
 * `focusSearchTarget` - move keyboard focus onto the hash target without scrolling 🎯
 *
 * Headings are not focusable until they get `tabindex="-1"`. `preventScroll` keeps the
 * pane where `scrollToAbSection` just put it.
 *
 * @param { HTMLElement } el - the element whose id is the fragment
 * @returns { void }
 */
function focusSearchTarget(el: HTMLElement): void {
  // 🏷️ only when nothing else can focus it
  if (!canTakeFocus(el)) el.setAttribute('tabindex', '-1');
  // 🎯 do not pull the pane back to the opener
  el.focus({ preventScroll: true });
}


/**
 * `scrollSearchHit` - scroll `#id` inside the main pane 📜
 *
 * No hash: nothing to do (a page result just navigates). The link itself is `AbLink` in the drawer.
 * If the browser also moved the document, put that scroll back to 0. The section scroll never uses it.
 * Once the target is in the pane, keyboard focus moves onto it (`tabindex="-1"` when it was not
 * focusable) with `preventScroll`, so Escape-from-search does not leave focus on `body`.
 *
 * @param { string } href - the unprefixed result href
 * @returns { void }
 */
export function scrollSearchHit(href: string): void {
  // 🔗 the fragment
  const hashAt = href.indexOf('#');
  // 🙅 a page result, or a bare `#`
  if (hashAt < 0 || hashAt >= href.length - 1) return;
  // ⚓ the heading id, decoded (`%20` is not an id)
  const id = decodeURIComponent(href.slice(hashAt + 1));
  // ⏱️ the first frame
  const started = typeof performance !== 'undefined' ? performance.now() : 0;
  // 🎯 focus once. Later frames only correct the scroll, so a following Tab is not stolen.
  let focused = false;
  // 🔁 try until the target is mounted, then keep the pane correct for a short window
  const step = (): void => {
    // 📜 the main pane, never the document
    const scroller = getAbMainScroller();
    // 🎯 the heading
    const target = typeof document !== 'undefined' ? document.getElementById(id) : null;
    // 📜 both exist: scroll the pane, then put focus on the heading
    if (scroller && target) {
      scrollToAbSection(id, { container: scroller, updateHash: true });
      // 🎯 one focus. `preventScroll` leaves the pane where the scroll just landed.
      if (!focused) {
        focusSearchTarget(target);
        focused = true;
      }
    }
    // 🪟 a browser hash jump can move the document; the layout rule wants that at 0
    const doc = typeof document !== 'undefined' ? document.scrollingElement : null;
    // 🪟 only when it is a different node from the pane we just scrolled
    if (doc && doc !== scroller) doc.scrollTop = 0;
    // ⏱️ keep going briefly so a late navigation still lands
    const now = typeof performance !== 'undefined' ? performance.now() : started + SCROLL_WINDOW_MS;
    // 🔁
    if (now - started < SCROLL_WINDOW_MS) requestAnimationFrame(step);
  };
  // 🖼️ after the click's navigation
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(step);
}
