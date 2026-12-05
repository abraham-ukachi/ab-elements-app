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
* @name: Icon browser
* @file: components/app/icon-browser/browser.tsx
* @type: TypeScript + JSX
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> <IconBrowser catalog={catalog} labels={labels} />
*    -|>
*
* @since: 0.2.38
*/


// 🔣 The icon browser client (0.2.38). The name list arrives as props. The svg strings
//    are fetched once from /api/icons/glyphs so they stay out of the first-load JS.
//    Selection lives in the URL. Below 1180px the inspector is a right drawer.


'use client';

// ⚛️
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
// 🧭
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
// 📋 three independent copied flags
import { useAbClipboard } from 'ab-nextjs-hooks/useAbClipboard';
// 🔣 chrome glyphs (the grid glyphs come from the fetched payload)
import contentCopy from 'ab-nextjs-icons/ab-icons/icons/content_copy';
import check from 'ab-nextjs-icons/ab-icons/icons/check';
import tune from 'ab-nextjs-icons/ab-icons/icons/tune';
import search from 'ab-nextjs-icons/ab-icons/icons/search';
import close from 'ab-nextjs-icons/ab-icons/icons/close';
import shapes from 'ab-nextjs-icons/ab-icons/icons/shapes';
import code from 'ab-nextjs-icons/ab-icons/icons/code';
import download from 'ab-nextjs-icons/ab-icons/icons/download';
import package2 from 'ab-nextjs-icons/ab-icons/icons/package_2';
import info from 'ab-nextjs-icons/ab-icons/icons/info';
// 🧩
import { AbIcon, registerAbIcons } from 'ab-nextjs-components/ab-icon';
import AbButton from 'ab-nextjs-components/ab-button';
import AbIconButton from 'ab-nextjs-components/ab-icon-button';
import AbInput from 'ab-nextjs-components/ab-input';
import AbSlider from 'ab-nextjs-components/ab-slider';
import AbDrawer from 'ab-nextjs-components/ab-drawer';
// 🧱 the page panes (client twins: the selection state lives here)
import AbMainLayout from 'ab-nextjs-core/ab-main-layout';
import AbAsideLayout from 'ab-nextjs-core/ab-aside-layout';
// 📟 the shell's mobile / tablet bar
import { DocsMainBar } from '@/components/app/docs-shell';
// 📜 scroll the main pane, never the document
import { getAbMainScroller } from 'ab-nextjs-components/ab-toc';
// 🔣 rules
import {
  ICON_DEFAULT_WEIGHT,
  filterIcons,
  iconBrowserSearch,
  isIconWeight,
  moveIconGrid,
  parseIconBrowserState,
  type IconBrowserState,
  type IconRecord,
  type IconVariant,
  type IconWeight,
} from '@/lib/icon-browser';
// 🎨
import styles from './icon-browser.module.css';


// 🗂️ register the chrome glyphs once (outlined check is the copy confirmation)
registerAbIcons({
  content_copy: contentCopy, // 📋
  check, // ✅ outlined only
  tune, // 📏
  search, // 🔎
  close, // ✕ outlined
  shapes, // 🎚️ outlined and filled
  code, // 💻
  download, // ⬇️
  package_2: package2, // 📦
  info, // ℹ️
});


// 🌍 strings the server already translated
export type IconBrowserLabels = {
  title: string; // 🏷️
  lead: string; // 📝
  filter: string; // 🔎
  filterPlaceholder: string; // 🔎
  clear: string; // ✕
  variant: string; // 🎚️
  outlined: string; // 🖊️
  filled: string; // ⬛
  weight: string; // 📏
  grid: string; // 🔣
  empty: string; // 🫥
  inspector: string; // ℹ️
  close: string; // ✕
  copyJsx: string; // 💻
  copyImport: string; // 📦
  copySvg: string; // ⬇️
  copied: string; // ✅
  select: string; // 🎯 contains {name}
  none: string; // 🫥
  count: string; // 🔢 contains {count}
};


// 🖼️ one fetched glyph
type Glyph = { outlined: string; filled?: string };

// 🌍
type IconBrowserProps = {
  catalog: IconRecord[]; // 🔣
  labels: IconBrowserLabels; // 🌍
};


/**
 * `scrollCell` - keep a cell inside #main-content, not the document 📜
 *
 * @param { HTMLElement } cell
 * @returns { void }
 */
function scrollCell(cell: HTMLElement): void {
  // 📜 the pane scroller
  const scroller = getAbMainScroller() ?? document.getElementById('main-content');
  // 🫥
  if (!scroller || !scroller.contains(cell)) return;
  // 📐
  const box = scroller.getBoundingClientRect();
  // 📐
  const row = cell.getBoundingClientRect();
  // ↑ the cell is above the pane
  if (row.top < box.top) scroller.scrollTop -= box.top - row.top;
  // ↓ the cell is below the pane
  else if (row.bottom > box.bottom) scroller.scrollTop += row.bottom - box.bottom;
}


/**
 * `jsxFor` - the snippet the JSX button copies 💻
 *
 * @param { string } name
 * @param { IconVariant } variant
 * @param { IconWeight } weight
 * @returns { string }
 */
function jsxFor(name: string, variant: IconVariant, weight: IconWeight): string {
  // ⬛ only the filled variant is written out
  const variantAttr = variant === 'filled' ? ' variant="filled"' : '';
  // 💻
  return `<AbIcon name="${name}"${variantAttr} weight={${weight}} />`;
}


/**
 * `importFor` - the per-icon module import 📦
 *
 * @param { string } name
 * @returns { string }
 */
function importFor(name: string): string {
  // 📦
  return `import ${name} from 'ab-nextjs-icons/ab-icons/icons/${name}';`;
}


/**
 * `IconInspector` - the large glyph and the three copy buttons ℹ️
 *
 * @param { object } props
 * @returns { ReactElement }
 */
function IconInspector({
  icon, variant, weight, glyph, labels,
}: {
  icon: IconRecord; // 🔣
  variant: IconVariant; // 🎚️
  weight: IconWeight; // 📏
  glyph: Glyph | undefined; // 🖼️
  labels: IconBrowserLabels; // 🌍
}) {
  // 📋 one flag per button
  const jsxCopy = useAbClipboard();
  // 📋
  const importCopy = useAbClipboard();
  // 📋
  const svgCopy = useAbClipboard();
  // 🖼️ the drawing for this variant, or the outlined one
  const svg = variant === 'filled' ? (glyph?.filled || glyph?.outlined || '') : (glyph?.outlined || '');
  // ℹ️
  return (
    <div className={styles.inspector} data-ab-part="icon-inspector">
      {/* ℹ️ the heading names the aside and the drawer */}
      <h2 id="icon-inspector-title"><AbIcon name="info" svg={info} size={20} /> {labels.inspector}</h2>
      {/* 🖼️ */}
      <div className={styles.preview}>
        {glyph ? <AbIcon name={icon.name} variant={variant} weight={weight} size={96} svg={glyph} label={icon.name} /> : <span>{icon.name}</span>}
      </div>
      {/* 🏷️ */}
      <p><b>{icon.name}</b> · {variant === 'filled' ? labels.filled : labels.outlined} · {weight}</p>
      {/* 📋 */}
      <div className={styles.copies}>
        <AbButton
          type="outlined"
          label={jsxCopy.copied ? labels.copied : labels.copyJsx}
          startIcon={<AbIcon name={jsxCopy.copied ? 'check' : 'content_copy'} variant="outlined" svg={jsxCopy.copied ? check : contentCopy} />}
          onClick={() => { void jsxCopy.copy(jsxFor(icon.name, variant, weight)); }}
        />
        <AbButton
          type="outlined"
          label={importCopy.copied ? labels.copied : labels.copyImport}
          startIcon={<AbIcon name={importCopy.copied ? 'check' : 'package_2'} variant="outlined" svg={importCopy.copied ? check : package2} />}
          onClick={() => { void importCopy.copy(importFor(icon.name)); }}
        />
        <AbButton
          type="outlined"
          label={svgCopy.copied ? labels.copied : labels.copySvg}
          startIcon={<AbIcon name={svgCopy.copied ? 'check' : 'download'} variant="outlined" svg={svgCopy.copied ? check : download} />}
          onClick={() => { void svgCopy.copy(svg); }}
        />
        {/* ♿ the confirmation, once */}
        <span className="sr-only" aria-live="polite">{jsxCopy.copied || importCopy.copied || svgCopy.copied ? labels.copied : ''}</span>
      </div>
    </div>
  );
}


/**
 * `IconBrowser` - the filter, the grid and the inspector 🔣
 *
 * @param { IconBrowserProps } props
 * @returns { ReactElement }
 */
export default function IconBrowser({ catalog, labels }: IconBrowserProps) {
  // 🧭
  const router = useRouter();
  // 🧭
  const pathname = usePathname();
  // 🔗
  const params = useSearchParams();
  // 🔗 the shareable selection
  const state = useMemo(() => parseIconBrowserState(params, catalog), [params, catalog]);
  // 🔎 the filter is local (not in the URL)
  const [query, setQuery] = useState('');
  // 🖼️
  const [glyphs, setGlyphs] = useState<Record<string, Glyph> | null>(null);
  // 💻 true from 1180px, where the aside is on screen
  const [wide, setWide] = useState(false);
  // 📐 how many cells fit in a row
  const [columns, setColumns] = useState(4);
  // 🎯 the roving cell
  const [active, setActive] = useState(0);
  // 🔣 the grid element
  const gridRef = useRef<HTMLDivElement>(null);

  // 🔗 write the next selection without scrolling the document
  const write = useCallback((next: IconBrowserState) => {
    // 🔗
    router.replace(`${pathname}${iconBrowserSearch(next)}`, { scroll: false });
  }, [pathname, router]);

  // 🔎 the cells for this query and variant
  const visible = useMemo(() => filterIcons(catalog, query, state.variant), [catalog, query, state.variant]);

  // 🔣 the selected record, when it is still in the catalog
  const selected = catalog.find((icon) => icon.name === state.icon) ?? null;

  // 🖼️ fetch the svg payload once
  useEffect(() => {
    // 🚫 already loading or loaded
    let gone = false;
    // 🌐
    void fetch('/api/icons/glyphs')
      .then((response) => response.json())
      .then((file: { icons?: Record<string, Glyph> }) => {
        // 🔴 unmounted
        if (!gone) setGlyphs(file.icons ?? {});
      })
      .catch(() => {
        // 🫥 the names still render
        if (!gone) setGlyphs({});
      });
    // 🧹
    return () => { gone = true; };
  }, []);

  // 💻 track the aside breakpoint
  useEffect(() => {
    // 📐
    const media = window.matchMedia('(min-width: 1180px)');
    // 💻
    const apply = () => setWide(media.matches);
    // 💻
    apply();
    // 👂
    media.addEventListener('change', apply);
    // 🧹
    return () => media.removeEventListener('change', apply);
  }, []);

  // 📐 count the CSS columns
  useEffect(() => {
    // 🔣
    const grid = gridRef.current;
    // 🫥
    if (!grid) return;
    // 📐
    const measure = () => {
      // 📐
      const count = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length;
      // 📐
      setColumns(Math.max(1, count));
    };
    // 📐
    measure();
    // 👂
    const observer = new ResizeObserver(measure);
    // 👂
    observer.observe(grid);
    // 🧹
    return () => observer.disconnect();
  }, [visible.length]);

  // 🎯 the roving cell, kept inside the filtered list without an effect
  const safeActive = visible.length === 0 ? 0 : Math.min(active, visible.length - 1);

  /**
   * `onGridKey` - arrows, Home, End, PageUp, PageDown, Enter ⌨️
   *
   * @param { KeyboardEvent } event
   * @returns { void }
   */
  function onGridKey(event: KeyboardEvent<HTMLDivElement>): void {
    // ⌨️ the keys the math understands
    const moving = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp'];
    // 🚶
    if (moving.includes(event.key)) {
      // 🚫 don't scroll the document
      event.preventDefault();
      // 🎯
      const next = moveIconGrid(safeActive, columns, visible.length, event.key);
      // 🎯
      setActive(next);
      // 🎯 the button for that cell
      const cell = gridRef.current?.querySelector<HTMLButtonElement>(`[data-index="${next}"]`);
      // 🎯
      cell?.focus();
      // 📜
      if (cell) scrollCell(cell);
      return;
    }
    // ⏎ open the inspector on the active cell
    if (event.key === 'Enter' && visible[safeActive]) {
      // 🚫 the button's own click would also select; keep one path
      event.preventDefault();
      // 🔗
      write({ ...state, icon: visible[safeActive].name });
    }
  }

  // ℹ️ the inspector body, shared by the aside and the drawer
  const inspector = selected ? (
    <IconInspector icon={selected} variant={state.variant} weight={state.weight} glyph={glyphs?.[selected.name]} labels={labels} />
  ) : (
    <p>{labels.none}</p>
  );

  // 🔣 the scrolling column (the document itself stays put)
  const body = (
    <div>
      {/* 🏷️ */}
      <h1>{labels.title}</h1>
      {/* 📝 */}
      <p>{labels.lead}</p>
      {/* 🔎 📏 🎚️ */}
      <div className={styles.toolbar}>
        <div className={styles.filter}>
          {/* 🔎 */}
          <AbIcon name="search" svg={search} size={22} />
          <AbInput
            id="icon-filter"
            name="icon-filter"
            label={labels.filter}
            placeholder={labels.filterPlaceholder}
            value={query}
            onChange={(value) => setQuery(value ?? '')}
          />
          {/* ✕ only while a filter is typed */}
          {query ? <AbIconButton icon="close" label={labels.clear} onClick={() => setQuery('')} /> : null}
        </div>
        {/* 🎚️ outlined vs filled, the same shapes glyph in both variants */}
        <div className={styles.variants} role="group" aria-label={labels.variant} data-ab-part="icon-variant">
          <AbButton
            type={state.variant === 'outlined' ? 'filled' : 'outlined'}
            aria-pressed={state.variant === 'outlined'}
            label={labels.outlined}
            startIcon={<AbIcon name="shapes" variant="outlined" svg={shapes} />}
            onClick={() => write({ ...state, variant: 'outlined' })}
          />
          <AbButton
            type={state.variant === 'filled' ? 'filled' : 'outlined'}
            aria-pressed={state.variant === 'filled'}
            label={labels.filled}
            startIcon={<AbIcon name="shapes" variant="filled" svg={shapes} />}
            onClick={() => {
              // ↩️ an outlined-only selection cannot stay selected in the filled view
              const icon = selected && !selected.filled ? null : state.icon;
              // 🔗
              write({ ...state, variant: 'filled', icon });
            }}
          />
        </div>
        {/* 📏 */}
        <div className={styles.weight}>
          <AbIcon name="tune" svg={tune} size={22} />
          <AbSlider
            label={labels.weight}
            showLabel
            showValue
            min={100}
            max={700}
            step={100}
            value={state.weight}
            onChange={(value) => write({ ...state, weight: isIconWeight(value) ? value : ICON_DEFAULT_WEIGHT })}
          />
        </div>
      </div>
      {/* 🔢 */}
      <p>{labels.count.replaceAll('{count}', String(visible.length))}</p>
      {/* 🫥 */}
      {visible.length === 0 ? <p>{labels.empty}</p> : null}
      {/* 🔣 roving grid */}
      <div
        ref={gridRef}
        className={styles.grid}
        aria-label={labels.grid}
        data-ab-part="icon-grid"
        onKeyDown={onGridKey}
      >
        {visible.map((icon, index) => {
          // 🖼️
          const glyph = glyphs?.[icon.name];
          // 🎯
          const on = index === safeActive;
          // 🎯
          const chosen = icon.name === state.icon;
          // 🔣
          return (
            <button
              key={icon.name}
              id={`icon-cell-${icon.name}`}
              type="button"
              className={styles.cell}
              data-index={index}
              data-icon-name={icon.name}
              aria-current={chosen ? 'true' : undefined}
              aria-label={labels.select.replaceAll('{name}', icon.name)}
              tabIndex={on ? 0 : -1}
              onClick={() => { setActive(index); write({ ...state, icon: icon.name }); }}
              onFocus={() => setActive(index)}
            >
              {glyph ? <AbIcon name={icon.name} variant={state.variant} weight={state.weight} size={28} svg={glyph} /> : <span className={styles.name}>{icon.name}</span>}
              <span className={styles.name}>{icon.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  // 🧱 main pane + aside pane (the shell places them). The drawer covers < 1180px.
  return (
    <>
      <AbMainLayout
        id="main"
        orientation="vertical"
        pageName="icons"
        scrollerLabel={labels.grid}
        mainHeader={<DocsMainBar crumbs={[{ label: labels.title }]} asideToggle={false} />}
      >
        {body}
        <AbDrawer
          open={Boolean(selected) && !wide}
          onClose={() => write({ ...state, icon: null })}
          side="right"
          tier="aside"
          title={labels.inspector}
          closeLabel={labels.close}
          closeIcon={<AbIcon name="close" variant="outlined" svg={close} />}
          returnFocus={selected ? `#icon-cell-${selected.name}` : undefined}
        >
          {inspector}
        </AbDrawer>
      </AbMainLayout>
      {/* 💻 visible from 1180px; the shell hides this pane below that */}
      <AbAsideLayout orientation="vertical" aria-label={labels.inspector} pageName="icons">
        {inspector}
      </AbAsideLayout>
    </>
  );
}
