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
* @name: Browse icons card
* @file: components/app/browse-icons/card.tsx
* @type: TypeScript + JSX
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> <BrowseIconsCard labels={labels} />
*    -|>
*
* @since: 0.2.38
*/


// 🔣 The Icons package page card. The whole card is the link. The arrow is decoration.


// ⚛️
import type { ReactElement } from 'react';
// 🔗
import { AbLink } from 'ab-nextjs-components/ab-link';
// 🔘 the same rounded medium scale as the copy buttons
import AbButton from 'ab-nextjs-components/ab-button';
// 🔣
import { AbIcon } from 'ab-nextjs-components/ab-icon';
// 🔣 ten sample glyphs, outlined
import home from 'ab-nextjs-icons/ab-icons/icons/home';
import search from 'ab-nextjs-icons/ab-icons/icons/search';
import palette from 'ab-nextjs-icons/ab-icons/icons/palette';
import bolt from 'ab-nextjs-icons/ab-icons/icons/bolt';
import favorite from 'ab-nextjs-icons/ab-icons/icons/favorite';
import rocket from 'ab-nextjs-icons/ab-icons/icons/rocket_launch';
import translate from 'ab-nextjs-icons/ab-icons/icons/translate';
import widgets from 'ab-nextjs-icons/ab-icons/icons/widgets';
import settings from 'ab-nextjs-icons/ab-icons/icons/settings';
import star from 'ab-nextjs-icons/ab-icons/icons/star';
import arrow from 'ab-nextjs-icons/ab-icons/icons/arrow_forward';
// 🎨
import styles from './card.module.css';


// 🔣 the row the card draws
const SAMPLES = [
  ['home', home], ['search', search], ['palette', palette], ['bolt', bolt], ['favorite', favorite],
  ['rocket_launch', rocket], ['translate', translate], ['widgets', widgets], ['settings', settings], ['star', star],
] as const;


// 🌍
export type BrowseIconsLabels = { title: string; meta: string; open: string };


/**
 * `BrowseIconsCard` - the link from the Icons package page to `/icons` 🔣
 *
 * @param { { labels: BrowseIconsLabels } } props
 * @returns { ReactElement }
 */
export default function BrowseIconsCard({ labels }: { labels: BrowseIconsLabels }): ReactElement {
  // 🔗 the card surface is a link. Open is the same rounded medium button as Copy JSX, and it is the named control.
  return (
    <div className={styles.card} data-ab-part="browse-card">
      <AbLink href="/icons" className={styles.hit} tabIndex={-1} aria-hidden="true" />
      <span className={styles.samples} data-ab-part="browse-samples" aria-hidden="true">
        {SAMPLES.map(([name, svg]) => <AbIcon key={name} name={name} svg={svg} size={24} />)}
      </span>
      {/* 📝 text on the left, Open on the right, until the card is under 480px */}
      <div className={styles.row} data-ab-part="browse-row">
        <span className={styles.copy} data-ab-part="browse-copy">
          <strong>{labels.title}</strong>
          <span>{labels.meta}</span>
        </span>
        <AbButton
          href="/icons"
          data-ab-part="browse-icons"
          type="filled"
          rounded={false}
          shape="rounded"
          size="md"
          className={styles.open}
          label={labels.open}
          endIcon={<AbIcon name="arrow_forward" svg={arrow} size={18} />}
        />
      </div>
    </div>
  );
}
