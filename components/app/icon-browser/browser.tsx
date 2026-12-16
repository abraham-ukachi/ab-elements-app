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



// 🔣 The icon browser. Names arrive as props. SVG strings come from /api/icons/glyphs
//    so they stay out of the first-load JS. Selection lives in the URL.
//    The toolbar is a column below 768 so the filter cannot grow beside the variant.


'use client';

// ⚛️
import { useCallback, useMemo, useRef, useState, useEffect, type KeyboardEvent, type ReactElement } from 'react';
// 🧭
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
// 📋 one copied flag, so only one button says Copied
import { useAbClipboard } from 'ab-nextjs-hooks/useAbClipboard';
// 🔣 chrome glyphs (the grid glyphs come from the fetched payload)
import contentCopy from 'ab-nextjs-icons/ab-icons/icons/content_copy';
import check from 'ab-nextjs-icons/ab-icons/icons/check';
import tune from 'ab-nextjs-icons/ab-icons/icons/tune';
import search from 'ab-nextjs-icons/ab-icons/icons/search';
import close from 'ab-nextjs-icons/ab-icons/icons/close';
import star from 'ab-nextjs-icons/ab-icons/icons/star';
import code from 'ab-nextjs-icons/ab-icons/icons/code';
import package2 from 'ab-nextjs-icons/ab-icons/icons/package_2';
import github from 'ab-nextjs-icons/ab-icons/icons/github';
import interests from 'ab-nextjs-icons/ab-icons/icons/interests';
// 🧩
import { AbIcon, registerAbIcons } from 'ab-nextjs-components/ab-icon';
import AbButton from 'ab-nextjs-components/ab-button';
import AbIconButton from 'ab-nextjs-components/ab-icon-button';
import AbInput from 'ab-nextjs-components/ab-input';
import AbSlider from 'ab-nextjs-components/ab-slider';
import AbDrawer from 'ab-nextjs-components/ab-drawer';
import { AbLink } from 'ab-nextjs-components/ab-link';
// 🧱
import AbMainLayout from 'ab-nextjs-core/ab-main-layout';
import AbAsideLayout from 'ab-nextjs-core/ab-aside-layout';
// 📟
import { DocsMainBar } from '@/components/app/docs-shell';
// 📜
import { getAbMainScroller } from 'ab-nextjs-components/ab-toc';
// 🔣
import {
  ICON_DEFAULT_WEIGHT,
  filterIcons,
  iconCatalogCounts,
  iconBrowserSearch,
  iconJsx,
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


// 🗂️ register the chrome glyphs once
registerAbIcons({
  content_copy: contentCopy, // 📋
  check, // ✅
  tune, // 📏
  search, // 🔎
  close, // ✕
  star, // ⭐ outlined and filled
  code, // 💻 Copy SVG
  package_2: package2, // 📦
  github, // 🐙 the request link
  interests, // 🗂️ the empty-aside placeholder
});


// 🐙 a new icon is artwork, so the request goes to the icons repo
const ICON_REQUEST_URL = 'https://github.com/abraham-ukachi/ab-nextjs-icons/issues/new?title=Icon%20request';

// 📐 the size strip under the preview
const PREVIEW_SIZES = [16, 20, 24, 32, 40] as const;

// 📋 which copy button is showing Copied
type CopyKind = 'jsx' | 'import' | 'svg';


// 🌍 strings the server already translated
export type IconBrowserLabels = {
  title: string; // 🏷️
  lead: string; // 📝
  leadMobile: string; // 📱
  crumbPackages: string; // 🍞
  crumbIcons: string; // 🍞
  crumbAll: string; // 🍞
  breadcrumb: string; // 🍞
  filter: string; // 🔎
  filterPlaceholder: string; // 🔎
  hint: string; // ⌨ /
  clear: string; // ✕
  variant: string; // 🎚️
  outlined: string; // 🖊️
  filled: string; // ⬛
  weight: string; // 📏
  weightHint: string; // 📏
  weights: Record<string, string>; // 📏
  grid: string; // 🔣
  sort: string; // 🔤
  results: string; // 🔢 {count}
  matches: string; // 🔢 {count} {query}
  emptyTitle: string; // 🫥 {query}
  emptyHint: string; // 🫥
  request: string; // 🐙
  selected: string; // ℹ️
  close: string; // ✕
  copyJsx: string; // 💻
  copyImport: string; // 📦
  copySvg: string; // 💻
  copied: string; // ✅
  select: string; // 🎯 {name}
  none: string; // 🫥
  countLabel: string; // 🔢 {count}
  metaVariant: string; // 🎚️
  metaWeight: string; // 📏
  metaFilled: string; // ⬛
  available: string; // ✅
  outlinedOnly: string; // 🖊️
  fixedFilled: string; // ⬛
  sizes: string; // 📐
};


// 🖼️
type Glyph = { outlined: string; filled?: string };

// 🌍
type IconBrowserProps = {
  catalog: IconRecord[]; // 🔣
  labels: IconBrowserLabels; // 🌍
};


/**
 * `scrollCell` - keep a cell inside #main-content 📜
 *
 * @param { HTMLElement } cell
 * @returns { void }
 */
function scrollCell(cell: HTMLElement): void {
  // 📜
  const scroller = getAbMainScroller() ?? document.getElementById('main-content');
  // 🫥
  if (!scroller || !scroller.contains(cell)) return;
  // 📐
  const box = scroller.getBoundingClientRect();
  // 📐
  const row = cell.getBoundingClientRect();
  // ↑
  if (row.top < box.top) scroller.scrollTop -= box.top - row.top;
  // ↓
  else if (row.bottom > box.bottom) scroller.scrollTop += row.bottom - box.bottom;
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
 * `fill` - swap `{count}` and `{query}` in a translated line 🔢
 *
 * @param { string } template
 * @param { Record<string, string> } values
 * @returns { string }
 */
function fill(template: string, values: Record<string, string>): string {
  // 🔁
  return Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{${key}}`, value), template);
}


/**
 * `InspectorHeading` - the caption and the one h2 (the icon name) ℹ️
 *
 * @param { object } props
 * @returns { ReactElement }
 */
/**
 * `iconSnippet` - the JSX line, split into the mock's tag / attr / string colours 💻
 *
 * The text is the same string `iconJsx` copies. It wraps instead of scrolling.
 *
 * @param { string } name
 * @param { IconVariant } variant
 * @param { IconWeight } weight
 * @returns { ReactElement }
 */
function iconSnippet(name: string, variant: IconVariant, weight: IconWeight): ReactElement {
  // ⬛ filled drops the weight
  const extra = variant === 'filled'
    ? <><span className={styles.a}>variant</span><span className={styles.s}>=&quot;filled&quot;</span></>
    : <><span className={styles.a}>weight</span>{`={${weight}}`}</>;
  // 💻 `<AbIcon name="…" weight={…} />`
  return (
    <>
      <span className={styles.t}>&lt;AbIcon</span>
      {' '}
      <span className={styles.a}>name</span>
      <span className={styles.s}>=&quot;{name}&quot;</span>
      {' '}
      {extra}
      {' />'}
    </>
  );
}


function InspectorHeading({ id, name, caption }: { id: string; name: string; caption: string }): ReactElement {
  // ℹ️ the caption is not a heading
  return (
    <div className={styles.headingBlock}>
      <p className={styles.caption}>{caption}</p>
      <h2 id={id} className={styles.iconName}>{name}</h2>
    </div>
  );
}


/**
 * `InspectorBody` - preview, sizes, facts, snippet and the three copy buttons ℹ️
 *
 * @param { object } props
 * @returns { ReactElement }
 */
function InspectorBody({
  icon, variant, weight, glyph, labels,
}: {
  icon: IconRecord; // 🔣
  variant: IconVariant; // 🎚️
  weight: IconWeight; // 📏
  glyph: Glyph | undefined; // 🖼️
  labels: IconBrowserLabels; // 🌍
}): ReactElement {
  // 📋 one flag. The sage state follows it, so a second copy replaces the first.
  const clip = useAbClipboard({ resetAfter: 2000 });
  // ✅
  const [which, setWhich] = useState<CopyKind | null>(null);
  // ✅
  const shown: CopyKind | null = clip.copied ? which : null;
  // 🖼️ outlined, or the filled drawing when this name has one
  const svg = variant === 'filled' ? (glyph?.filled || glyph?.outlined || '') : (glyph?.outlined || '');
  // 📏 "200 · ExtraLight", or the filled line
  const weightLine = variant === 'filled' ? labels.fixedFilled : `${weight} · ${labels.weights[String(weight)] ?? ''}`;
  // ⬛
  const filledLine = icon.filled ? labels.available : labels.outlinedOnly;

  /**
   * `onCopy` - copy one string and mark that button 📋
   *
   * @param { CopyKind } kind
   * @param { string } text
   * @returns { Promise<void> }
   */
  async function onCopy(kind: CopyKind, text: string): Promise<void> {
    // ✅ this one, and only this one
    setWhich(kind);
    // 📋
    await clip.copy(text);
  }

  // ℹ️
  return (
    <div className={styles.inspector} data-ab-part="icon-inspector">
      {/* 🖼️ 96px on the dot grid */}
      <div className={styles.preview}>
        {glyph ? <AbIcon name={icon.name} variant={variant} weight={variant === 'filled' ? undefined : weight} size={96} svg={glyph} label={icon.name} /> : null}
      </div>
      {/* 📐 */}
      <ul className={styles.sizes} aria-label={labels.sizes}>
        {PREVIEW_SIZES.map((size) => (
          <li key={size}>
            {glyph ? <AbIcon name={icon.name} variant={variant} weight={variant === 'filled' ? undefined : weight} size={size} svg={glyph} /> : null}
            <span>{size}</span>
          </li>
        ))}
      </ul>
      {/* 🏷️ */}
      <dl className={styles.meta}>
        <dt>{labels.metaVariant}</dt>
        <dd>{variant === 'filled' ? labels.filled : labels.outlined}</dd>
        <dt>{labels.metaWeight}</dt>
        <dd>{weightLine}</dd>
        <dt>{labels.metaFilled}</dt>
        <dd>{filledLine}</dd>
      </dl>
      {/* 💻 wraps, so the whole line is readable. The colours are the snippet tokens. */}
      <pre className={styles.snippet} tabIndex={0} aria-label={labels.copyJsx} data-ab-part="icon-snippet">
        <code>{iconSnippet(icon.name, variant, weight)}</code>
      </pre>
      {/* 📋 */}
      <div className={styles.copies}>
        {/* 📋 one package scale for all three (`shape="rounded"` `size="md"`: weight 650).
            Height and padding come from the button tokens on `.copies` (44px, 14px). The package
            still hard-codes the type: 14px from 768px up, 14.5px below, line-height 1, gap 6px.
            Dark primary stays `--ab-color-btn` (#8b6340), not the accent text. */}
        <AbButton
          type="filled"
          rounded={false}
          shape="rounded"
          size="md"
          className={shown === 'jsx' ? styles.copied : undefined}
          label={shown === 'jsx' ? labels.copied : labels.copyJsx}
          startIcon={<AbIcon name={shown === 'jsx' ? 'check' : 'content_copy'} variant="outlined" svg={shown === 'jsx' ? check : contentCopy} size={18} />}
          onClick={() => { void onCopy('jsx', iconJsx(icon.name, variant, weight)); }}
        />
        <AbButton
          type="secondary"
          rounded={false}
          shape="rounded"
          size="md"
          className={shown === 'import' ? styles.copied : undefined}
          label={shown === 'import' ? labels.copied : labels.copyImport}
          startIcon={<AbIcon name={shown === 'import' ? 'check' : 'package_2'} variant="outlined" svg={shown === 'import' ? check : package2} size={18} />}
          onClick={() => { void onCopy('import', importFor(icon.name)); }}
        />
        <AbButton
          type="secondary"
          rounded={false}
          shape="rounded"
          size="md"
          className={shown === 'svg' ? styles.copied : undefined}
          label={shown === 'svg' ? labels.copied : labels.copySvg}
          startIcon={<AbIcon name={shown === 'svg' ? 'check' : 'code'} variant="outlined" svg={shown === 'svg' ? check : code} size={18} />}
          onClick={() => { void onCopy('svg', svg); }}
        />
        {/* ♿ one announcement */}
        <span className="sr-only" aria-live="polite">{shown ? labels.copied : ''}</span>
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
export default function IconBrowser({ catalog, labels }: IconBrowserProps): ReactElement {
  // 🧭
  const router = useRouter();
  // 🧭
  const pathname = usePathname();
  // 🔗
  const params = useSearchParams();
  // 🔗
  const state = useMemo(() => parseIconBrowserState(params, catalog), [params, catalog]);
  // 🔎 local, so clearing it keeps the selection
  const [query, setQuery] = useState('');
  // 🖼️
  const [glyphs, setGlyphs] = useState<Record<string, Glyph> | null>(null);
  // 💻 false until matchMedia runs. Opening the drawer before that puts it on screen next to the aside at ≥ 1180.
  const [wide, setWide] = useState(false);
  // ⏳ the breakpoint is known. The drawer stays closed until then.
  const [breakpointReady, setBreakpointReady] = useState(false);
  // 📐
  const [columns, setColumns] = useState(4);
  // 🎯
  const [active, setActive] = useState(0);
  // 🔣
  const gridRef = useRef<HTMLDivElement>(null);

  // 🔗
  const write = useCallback((next: IconBrowserState) => {
    // 🔗
    router.replace(`${pathname}${iconBrowserSearch(next)}`, { scroll: false });
  }, [pathname, router]);

  // 🔎 A–Z for this query and variant
  const visible = useMemo(() => filterIcons(catalog, query, state.variant), [catalog, query, state.variant]);
  // 🔣
  const selected = catalog.find((icon) => icon.name === state.icon) ?? null;
  // 🔢 the chip is the variant total, not the filtered count. Both totals come from the catalog.
  const catalogCounts = useMemo(() => iconCatalogCounts(catalog), [catalog]);
  const variantTotal = state.variant === 'filled' ? catalogCounts.filled : catalogCounts.outlined;
  // 🔢
  const resultsText = query.trim()
    ? fill(labels.matches, { count: String(visible.length), query: query.trim() })
    : fill(labels.results, { count: String(variantTotal) });

  // 🖼️
  useEffect(() => {
    // 🚫
    let gone = false;
    // 🌐
    void fetch('/api/icons/glyphs')
      .then((response) => response.json())
      .then((file: { icons?: Record<string, Glyph> }) => {
        // 🔴
        if (!gone) setGlyphs(file.icons ?? {});
      })
      .catch(() => {
        // 🫥
        if (!gone) setGlyphs({});
      });
    // 🧹
    return () => { gone = true; };
  }, []);

  // 💻
  useEffect(() => {
    // 📐
    const media = window.matchMedia('(min-width: 1180px)');
    // 💻
    const apply = () => {
      // 💻 the width, and the signal that the drawer may open
      setWide(media.matches);
      setBreakpointReady(true);
    };
    // 💻
    apply();
    // 👂
    media.addEventListener('change', apply);
    // 🧹
    return () => media.removeEventListener('change', apply);
  }, []);

  // 📐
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

  // 🎯
  const safeActive = visible.length === 0 ? 0 : Math.min(active, visible.length - 1);
  // 📐 rows for the grid role. display:contents keeps the CSS grid.
  const rowSize = Math.max(columns, 1);

  /**
   * `onGridKey` - arrows, Home, End, PageUp, PageDown, Enter ⌨️
   *
   * @param { KeyboardEvent } event
   * @returns { void }
   */
  function onGridKey(event: KeyboardEvent<HTMLDivElement>): void {
    // ⌨️
    const moving = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp'];
    // 🚶
    if (moving.includes(event.key)) {
      // 🚫
      event.preventDefault();
      // 🎯
      const next = moveIconGrid(safeActive, columns, visible.length, event.key);
      // 🎯
      setActive(next);
      // 🎯
      const cell = gridRef.current?.querySelector<HTMLButtonElement>(`[data-index="${next}"]`);
      // 🎯
      cell?.focus();
      // 📜
      if (cell) scrollCell(cell);
      return;
    }
    // ⏎ Space already clicks the button
    if (event.key === 'Enter' && visible[safeActive]) {
      // 🚫
      event.preventDefault();
      // 🔗 below 1180 this opens the drawer, because a selection does
      write({ ...state, icon: visible[safeActive].name });
    }
  }

  // ℹ️ shared body. The aside and the drawer each have their own h2.
  const body = selected ? (
    <InspectorBody icon={selected} variant={state.variant} weight={state.weight} glyph={glyphs?.[selected.name]} labels={labels} />
  ) : null;

  // 🍞 tablet bar (768–1179). Desktop draws the same trail in the page.
  const crumbs = [
    { label: labels.crumbPackages, href: '/#packages' },
    { label: labels.crumbIcons, href: '/docs/packages/icons' },
    { label: labels.crumbAll },
  ];

  // 🔣
  return (
    <>
      <AbMainLayout
        id="main"
        orientation="vertical"
        pageName="icons"
        scrollerLabel={labels.grid}
        mainHeader={<DocsMainBar crumbs={crumbs} asideToggle={false} />}
      >
        <div className={styles.page}>
          {/* 🍞 from 1180. Below that the main header owns the trail, and phones keep the mock's header. */}
          <nav className={styles.crumbs} aria-label={labels.breadcrumb} data-ab-part="icon-crumbs">
            <AbLink href="/#packages">{labels.crumbPackages}</AbLink>
            <span aria-hidden="true">›</span>
            <AbLink href="/docs/packages/icons">{labels.crumbIcons}</AbLink>
            <span aria-hidden="true">›</span>
            <b>{labels.crumbAll}</b>
          </nav>
          {/* 🏷️ */}
          <header className={styles.heading}>
            <h1>{labels.title}</h1>
            <span className={styles.chip} data-ab-part="icon-count" aria-label={fill(labels.countLabel, { count: String(variantTotal) })}>{variantTotal}</span>
          </header>
          {/* 📝 */}
          <p className={styles.lead}>{labels.lead}</p>
          <p className={styles.leadMobile}>{labels.leadMobile}</p>
          {/* 🔎 🎚️ 📏 a column at 390: filter, then variant, then weight. flex-grow stays off. */}
          <div className={styles.toolbar} data-ab-part="icon-toolbar">
            {/* 🔎 hideLabel keeps the caption in the accessibility tree and out of the layout (0.8.4). */}
            <div className={styles.filter} data-ab-part="icon-filter">
              {/* 🔎 decorative. AbInput's own icon is a nameless disabled button, so this one is hidden from AT. */}
              <span className={styles.searchGlyph} data-ab-part="icon-search" aria-hidden="true">
                <AbIcon name="search" svg={search} size={18} />
              </span>
              <AbInput
                id="icon-filter"
                name="icon-filter"
                className={styles.field}
                label={labels.filter}
                hideLabel
                placeholder={labels.filterPlaceholder}
                value={query}
                onChange={(value) => setQuery(value ?? '')}
              />
              {/* ⌨ the hint leaves once there is text, and the clear button takes its place */}
              {query ? (
                <AbIconButton className={styles.clear} icon="close" label={labels.clear} onClick={() => setQuery('')} />
              ) : (
                <kbd className={styles.slash}>{labels.hint}</kbd>
              )}
            </div>
            {/* 🎚️ star outlined / star filled */}
            <div className={styles.variants} role="radiogroup" aria-label={labels.variant} data-ab-part="icon-variant">
              <button type="button" role="radio" aria-checked={state.variant === 'outlined'} onClick={() => write({ ...state, variant: 'outlined' })}>
                <AbIcon name="star" variant="outlined" svg={star} size={18} />
                {labels.outlined}
                <small>{catalogCounts.outlined}</small>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={state.variant === 'filled'}
                onClick={() => {
                  // ↩️ an outlined-only selection cannot stay selected
                  const icon = selected && !selected.filled ? null : state.icon;
                  // 🔗 the weight stays in the URL so coming back restores it
                  write({ ...state, variant: 'filled', icon });
                }}
              >
                <AbIcon name="star" variant="filled" svg={star} size={18} />
                {labels.filled}
                <small>{catalogCounts.filled}</small>
              </button>
            </div>
            {/* 📏 one group: tune, label, slider, value. Filled disables it. */}
            <div className={styles.weight} data-ab-part="icon-weight" data-disabled={state.variant === 'filled' ? 'true' : 'false'}>
              <AbIcon name="tune" svg={tune} size={22} />
              <AbSlider
                className={styles.slider}
                label={labels.weight}
                showLabel
                showValue
                min={100}
                max={700}
                step={100}
                value={state.weight}
                disabled={state.variant === 'filled'}
                formatValue={(value) => `${value}, ${labels.weights[String(value)] ?? ''}`}
                onChange={(value) => write({ ...state, weight: isIconWeight(value) ? value : ICON_DEFAULT_WEIGHT })}
              />
              {state.variant === 'filled' ? <span className={styles.weightHint}>{labels.weightHint}</span> : null}
            </div>
          </div>
          {/* 🔢 */}
          <div className={styles.results}>
            <p data-ab-part="icon-results" aria-live="polite">{resultsText}</p>
            <span className={styles.sort}>{labels.sort}</span>
          </div>
          {/* 🫥 clearing the filter does not clear the selection */}
          {visible.length === 0 ? (
            <div className={styles.empty} data-ab-part="icon-empty">
              <div className={styles.emptyIcon}><AbIcon name="search" svg={search} size={32} /></div>
              <h2>{fill(labels.emptyTitle, { query: query.trim() })}</h2>
              <p>{labels.emptyHint}</p>
              <div className={styles.emptyActions}>
                <AbButton type="filled" label={labels.clear} onClick={() => setQuery('')} />
                <a className={styles.request} href={ICON_REQUEST_URL}>
                  <AbIcon name="github" svg={github} size={18} />
                  {labels.request}
                </a>
              </div>
            </div>
          ) : (
            <div ref={gridRef} className={styles.grid} role="grid" aria-label={labels.grid} data-ab-part="icon-grid" onKeyDown={onGridKey}>
              {Array.from({ length: Math.ceil(visible.length / rowSize) }, (_, row) => (
                <div key={visible[row * rowSize]?.name ?? row} className={styles.row} role="row">
                  {visible.slice(row * rowSize, (row + 1) * rowSize).map((icon, column) => {
                    // 🔢
                    const index = row * rowSize + column;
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
                        role="gridcell"
                        className={styles.cell}
                        data-index={index}
                        data-icon-name={icon.name}
                        aria-selected={chosen}
                        aria-label={fill(labels.select, { name: icon.name })}
                        title={icon.name}
                        tabIndex={on ? 0 : -1}
                        onClick={() => { setActive(index); write({ ...state, icon: icon.name }); }}
                        onFocus={() => setActive(index)}
                      >
                        {glyph ? <AbIcon name={icon.name} variant={state.variant} weight={state.variant === 'filled' ? undefined : state.weight} size={28} svg={glyph} /> : null}
                        <span className={styles.name}>{icon.name}</span>
                        {chosen ? <span className={styles.tick} aria-hidden="true"><AbIcon name="check" variant="outlined" svg={check} size={14} /></span> : null}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
        {/* 🚪 below 1180. Labelled by its own h2, not a second "Icon details". */}
        <AbDrawer
          open={breakpointReady && Boolean(selected) && !wide}
          onClose={() => write({ ...state, icon: null })}
          side="right"
          tier="aside"
          size="296px"
          aria-labelledby={selected ? 'icon-drawer-title' : undefined}
          aria-label={selected ? undefined : labels.selected}
          headerStart={selected ? <InspectorHeading id="icon-drawer-title" name={selected.name} caption={labels.selected} /> : null}
          closeLabel={labels.close}
          closeIcon={<AbIcon name="close" variant="outlined" svg={close} />}
          returnFocus={selected ? `#icon-cell-${selected.name}` : undefined}
        >
          {body}
        </AbDrawer>
      </AbMainLayout>
      {/* 💻 from 1180. Its h2 is a different id from the drawer's. */}
      <AbAsideLayout
        orientation="vertical"
        pageName="icons"
        aria-labelledby={selected ? 'icon-aside-title' : undefined}
        aria-label={selected ? undefined : labels.selected}
      >
        {selected ? <InspectorHeading id="icon-aside-title" name={selected.name} caption={labels.selected} /> : (
          // 🫥 same caption as a selection, then a muted glyph and the hint
          <div className={styles.asideEmpty} data-ab-part="icon-aside-empty">
            <p className={styles.caption}>{labels.selected}</p>
            <span className={styles.asideGlyph} aria-hidden="true">
              <AbIcon name="interests" svg={interests} size={40} />
            </span>
            <p className={styles.asideHint} data-ab-part="icon-aside-hint">{labels.none}</p>
          </div>
        )}
        {body}
      </AbAsideLayout>
    </>
  );
}
