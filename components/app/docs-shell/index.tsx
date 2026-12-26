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
* @name: abElements Docs Shell
* @file: components/app/docs-shell/index.tsx
* @type: TypeScript + JSX
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> <DocsShell locale="en" labels={labels} sections={sections}>{children}</DocsShell>
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


'use client';

// 🧭 The docs shell (0.2.21–0.2.22, Home fidelity + drawers v2): composition ONLY of packaged pieces (no app-local UI).
// AbLinkProvider (locale-aware links 🌍) → AbPageProvider (aside state 📑) → AbAppLayout panes (core 🧱: 768 / 1180 / 1920,
// `tabletHeader="main"` + `mobileHeader="main"`) with the compact AbAppBar (laptop+), AbSidebar, the blurred AbNavbar
// (mobile 📱) and the approved drawer designs:
//   ⚙️ AbSettingsDrawer (theme + language) · ⬅️ AbNavDrawer (the mobile sidebar, left edge swipe) · 🔎 AbSearchDrawer.
//   ➡️ AbTocDrawer belongs to the page that has an aside (Home's HomeAside renders it + the right edge swipe ≤ 1179px,
//      design); the shell keeps nav, Settings and the outline in one slot, and search in its own,
//      so search can sit on top of nav or Settings. The tablet `<<` toggle still uses that slot.
//   👤 AbSidebar's `profile` = AbSidebarProfileButton at the bottom left (≥ 1180px), which opens its own Settings drawer.
//   ↩️ Every drawer returns focus to the header logo by itself (components 0.2.1 AB_DRAWER_RETURN_FOCUS): no overrides.
// Each page puts `<DocsMainBar>` in its AbMainLayout `mainHeader`: the mobile header below 768, the tablet bar 768–1179 📟.

// REACT
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
// NEXT (a plain router: `localizeAbPathname` already returns the prefixed path)
import { useRouter } from 'next/navigation';

// import the packaged layout pieces from `ab-nextjs-core` 🧱
import AbAppLayout from 'ab-nextjs-core/ab-app-layout';
import AbPageProvider from 'ab-nextjs-core/ab-page-provider';
// import the packaged UI from `ab-nextjs-components` 🧩
import { AbLinkProvider, AbLink } from 'ab-nextjs-components/ab-link';
import AbAppBar from 'ab-nextjs-components/ab-app-bar';
import AbSearchTrigger from 'ab-nextjs-components/ab-search-trigger';
import AbSidebar, { type AbSidebarSection } from 'ab-nextjs-components/ab-sidebar';
import AbNavbar, { type AbNavbarItem } from 'ab-nextjs-components/ab-navbar';
import AbThemeToggle from 'ab-nextjs-components/ab-theme-toggle';
import AbLocaleSwitcher, { type AbLocaleOption } from 'ab-nextjs-components/ab-locale-switcher';
import AbLogo from 'ab-nextjs-components/ab-logo';
import AbIconButton from 'ab-nextjs-components/ab-icon-button';
import AbVersionSwitcher from 'ab-nextjs-components/ab-version-switcher';
import AbBreadcrumbs, { type AbBreadcrumbItem } from 'ab-nextjs-components/ab-breadcrumbs';
// import the drawers v2 pieces (components 0.2.0) 🗄️
import AbMobileHeader from 'ab-nextjs-components/ab-mobile-header';
import AbSettingsDrawer, { type AbSettingsTheme } from 'ab-nextjs-components/ab-settings-drawer';
import AbNavDrawer from 'ab-nextjs-components/ab-nav-drawer';
import AbSearchDrawer from 'ab-nextjs-components/ab-search-drawer';
import { useAbEdgeSwipe } from 'ab-nextjs-components/ab-drawer';
// import the client icon registry + the Settings drawer's `settings` glyph (it isn't in AbIcon's built-in set) 🗂️⚙️
import { registerAbIcons } from 'ab-nextjs-components/ab-icon';
import settings from 'ab-nextjs-icons/ab-icons/icons/settings';
// import the Settings drawer's System-theme glyph (new in ab-nextjs-icons 0.2.7) 🌓
import brightness_auto from 'ab-nextjs-icons/ab-icons/icons/brightness_auto';
// import the ONE theme engine every toggle shares (so the pill, the mobile icon & Settings never disagree) 🌗
import { useAbThemeMode } from 'ab-nextjs-hooks/useAbTheme';
// import the one search shortcut (hooks 0.1.9): ⌘K on Apple, Ctrl+K elsewhere ⌨️
import { useAbHotkey } from 'ab-nextjs-hooks/useAbHotkey';
// import the live online / offline flag (hooks 0.2.0) so search re-warms on reconnect 📶
import { useAbOnline } from 'ab-nextjs-hooks/useAbOnline';
// import the client translations & the localized pathname helper from `ab-nextjs-i18n` 🌐
import { useAbTranslations } from 'ab-nextjs-i18n';
import { localizeAbPathname } from 'ab-nextjs-i18n/config';

// import the locale-aware `Link` & the locale-free pathname (app-bar active link + locale switcher hrefs) 🌍
import { Link, usePathname } from '@/i18n/navigation';
// import abElements' i18n config (locales, default locale...)
import abI18nConfig from '@/i18n/config';
// import the rail preference (0.2.22) 🗂️
import { useSidebarRail } from '@/lib/sidebar-rail';
// import the shell's one search combo and its explicit input policy ⌨️
import { DOCS_SEARCH_HOTKEY, docsSearchHotkeyOptions } from '@/lib/search-hotkey';
// import the lazy index client (fetch on first open; zbsearch stays in a later chunk) 🔎
import { cacheSearchSnapshots, querySearchHits, suggestCachedSearch, toSearchGroups, warmSearchIndex } from '@/lib/search-client';
// import the main-pane scroll for a `#hash` result 📜
import { scrollSearchHit } from '@/lib/search-scroll';
// import the repo URL (the GitHub button) 🐙
import { GITHUB_URL, bottomPackagesActive, shellActiveHref } from '@/lib/nav';


// 🏷️ every (already translated) label the shell needs, built by the server layout
export type DocsShellLabels = Readonly<{
  brand: string; nav: string; more: string; sidebar: string; collapse: string; expand: string;
  version: string; bottomBar: string; search: string; searchShort: string; searchComingSoon: string;
  asideOpen: string; asideClose: string; language: string; github: string; breadcrumbs: string;
  theme: { group: string; light: string; dark: string; system: string };
}>;

// 🧾 the props of `DocsShell`
export type DocsShellProps = Readonly<{
  locale: string; // 🌍 the current locale
  labels: DocsShellLabels; // 🏷️
  locales: readonly AbLocaleOption[]; // 🗣️ code + endonym
  sections: AbSidebarSection[]; // 🗂️ resolved sidebar sections (lib/nav + lib/packages)
  topLinks: { href: string; label: string }[]; // 🔝 ready app-bar links (D26)
  bottomTabs: AbNavbarItem[]; // 📱 bottom-bar items (the `search` & `profile` buttons are wired here)
  children: ReactNode; // 📄 the page (AbMainLayout + AbAsideLayout)
}>;

// 🗄️ nav, Settings and the outline share one slot. Search is a second flag so it can stack on them.
export type OpenDrawer = '' | 'settings' | 'nav' | 'search' | 'toc';

// 🧠 what the main bar (a page's `mainHeader`) needs from the shell
type ShellContextValue = Readonly<{
  locale: string; labels: DocsShellLabels; locales: readonly AbLocaleOption[];
  theme: ReturnType<typeof useAbThemeMode>; // 🌗 the shared engine
  open: OpenDrawer; setOpen: (next: OpenDrawer) => void; // 🗄️
}>;
const ShellContext = createContext<ShellContextValue | null>(null);

// 🆔 the page outline drawer's id (the tablet `<<` toggle's aria-controls target)
export const TOC_DRAWER_ID = 'ab-toc-drawer';


/**
 * `useShell` - the shell context, or a loud dev error 🧠
 *
 * @returns { ShellContextValue }
 */
function useShell(): ShellContextValue {
  const shell = useContext(ShellContext);
  if (!shell) throw new Error('DocsMainBar must render inside DocsShell'); // 🚨 dev mistake, not a user state
  return shell;
}


/**
 * `useShellDrawer` - the shell's one-drawer-at-a-time state, for a page's own drawer (Home's AbTocDrawer) 🗄️
 *
 * @returns { { open: OpenDrawer; setOpen: (next: OpenDrawer) => void } }
 */
export function useShellDrawer(): Readonly<{ open: OpenDrawer; setOpen: (next: OpenDrawer) => void }> {
  const { open, setOpen } = useShell();
  return { open, setOpen };
}


/**
 * `useIsMobile` - true below 768px (after mount; false on the server and without JS) 📱
 *
 * @returns { boolean }
 */
function useIsMobile(): boolean {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 767px)'); // 📐 core's mobile breakpoint
    const sync = () => setMobile(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync); // 🧹
  }, []);
  return mobile;
}


/**
 * `SearchField` - one `AbSearchTrigger` that shows the cap and does not listen 🔎
 *
 * components 0.8.0 (D49): `shortcut` paints ⌘K / Ctrl+K, `hotkey={false}` leaves the shell's
 * one `useAbHotkey` as the only handler. Hover and focus start the locale fetch early.
 *
 * @param { { label: string; size?: 'md' | 'sm' | 'lg' } } props
 * @returns { ReactElement }
 */
function SearchField({ label, size }: Readonly<{ label: string; size?: 'md' | 'sm' | 'lg' }>) {
  // 🧠 the shell (locale + the one drawer state)
  const { locale, setOpen } = useShell();
  // 🔥 start `/api/search/<locale>` before the drawer opens
  const warm = () => warmSearchIndex(locale);
  // return the field. `contents` keeps the bar's layout; the events bubble from the button.
  return (
    <span className="contents" onPointerEnter={warm} onFocus={warm}>
      {/* ⌨️ cap on, listener off */}
      <AbSearchTrigger variant="field" size={size} label={label} onOpen={() => setOpen('search')} shortcut hotkey={false} />
    </span>
  );
}


/**
 * `AsideToggle` - the tablet `<<` (768–1179): opens the page outline drawer, the aside's only form below 1180 📑
 *
 * @returns { ReactElement }
 */
function AsideToggle() {
  // 🧠 the open / close labels & the drawer state
  const { labels, open, setOpen } = useShell();
  const expanded = open === 'toc';
  return (
    <AbIconButton
      icon={expanded ? 'keyboard_double_arrow_right' : 'keyboard_double_arrow_left'}
      iconSize={20}
      label={expanded ? labels.asideClose : labels.asideOpen}
      aria-expanded={expanded}
      aria-controls={TOC_DRAWER_ID}
      onClick={() => setOpen(expanded ? '' : 'toc')}
    />
  );
}


/**
 * `ThemePill` - the 2-state pill with a raised thumb, on the shared theme engine 🌗
 *
 * @returns { ReactElement }
 */
function ThemePill() {
  const { labels, theme } = useShell();
  return (
    <AbThemeToggle variant="segmented" appearance="thumb" size="sm" modes={['light', 'dark']} value={theme.mode as 'light' | 'dark'} onChange={theme.setMode} labels={labels.theme} />
  );
}


/**
 * `DocsMainBar` - Client Component 📟: a page's AbMainLayout `mainHeader`. Core shows it below 1180 only
 * (`mobileHeader="main"` + `tabletHeader="main"`), and hides the app bar there.
 *   📱 < 768: AbMobileHeader (logoname · globe → Settings with the language list · theme), no search (the tab has it)
 *   📟 768–1179: crumb · grow · search · globe · theme pill · GitHub · divider · `<<` (spec §3)
 *
 * @param { { crumbs: AbBreadcrumbItem[]; asideToggle?: boolean } } props - the breadcrumb trail (last = current page)
 *   & whether the page has an outline for the `<<` toggle (default true; the 404 has none, 0.2.22 🤷🏽‍♂️)
 *   & `mobileSearch` (the 404 mock): the mobile header shows the "Search" pill (AbMobileHeader `search` slot) · theme, no globe
 * @returns { ReactElement }
 */
export function DocsMainBar({ crumbs, asideToggle = true, mobileSearch = false }: Readonly<{ crumbs: AbBreadcrumbItem[]; asideToggle?: boolean; mobileSearch?: boolean }>) {
  // 🧠 the shell
  const { labels, locale, locales, theme, open, setOpen } = useShell();
  // 🌐 the drawer strings
  const t = useAbTranslations('Shell');
  // 🧭 the locale-free path, for the globe menu's other-locale hrefs
  const pathname = usePathname();
  return (
    <>
      {/* 📱 the mobile header (drawer spec "Mobile header") */}
      <div className="contents min-[768px]:hidden">
        <AbMobileHeader
          logo={<AbLink href="/" aria-label={labels.brand}><AbLogo wordmark alt="" size={22} /></AbLink>}
          theme={theme.resolvedTheme === 'dark' ? 'dark' : 'light'}
          // 🌗 the built-in theme button on every page (components 0.3.2: the same glyph map as AbThemeToggle)
          onThemeChange={theme.setMode}
          // 🌍 the globe, except on the 404 (its mock shows search · theme only)
          onLanguage={mobileSearch ? undefined : () => setOpen('settings')}
          // 🔎 404 mock: the 34px "Search" pill in the packaged search slot (components 0.3.2), right before the theme
          //    button; the pill carries its own invisible 44px hit area 👆
          //    components 0.8.0 (D49): `shortcut` paints the cap, `hotkey={false}` leaves the shell as the only listener ⌨️
          search={mobileSearch ? <SearchField size="sm" label={labels.searchShort} /> : undefined}
          languageExpanded={open === 'settings'}
          labels={{ language: t('drawers.changeLanguage'), toDark: t('drawers.toDark'), toLight: t('drawers.toLight'), header: t('drawers.mobileHeader') }}
        />
      </div>
      {/* 📟 the tablet bar */}
      <div className="hidden h-full items-center gap-2 pr-3 pl-7 min-[768px]:flex">
        {/* 🍞 Home (no "Docs" crumb) */}
        <AbBreadcrumbs items={crumbs} label={labels.breadcrumbs} />
        <span className="grow" aria-hidden="true" />
        {/* 🔎 the field opens the search drawer and shows the cap. The shell listens once ⌨️ */}
        <div className="w-[260px]"><SearchField label={labels.search} /></div>
        <AbLocaleSwitcher variant="icon" align="end" label={labels.language} current={locale} locales={locales} getHref={(code) => localizeAbPathname(pathname, code, abI18nConfig)} />
        <ThemePill />
        <AbIconButton icon="github" iconSize={20} label={labels.github} href={GITHUB_URL} />
        {/* ➖ 1×20 divider + the outline toggle, only when the page has an outline drawer (no dead `<<` on the 404 🚫) */}
        {asideToggle && <span aria-hidden="true" className="mx-1 h-5 w-px bg-(--ab-color-div)" />}
        {asideToggle && <AsideToggle />}
      </div>
    </>
  );
}


// 🗂️ register the shell's extra glyphs once, at module load (server render AND browser: same set, no hydration
//    diff, no Material font fallback): `settings` + the Settings drawer's System theme `brightness_auto` (icons 0.2.7)
registerAbIcons({ settings, brightness_auto });


/**
 * `ShellBar` - the app bar (laptop & desktop; core hides it below 1180) 🔝
 *
 * @param { { topLinks: { href: string; label: string }[] } } props - the ready app-bar links
 * @returns { ReactElement }
 */
function ShellBar({ topLinks }: Readonly<{ topLinks: { href: string; label: string }[] }>) {
  // 🧠 the shell
  const { labels, locale, locales } = useShell();
  // 🧭 the locale-free path, for the globe menu's other-locale hrefs
  const pathname = usePathname();
  return (
    <AbAppBar
      density="compact" // 📏 60 / 64px, 13.5px links, 236 / 270 brand column
      divider // ➖ the 1×20 rule before GitHub
      moreMenu={false} // 🚫 no `⋮`
      brand={<AbLink href="/" aria-label={labels.brand}><AbLogo wordmark alt="" size={22} /></AbLink>}
      // 🔎 the 300 / 360 field opens the search drawer and shows the cap (D49).
      //    `hotkey={false}` is what turns the listener off. `shortcut` only paints ⌘K / Ctrl+K ⌨️
      search={<SearchField label={labels.search} />}
      nav={topLinks}
      // 🎯 Packages lights up on package pages, Icons on /icons, without moving the Home anchors
      activeHref={shellActiveHref(pathname)}
      labels={{ nav: labels.nav, more: labels.more }}
      // 🎯 spec order: [nav] · divider · GitHub · globe · theme pill
      actions={
        <>
          <AbIconButton icon="github" iconSize={20} label={labels.github} href={GITHUB_URL} />
          <AbLocaleSwitcher variant="icon" align="end" label={labels.language} current={locale} locales={locales} getHref={(code) => localizeAbPathname(pathname, code, abI18nConfig)} />
          <ThemePill />
        </>
      }
    />
  );
}


/**
 * `DocsShell` - Client Component 🧭
 *
 * @param { DocsShellProps } props - see `DocsShellProps`
 * @returns { ReactElement }
 */
export default function DocsShell({ locale, labels, locales, sections, topLinks, bottomTabs, children }: DocsShellProps) {
  // 🗂️ the persisted rail (false = expanded, also the SSR / JS-off state)
  const [rail, setRail] = useSidebarRail();
  // 🌗 ONE theme engine for the pill, the mobile icon & Settings
  const theme = useAbThemeMode('light');
  // 🗄️ nav / Settings / the outline. Search is not stored here, so opening it does not close them.
  const [drawer, setDrawer] = useState<OpenDrawer>('');
  // 🔎 search stacks on whatever `drawer` is showing
  const [searchOpen, setSearchOpen] = useState(false);
  // 🎛️ `search` raises the search drawer and leaves the slot alone. Anything else replaces the slot.
  const setOpen = useCallback((next: OpenDrawer) => {
    // 🥞
    if (next === 'search') {
      setSearchOpen(true);
      return;
    }
    // 🗄️ '' closes nav / Settings / the outline. It does not close search.
    setDrawer(next);
  }, []);
  // 🗄️ what the rest of the shell reads. A real slot wins, so the outline stays `toc` while search is up.
  //    Search alone still counts as open, so an edge swipe does not raise another drawer under it.
  const open: OpenDrawer = drawer !== '' && drawer !== 'search' ? drawer : searchOpen ? 'search' : '';
  // ⌨️ ONE listener for every page in this shell (Home, docs, the 404). ⌘K on Apple, Ctrl+K elsewhere
  //    (components 0.8.0 is platform-strict: the other modifier does not open search).
  //    `allowInInputs: true` is explicit (hooks 0.1.9): the combo still opens search while a text field
  //    is focused. The bar fields and the 404 field pass `hotkey={false}`, so this call is the only handler.
  //    A bare key is not bound.
  useAbHotkey(DOCS_SEARCH_HOTKEY, () => setOpen('search'), docsSearchHotkeyOptions);
  // 📶 live connection: coming back online re-warms the snapshots Ctrl+K needs
  const online = useAbOnline();
  // 🔥 warm the locale snapshot + the icons file on idle, so the first keystroke often finds them cached
  //    0.2.44: also refetch through Serwist once it controls the page, so `ab-search` is filled
  useEffect(() => {
    // 🔥 the fetches (a failure is not cached; the drawer shows it on the next query)
    const warm = () => {
      warmSearchIndex(locale); // 🔎 docs
      // 🔣 icons stay in their own chunk (same split as the first search)
      void import('@/lib/icons-search').then(({ loadIconsIndex }) => loadIconsIndex()).catch(() => {
        // 🧯 a miss is reported when the drawer opens
      });
    };
    // 📦 0.2.44: a pre-controller warm never entered `ab-search`; this second trip does
    const fillWorkerCache = () => {
      // 🛠️ wait for the controller, then store both snapshots
      void cacheSearchSnapshots(locale);
    };
    // 🛠️ fill as soon as the worker is ready, and again if a later worker claims
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      // ⏳
      void navigator.serviceWorker.ready.then(fillWorkerCache);
      // 🔁
      navigator.serviceWorker.addEventListener('controllerchange', fillWorkerCache);
    }
    // 💤 idle when the browser offers it, else a short timeout
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(warm); // 💤
      // 🧹
      return () => {
        cancelIdleCallback(id); // 💤
        // 🛠️
        if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
          navigator.serviceWorker.removeEventListener('controllerchange', fillWorkerCache);
        }
      };
    }
    // ⏱️
    const id = setTimeout(warm, 300);
    // 🧹
    return () => {
      clearTimeout(id); // ⏱️
      // 🛠️
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', fillWorkerCache);
      }
    };
  }, [locale, online]);
  // 🌐 the drawer strings
  const t = useAbTranslations('Shell');
  // 🧭 locale switch = same page, other locale (a plain router: the path is already prefixed)
  const router = useRouter();
  const pathname = usePathname();
  // 📱 the left edge swipe opens the nav drawer, on phones only, while nothing else is open
  const mobile = useIsMobile();
  useAbEdgeSwipe({ edge: 'left', onOpen: () => setOpen('nav'), enabled: mobile && open === '' });

  // ⚙️ the Settings drawer's data, shared by the mobile drawer & the sidebar profile button
  const settingsLocales = locales.map((l) => ({ code: l.code, label: l.label }));
  const switchLocale = (code: string) => { if (code !== locale) router.replace(localizeAbPathname(pathname, code, abI18nConfig), { scroll: false }); };
  const settingsLabels = {
    title: t('drawers.settings'), theme: t('drawers.theme'), language: t('drawers.language'),
    light: labels.theme.light, dark: labels.theme.dark, system: labels.theme.system,
    close: t('drawers.closeSettings'), expand: t('drawers.expandSettings'), collapse: t('drawers.collapseSettings'),
  };

  // 🔘 the two button tabs: Search → the search drawer · Profile → Settings (drawer spec §1) until accounts (P7)
  const tabs = bottomTabs.map((tab): AbNavbarItem => {
    if (tab.kind !== 'button') return tab;
    if (tab.id === 'search') return { ...tab, onSelect: () => setOpen('search'), expanded: searchOpen };
    if (tab.id === 'profile') return { ...tab, onSelect: () => setOpen('settings'), expanded: drawer === 'settings' };
    return tab;
  });

  // ⬅️ the nav drawer gets the same tree as the sidebar. A row with children is a group (0.8.4).
  const navSections = useMemo(() => sections.map((section) => ({
    id: section.id ?? section.label ?? 'nav',
    label: section.label,
    items: section.items.map(function toDrawerItem(item): { id?: string; href: string; label: string; icon?: string; meta?: string; exact?: boolean; items?: ReturnType<typeof toDrawerItem>[] } {
      // 🏷️ a group's meta, or a leaf's version badge
      const meta = typeof item.meta === 'string' ? item.meta : typeof item.badge === 'string' ? item.badge : undefined;
      // 🌳 children stay nested, so All icons is never a sibling of Icons
      return {
        id: item.id,
        href: item.href,
        label: typeof item.label === 'string' ? item.label : '',
        icon: item.icon,
        meta,
        exact: item.exact,
        items: item.items?.map(toDrawerItem),
      };
    }),
  })), [sections]);

  // 🔎 the index: async, so the drawer shows "Searching…" (aria-busy) and, on failure, offline / retry
  const search = useCallback(async (query: string) => {
    // 🔣 start the icons chunk now, so it is not in the shell's first-load JS
    const iconsModule = import('@/lib/icons-search');
    // 📄 hits from the cached snapshot (this fetch rejects when offline; it is never an empty success)
    const hits = await querySearchHits(locale, query);
    // 📦 one group per package. General docs, guides, and the changelog share a leading Docs group.
    //    `EN` only on a leftover fallback row.
    const groups = toSearchGroups(hits, t('drawers.docsGroup'), { badge: 'EN', badgeLabel: t('drawers.englishOnly') }); // 🏳️
    // 🔣 the shared icons file (cached after the first search). A miss adds nothing.
    const { queryIconHits, toIconGroup } = await iconsModule;
    // 🔣
    const icons = toIconGroup(await queryIconHits(query), t('drawers.iconsGroup'));
    // 📦 locale groups, then Icons
    return icons ? [...groups, icons] : groups;
  }, [locale, t]);
  // 💡 "Did you mean …?": the snapshot's dictionary, only after a successful load
  const suggest = useCallback((query: string): string | null => suggestCachedSearch(locale, query), [locale]);
  // 📜 a `#hash` result scrolls `#main-content` (the document stays at 0). The link is still AbLink.
  const onOpenResult = useCallback((item: { href: string }) => { scrollSearchHit(item.href); }, []);

  // return the shell
  return (
    // 🔗 every packaged link becomes locale-aware (G42); `locales` lets the sidebar & navbar strip `/fr` themselves 🌍
    <AbLinkProvider component={Link} locales={abI18nConfig.locales}>
      <ShellContext.Provider value={{ locale, labels, locales, theme, open, setOpen }}>
        {/* 📑 the aside (On this page) state, open by default from 1180 */}
        <AbPageProvider defaultAsideOpen asideId="ab-aside">
          {/* 🧱 the 4-breakpoint panes */}
          <AbAppLayout
            orientation="vertical"
            variant="panes"
            tabletHeader="main" // 📟 768–1179: the page's `mainHeader` (DocsMainBar) is the bar
            mobileHeader="main" // 📱 < 768: no app header either, the mainHeader is AbMobileHeader (drawers v2)
            railCollapsed={rail}
            pageName="docs"
            header={<ShellBar topLinks={topLinks} />}
            sideBar={
              // 🗂️ the compact sidebar + the version switcher (no "Docs" label) + the tablet logo row
              <AbSidebar
                sections={sections}
                collapsed={rail}
                onCollapsedChange={setRail}
                density="compact"
                activeShape="rounded"
                badgeVariant="text"
                collapseButtonVariant="outlined"
                logo={<AbLink href="/" aria-label={labels.brand}><AbLogo wordmark alt="" size={22} /></AbLink>}
                header={<AbVersionSwitcher version={labels.version} />}
                // 👤 bottom left (≥ 1180): signed out (the profile glyph) until real auth exists; opens Settings
                profile={{
                  user: null,
                  theme: theme.mode as AbSettingsTheme,
                  onThemeChange: theme.setMode,
                  locales: settingsLocales,
                  locale,
                  onLocaleChange: switchLocale,
                  labels: settingsLabels,
                }}
                labels={{ nav: labels.sidebar, collapse: labels.collapse, expand: labels.expand, profile: t('drawers.profile') }}
              />
            }
            // 📱 Home · Packages · Search · Profile: no pill, 25px icons, translucent + blur
            navBar={<AbNavbar items={tabs} label={labels.bottomBar} indicator="none" blur activeHref={bottomPackagesActive(pathname) ? '/#packages' : undefined} />}
          >
            {children}
          </AbAppLayout>

          {/* ⚙️ Settings: theme + language, the 70% sheet (globe, Profile, the nav drawer's Settings row) */}
          <AbSettingsDrawer
            open={drawer === 'settings'}
            onClose={() => setOpen('')}
            theme={theme.mode as AbSettingsTheme}
            onThemeChange={theme.setMode}
            locales={settingsLocales}
            locale={locale}
            onLocaleChange={switchLocale}
            labels={settingsLabels}
          />
          {/* ⬅️ the mobile sidebar (left edge swipe); "Settings ›" closes it, then raises Settings */}
          <AbNavDrawer
            open={drawer === 'nav'}
            onClose={() => setOpen('')}
            logo={<AbLink href="/" aria-label={labels.brand}><AbLogo wordmark alt="" size={22} /></AbLink>}
            version={labels.version}
            sections={navSections}
            activeHref={pathname}
            footer={[{ href: topLinks.find((link) => link.href === '/changelog')?.href ?? '/changelog', label: topLinks.find((link) => link.href === '/changelog')?.label ?? 'Changelog', icon: 'north_east' }]}
            onSettings={() => setTimeout(() => setOpen('settings'), 0)}
            labels={{ title: t('drawers.siteNav'), close: t('drawers.closeNav'), settings: t('drawers.settings') }}
          />
          {/* 🔎 search (the Search tab, the tablet / laptop field) */}
          <AbSearchDrawer
            open={searchOpen}
            onClose={() => setSearchOpen(false)}
            search={search}
            suggest={suggest}
            onOpenResult={onOpenResult}
            labels={{
              title: t('drawers.search'), close: t('drawers.closeSearch'), placeholder: t('drawers.searchPlaceholder'),
              clear: t('drawers.clearSearch'), recent: t('drawers.recent'), remove: (term) => t('drawers.remove', { term }),
              results: (count) => t('drawers.results', { count }), noResults: t('drawers.noResults'),
              noResultsFor: (query) => t('drawers.noResultsFor', { query }), hint: t('drawers.hint'), didYouMean: t('drawers.didYouMean'),
              loading: t('drawers.loading'), offlineTitle: t('drawers.offlineTitle'), offlineHint: t('drawers.offlineHint'),
              errorTitle: t('drawers.errorTitle'), errorHint: t('drawers.errorHint'), retry: t('drawers.retry'),
            }}
          />
        </AbPageProvider>
      </ShellContext.Provider>
    </AbLinkProvider>
  );
}
