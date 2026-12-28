# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

### [0.2.46](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.45...v0.2.46) (2026-12-28)

* :sparkles: Add lazy Better Auth (`better-auth` 1.7.32) with email + password, a Drizzle MySQL adapter on `user` / `session` / `account` / `verification` / `rate_limit`, and `/api/auth/[...all]`
* :lock: Fail closed without a 32+ character `BETTER_AUTH_SECRET`, keep CSRF / Origin checks on, set HttpOnly SameSite=Lax cookies (Secure in production), and allow only exact trusted origins
* :card_file_box: Store Better Auth rate-limit counters in TiDB (`storage: "database"`) with tighter `/sign-in/email` and `/sign-up/email` windows, and generate the `rate_limit` migration
* :shield: Keep `/api/auth/*` on NetworkOnly in the service worker and send `Cache-Control: no-store`; missing `DATABASE_URL` or secret returns `503` without leaking internals
* :memo: Document `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` (canonical HTTPS in Production, unset on Preview)
* :white_check_mark: Cover lazy init with env unset, `getServerSession()` returning `null`, trusted origins, cookie / CSRF / rate-limit config, the 503 route, and Drizzle table wiring
* :recycle: Move CLI `.env.local` loading to `database/load-env.ts` so the auth route does not trace the repo

### [0.2.45](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.44...v0.2.45) (2026-12-27)

* :sparkles: Add Drizzle ORM for TiDB Cloud Starter (`drizzle-orm`, `@tidbcloud/serverless`, `drizzle-kit`) with a lazy server-only client that stays quiet when `DATABASE_URL` is unset
* :card_file_box: Replace the custom plural auth tables with Better Auth's `user`, `session`, `account` and `verification` tables, and point every user-owned app table at `user.id`
* :card_file_box: Generate the initial SQL migration, document `DATABASE_URL` / `BETTER_AUTH_SECRET` / `RESEND_API_KEY`, and add an idempotent seed for locales, the 8 `ab-nextjs-*` packages and docs `v1.x`
* :white_check_mark: Cover schema keys and relations, `font_size_px` validation, the lazy client, seed upserts and the generated migration
* :bug: Accept Prisma TiDB URLs with `?sslaccept=strict`: the HTTP driver ignores the query string, drizzle-kit / mysql2 rewrite it to `ssl={"rejectUnauthorized":true}`, and `pnpm db:migrate` / `pnpm db:seed` load `.env.local`
* :bug: Use explicit `.ts` extensions on `database/` relative imports so `pnpm db:migrate` and `pnpm db:seed` resolve under Node `--experimental-strip-types`
* :bug: Replace TiDB-invalid `timestamp(3) DEFAULT (now())` with `DEFAULT CURRENT_TIMESTAMP(3)` on the Better Auth tables and regenerate the initial migration

### [0.2.44](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.43...v0.2.44) (2026-12-26)

* :bug: Refetch `/api/search/<locale>` and `/api/search/icons` once Serwist controls the page, so the first idle warm cannot leave `ab-search` empty
* :bug: Debounce the offline page reconnect reload and re-check `navigator.onLine`, so a brief online flicker cannot cancel Back to Home
* :white_check_mark: Ask Chromium CDP for `Page.getInstallabilityErrors` (`[]`) and `Page.getAppManifest` on `/`, `/fr`, `/es` and `/ru`
* :white_check_mark: Drive real offline coverage with `context.setOffline(true)`: precached homes, a visited docs page, localized fallbacks and actions, Ctrl+K against `ab-search`, and the localized miss panel

### [0.2.43](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.42...v0.2.43) (2026-12-25)

* :sparkles: Prompt to reload when Serwist has a waiting worker: one persistent `AbToast` from `ab-nextjs-components` 0.9.0, queued with `useAbToastQueue`, localized in en, fr, es and ru
* :sparkles: Reload posts `{ type: 'SKIP_WAITING' }` to the waiting worker and reloads once on `controllerchange`. The shared toast id keeps a single update prompt
* :sparkles: Show a localized iOS Safari Add to Home Screen hint when `navigator.standalone` is false, dismiss it in `localStorage`, and hide it while the update toast is visible
* :arrow_up: Use ab-nextjs-components 0.9.0 (`AbToast`, `AbToaster`). `ab-nextjs-hooks` stays `^0.2.0`. Both packages are past pnpm's 24h release-age window, so there is no D33 pin
* :white_check_mark: Cover SKIP_WAITING, iOS Safari detection, dismiss persistence, toast deferral, all four locales, and the update toast plus install hint in the browser

### [0.2.42](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.41...v0.2.42) (2026-12-24)

* :sparkles: Add static offline pages at `/offline`, `/fr/offline`, `/es/offline` and `/ru/offline`, and precache them with the package revision
* :sparkles: Fall back a failed offline navigation to the matching locale page (`/fr/...` → `/fr/offline`, `/es/...` → `/es/offline`, `/ru/...` → `/ru/offline`, otherwise `/offline`)
* :sparkles: Keep Ctrl+K working offline from the warmed `/api/search/*` StaleWhileRevalidate cache, and show the localized offline panel when that snapshot was never saved
* :arrow_up: Use ab-nextjs-hooks 0.2.0 (`useAbOnline`) so the offline page can reload when the connection returns. `ab-nextjs-components` stays `^0.8.6`. Both packages are past pnpm's 24h release-age window, so there is no D33 pin
* :white_check_mark: Cover fallback matching, Offline messages, `/offline` in every locale, zero overflow at 390px, offline navigation fallback, and offline Ctrl+K

### [0.2.41](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.40...v0.2.41) (2026-12-21)

* :sparkles: Compile a Serwist service worker with `@serwist/turbopack` 9.6.0 and serve it at `/serwist/sw.js` (`Service-Worker-Allowed: /`)
* :sparkles: Precache the four locale homes (`/`, `/fr`, `/es`, `/ru`) with the package version as the revision, and register `/serwist/sw.js` from the locale layout
* :sparkles: Cache `/api/search/*` with StaleWhileRevalidate ahead of Serwist's default `/api/*` NetworkFirst rule, so search stays fast offline and still revalidates after a deploy
* :wrench: Send `Cache-Control: no-cache` on `/serwist/*` so browsers always revalidate the worker. `skipWaiting` stays false; a later reload prompt can post `SKIP_WAITING`
* :shield: Scan the built Serwist worker under `.next/` in `pnpm check:no-eval`, together with the client bundle
* :white_check_mark: Cover the worker headers, registration on `/`, the precache list, the search cache override, and the no-eval scan

### [0.2.40](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.39...v0.2.40) (2026-12-21)

* :bento: Add 192 and 512 `any` and `maskable` install icons, a 180×180 `apple-touch-icon`, and refreshed Home screenshots (430×932 narrow, 1280×720 wide)
* :sparkles: Serve a web app manifest per locale: English stays at `/manifest.webmanifest`, and `fr`, `es` and `ru` use `/manifests/<locale>/manifest.webmanifest`. Every locale shares `id` `/?homescreen=1`, starts at that locale's home, and uses the light install colours `#FFF8F5`
* :sparkles: Point iOS at the 180×180 apple touch icon and mark the app as a capable home-screen web app
* :white_check_mark: Cover the shared manifest builder, the four locale manifests, shortcuts, screenshots, and the apple touch icon

### [0.2.39](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.38...v0.2.39) (2026-12-17)

* :wheelchair: Move keyboard focus onto a `#hash` search result after the main pane scrolls to it. A heading that cannot take focus gets `tabindex="-1"`, and `focus({ preventScroll: true })` leaves the scroll where it landed
* :wheelchair: Let Search stack on the left nav and on Settings. The first Escape clears a query, the next closes Search and returns focus inside the drawer underneath, and the Escape after that closes that drawer and returns to its opener
* :bug: Read the icon browser's `{count}` and `{query}` strings with `t.raw`, so dev does not throw `FORMATTING_ERROR` before the browser fills them
* :lipstick: Scope the icon cell hover fill to `@media (hover: hover)`, so a tap does not leave the tint stuck. Focus and the selected tile are unchanged
* :white_check_mark: Cover stacked Escape, hash focus, the Icons group, the left drawer, the icon detail drawer, and focus not fully covered on Home, docs, icons and the changelog
* :white_check_mark: Run axe on the open overlay at 390, 768, 1180 and 1920, in light and dark, in en, fr, es and ru, including `/icons`
* :arrow_up: Use ab-nextjs-theme 0.3.12 (published 2026-12-16T23:15:02.376Z, 2026-12-17 00:15:02.376 Paris). An exact release-age pin expires 2026-12-18 00:15:02.376 Paris. Hover styles in the theme sit inside `@media (hover: hover)`
* :arrow_up: Use ab-nextjs-components 0.8.6 (published 2026-12-17T18:41:42.326Z, 2026-12-17 19:41:42.326 Paris). An exact release-age pin expires 2026-12-18 19:41:42.326 Paris. The Home Copy glyph stays 20×20 inside the 44×44 button even when the theme stylesheet loads last

### [0.2.38](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.37...v0.2.38) (2026-12-14)

* :sparkles: Add `/icons` (en, fr, es, ru): browse 275 outlined and 248 filled glyphs, filter by name or keyword, switch outlined/filled, and set the weight from 100 to 700
* :sparkles: Open an inspector in the aside from 1180px and in a right drawer below that. One heading, the icon name, under a Selected icon caption, with copy buttons for the JSX, the import and the raw SVG
* :sparkles: Add a shared `/api/search/icons` index (2902 bytes gzip, cap 46080) that the drawer loads once and shows as an Icons group linking to `/icons?icon=`
* :recycle: Load that Icons group in its own chunk on the first search, so Home and docs do not pay for it up front
* :lipstick: Place the browser at Packages › Icons › All icons, with Overview for the package page, a top-bar Icons link from 1180px, breadcrumbs, and a Browse all icons card on the package page. The Icons & fonts guide stays a guide
* :lipstick: Disable weight while Filled is on, leave `weight` out of filled JSX, and confirm a copy on one sage button at a time
* :memo: Read the outlined and filled totals from the installed icon modules. The package sentence, the browse card, the title chip and the variant toggle share those numbers, and each locale translates the sentence
* :lipstick: Give Copy JSX, Copy import and Copy SVG one rounded medium scale (weight 650, 18px icons). Height 44px and inline padding 14px come from the button tokens, at every width. The 14.5px type, the 10px gap and the dark primary fill stay in the packages
* :bug: Hide the filter caption. The field keeps aria-label "Filter icons" and the placeholder "Filter by name, e.g. arrow"
* :lipstick: Wrap the JSX snippet on the code surface, so `<AbIcon name="bolt" weight={200} />` stays readable in the aside and the drawer
* :lipstick: Use the same rounded medium button for Open on the icons card
* :lipstick: Paint the icon filter placeholder in Inter 14px, weight 400, with solid faint ink (`#807062` light, `#948579` dark). The search glyph uses that ink at 18px. The typed query stays the text colour at weight 500
* :fire: Remove the New badge from All icons in the sidebar and the mobile drawer
* :sparkles: Nest Icons as a collapsible group, with Overview and All icons. It opens on those routes, and the mobile drawer uses the same tree
* :lipstick: Hide the filter caption with `hideLabel`, so the label stays the accessible name
* :bug: Keep the icon details drawer closed until the breakpoint is known, so it does not open beside the aside from 1180px up
* :lipstick: The empty aside keeps the Selected icon caption, a 40px interests glyph, and the hint in the muted token at 14px and weight 400
* :lipstick: Stack the Browse all icons card: glyphs on their own row, Open beside the text until the card is under 480px
* :lipstick: Clip that glyph row to one 24px line, so a glyph that does not fit is hidden whole
* :arrow_up: Use ab-nextjs-components 0.8.4 (published 2026-12-14 13:33:53.209 Paris, tag v0.8.4). An exact release-age pin expires 2026-12-15 13:33:53 Paris. Its labels sit in flow, so the slider and the filter no longer need an app override
* :fire: Remove the `ab-nextjs-theme@0.3.11` release-age exemption. That window cleared on 2026-12-06 04:57:45.825 Paris, and the exclude list is empty
* :bug: Build the icons search index before the search gate in CI. The gate reads `data/search/icons.json`, and that file is written by the icons builder
* :white_check_mark: Keep `/icons` first-load JS within 8 KB gzip of `/docs/*`
* :white_check_mark: Cover the grid keyboard math, the index gate, the nav, the layout rule, the breakpoint, clipboard copy and axe

### [0.2.37](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.36...v0.2.37) (2026-12-05)

* :arrow_up: Use ab-nextjs-components 0.8.2 (published 2026-12-03 06:22:25.459 Paris) and ab-nextjs-icons 0.3.1 (published 2026-12-03 01:07:44.587 Paris)
* :arrow_up: Use ab-nextjs-theme 0.3.11 (published 2026-12-05 04:57:45.825 Paris). Its peer range accepts ab-nextjs-icons 0.3.x, with an exact release-age pin that expires 2026-12-06 04:57:45.825 Paris
* :fire: Drop the expired ab-nextjs-components 0.8.1 release-age pin (published 2026-12-02 04:31:43.818 Paris, safe to drop at or after 2026-12-03 04:31:43.818 Paris)
* :fire: Remove the expired `ab-nextjs-components@0.8.2` and `ab-nextjs-icons@0.3.1` release-age exemptions after their windows cleared (components safe to drop at or after 2026-12-04 06:22:25.459 Paris, icons at or after 2026-12-04 01:07:44.587 Paris). The theme 0.3.11 pin stays until 2026-12-06 04:57:45.825 Paris
* :memo: Confirm every `ab-nextjs-icons` import already uses an exported subpath (`./ab-icons/icons/*` or `./package.json`); 0.3.1 needed no path change
* :white_check_mark: Assert the search drawer's offline panel paints the `wifi_off` SVG and recent rows paint the `history` SVG, in light and dark at 390 and 1280

### [0.2.36](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.35...v0.2.36) (2026-12-02)

* :arrow_up: Use ab-nextjs-components 0.8.1 (published 2026-12-02 04:31:43.818 Paris), with an exact release-age pin that expires 2026-12-03 04:31:43.818 Paris
* :memo: Leave AbSlider unwired, and list it in the bundled symbol table so the 404 search still matches the package index. The search drawer and the nav drawer keep working with the drawer's drag fixes and the coarser touch targets

### [0.2.35](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.34...v0.2.35) (2026-12-01)

* :sparkles: Wire the search drawer to the per-locale index, fetched on first open and kept in memory
* :sparkles: Group results by package, with general docs, guides and the changelog in a leading Docs group, plus match highlighting, an EN badge only on English fallback hits, and "Did you mean"
* :lipstick: Show a searching state and an offline or retry panel instead of "No results" when the index cannot load
* :wheelchair: Show the shortcut cap on every search field while the shell keeps the one Cmd/Ctrl+K listener
* :white_check_mark: Test the lazy fetch, a hash result scrolling the main pane, and the shortcut on Home, docs, the changelog and the 404

### [0.2.34](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.33...v0.2.34) (2026-12-01)

* :bug: Fix the production 404 page, which crashed with "This page couldn't load" because the shell read each Ab package version from disk and that file is not in the Vercel trace
* :bug: Bundle each package's root-index symbols, so the 404 search drawer still lists them when those index files are not on disk

### [0.2.33](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.32...v0.2.33) (2026-12-01)

* :fire: Remove the expired ab-nextjs-hooks 0.1.9 release-age pin (published 2026-11-22 01:30:22.769 Paris, safe to drop at or after 2026-11-23 01:30:22.769 Paris)
* :arrow_up: Upgrade ab-nextjs-components to 0.8.0 (published 2026-11-22 08:05:30.257 Paris, so the one-day policy needs no new pin)
* :wrench: Keep one search handler: `hotkey={false}` on the bar fields and the 404 field, with `shortcut` only on the 404 field so its key cap stays
* :white_check_mark: Match the platform-strict shortcut (⌘K on Apple, Ctrl+K elsewhere) in the unit tests and in Playwright
* :memo: Record AbDrawer's `restoreFocus` and the new search-drawer exports in the props tables

### [0.2.32](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.31...v0.2.32) (2026-11-22)

* :wrench: Move to Node.js 26 (`26.x` in engines, Node 26 in CI)
* :arrow_up: Use ab-nextjs-hooks 0.1.9, with an exact release-age pin that expires 2026-11-23 01:30:22.769 Paris
* :sparkles: Open search with Cmd/Ctrl+K from the docs shell, including while a text field is focused
* :white_check_mark: Test that shortcut inside text fields, and a bare key and Ctrl+Shift+K on the closed shell

### [0.2.31](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.30...v0.2.31) (2026-11-22)

* :globe_with_meridians: Translate the quick start and the theming, icons and fonts, and layout-rule guides into French, Spanish and Russian
* :pushpin: Pin every heading on those pages to the English slug in English, French, Spanish and Russian
* :white_check_mark: Clear the English search fallback for those four pages, from 15 fallback pages to 11 in each non-English locale
* :pencil2: Say the Spanish layout counter is in the main pane
* :white_check_mark: Wait for the welcome globe menu item before pressing Enter

### [0.2.30](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.29...v0.2.30) (2026-11-22)

* :sparkles: Add a build-time search index for English, French, Spanish and Russian, served as static JSON at `/api/search/<locale>`
* :lock: Fail the build when a locale snapshot is missing, invalid, or larger than 150 KB gzip
* :globe_with_meridians: Tag a docs hit with the language of the file that was indexed, and clear the English fallback mark when a translation is added
* :arrow_up: Depend on `@zbsearch/stemmers` so each locale index can stem its own language
* :white_check_mark: Test indexing, heading anchors, fallback tagging, stemmers and the size gate

### [0.2.29](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.28...v0.2.29) (2026-11-12)

* :memo: Write the theming, icons and fonts, and layout-rule guides against the published package APIs, with the layout figures in `.github/layout/`
* :sparkles: Add `/[locale]/changelog`, built from the app changelog and each installed package changelog, as plain Markdown with stable anchors
* :lock: Fail the build when an installed package version, or the app's own version, has no released changelog entry (`AB_CHANGELOG_GATE=warn` is review-only and stays off in CI)
* :arrow_up: Use ab-nextjs-core 0.2.4, ab-nextjs-theme 0.3.10, ab-nextjs-fonts 0.2.8, ab-nextjs-components 0.7.1, ab-nextjs-animations 0.2.6, ab-nextjs-icons 0.2.8 and ab-nextjs-hooks 0.1.8, with an exact release-age pin for each that expires 24h after its publish
* :white_check_mark: Test the changelog parser and the three guides plus `/changelog`
* :memo: Name the theme, fonts and icons versions in the guide callouts from the installed package, not a typed number
* :lipstick: Show gitmoji shortcodes as emoji on the changelog page, from a fixed table, and leave every other shortcode as text
* :bug: Take Home's What's new titles and dates from the latest released changelog entries
* :bug: Parse a changelog `:slug:` before emphasis, so `:white_check_mark:` is not an italic "check"
* :art: Retint the layout-rule figures to the bronze theme, with sage only on the small scrolls caption
* :iphone: Let layout-rule figures scroll inside the article on a phone, so captions stay at least 12px
* :globe_with_meridians: Translate the top-nav Packages and Guides labels in French, Spanish and Russian
* :lock: Keep changelog shortcode lookup off the prototype chain, and send every href through the same gate

### [0.2.28](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.27...v0.2.28) (2026-11-12)

* :sparkles: Add API props tables extracted at build time with ts-morph from the published declarations, and render them with the packaged AbPropsTable on the drawer, layout-slot and scroll-spy pages
* :memo: Record a symbol inventory of what those pages cover, what stays deferred, and which names are not a public import
* :arrow_up: Use ab-nextjs-components 0.7.0
* :white_check_mark: Test that ArrowRight scrolls each props table at 390px after the scroll settles, and that the document does not
* :wrench: Drop the expired components 0.7.0 release-age pin

### [0.2.27](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.26...v0.2.27) (2026-11-06)

* :memo: Write the getting started pages: Introduction, Installation (pnpm, npm, yarn and bun) and Quick start, using the published layout APIs
* :memo: Write the eight package overviews (fonts, icons, animations, theme, hooks, core, components and i18n) against the published package APIs
* :memo: Keep the introduction in user-facing language and point exact colours and typefaces at the Theme page
* :recycle: Order the package pager like the sidebar: Fonts, Icons, Animations, Theme, Hooks, Core, Components, i18n
* :white_check_mark: Test the layout rules on every docs page, and that the introduction stays free of design-spec tokens and the pager follows the sidebar

### [0.2.26](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.25...v0.2.26) (2026-11-04)

* :sparkles: Add live Preview / Code tabs to docs examples: an MDX `<Example>` renders the real package components (packaged AbPreviewCode), and its Code tab shows the exact same source, highlighted by Shiki at build time (one source per example, no eval, no runtime code strings, no iframe)
* :sparkles: Show the packaged preview toolbar on every example: a light/dark toggle for that preview only and a reload that remounts it, labelled in all four locales
* :lock: Check every live example at build time: package components and literal props only, no handlers, spreads, expressions or raw HTML, and URL props limited to `/path` (not `//`), `#hash`, `https:` and `mailto:` (anything else fails the build)
* :shield: Add `pnpm check:no-eval` (also in CI): the client bundle must contain no `eval` or `new Function`, so the site keeps working under a CSP without `'unsafe-eval'`
* :wheelchair: Keep one tab stop per code block (the code wrapper; arrow keys scroll long lines) and no separate tab panel stop
* :memo: Add live examples (buttons, chips and pills, a keyboard hint, a callout) to the Components page
* :chart_with_upwards_trend: Audit `/docs/packages/components` in Lighthouse and Lighthouse CI too
* :arrow_up: Upgrade ab-nextjs-components to 0.6.0, with an exact release-age pin that expires 24h after its publish, and drop the 0.5.0 pin
* :white_check_mark: Test the live previews in every locale and theme: the tabs, the keyboard and tab order, both panels, the code matching the preview, the toolbar, arrow-key scrolling, the copy button at 390px and no CSP eval violation

### [0.2.25](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.24...v0.2.25) (2026-11-04)

* :sparkles: Add the docs page template: chips under each title (section, package, Client or Server Component, status) and Edit this page, Report an issue and View source links in the aside and the outline drawer, in all four locales
* :construction_worker: Run Lighthouse CI in warn mode on `/`, `/docs/installation` and `/fr/docs/quick-start` (mobile and desktop, every assertion a warning)
* :bug: Rename the Lighthouse CI preset and port variables to `AB_LH_*`, so lhci stops reading them as flags
* :arrow_up: Upgrade ab-nextjs-components to 0.4.2, then to 0.5.0 for one active sidebar item (Introduction no longer lights up next to the current page), with an exact release-age pin that expires 24h after its publish
* :fire: Remove personal names from comments and docs
* :white_check_mark: Test the docs page template in every locale and theme (breadcrumbs, chips, TOC and scroll spy, the outline drawer below 1180px, the links)
* :white_check_mark: Test that exactly one sidebar and nav drawer item is active on `/docs` and `/docs/installation` in every locale

### [0.2.24](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.23...v0.2.24) (2026-11-03)

* :heavy_plus_sign: Add Fumadocs MDX, fumadocs-core and zod for the docs pipeline
* :memo: Add the first docs content in four locales
* :sparkles: Render the MDX docs pages in the shell
* :recycle: Render the docs with the packaged code blocks, callouts, tabs and pager
* :bug: Let the picked theme set the color-scheme and keep the crumb a label at 768px
* :lipstick: Highlight the code with github-dark on the dark code surface
* :sparkles: Link the Docs crumb and highlight with both Shiki themes
* :arrow_up: Upgrade to theme 0.3.8 and components 0.4.0, then to theme 0.3.9 and components 0.4.1
* :white_check_mark: Test the docs pages in all four locales
* :white_check_mark: Load the docs source in unit tests and cover the docs sitemap

### [0.2.23](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.22...v0.2.23) (2026-11-01)

* :white_check_mark: Test the layout rules on Home, the 404 and the Welcome at 390, 768, 1180, 1280 and 1920px in light and dark: the document never scrolls, only the panes scroll and they scroll independently, empty slots are 0px, the aside is a pane from 1180px and the right drawer below it, the tablet `<<` toggle opens it (Escape closes it and focus returns), and the scroll spy follows main
* :white_check_mark: Test touch on phones: 44px tap targets, edge swipes that open the nav and outline drawers, scrim taps and swipes that close them, and every drawer staying inside the app with focus back on its opener
* :white_check_mark: Test accessibility: axe at every width in both themes and with each drawer open, one `h1`, named landmarks, the skip link first and no Tab stop in a hidden pane
* :chart_with_upwards_trend: Add `pnpm lighthouse` (and `lighthouse:strict`): Performance, Accessibility, Best Practices and SEO for `/`, `/fr` and the 404 on the mobile and desktop presets, the median of 3 runs against the plan's targets
* :iphone: Use the packaged mobile header search slot on the 404 (search · theme, the shared theme glyph)
* :wheelchair: Name the Home aside landmark after its outline
* :card_file_box: Register the `brightness_auto` icon, so the Settings drawer never falls back to the Material Symbols font
* :arrow_up: Pin the published ab-nextjs-components 0.3.2, ab-nextjs-icons 0.2.7 & ab-nextjs-fonts 0.2.7 (Inter now swaps in, so the Home text paints at once), with exact release-age pins that expire 24h after each publish, and drop the expired pins

### [0.2.22](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.21...v0.2.22) (2026-10-30)

* :sparkles: Build the 404 page inside the docs shell in en, fr, es & ru: the packaged `AbErrorHero` (gradient 404, link_off badge, faint dot grid), the large search field, Back to home · Browse docs, "Did you mean …?" on every width, and Suggested rows (mobile) or cards with an icon tile, bold title & arrow (from 640px)
* :bookmark_tabs: Show Popular pages in the aside from 1180px (`AbToc` links variant) with Report a broken link · Open an issue
* :iphone: Give the 404 mobile header a Search pill and a theme icon, and stack the two actions full width below 768px so longer labels never wrap
* :bug: Serve every unknown URL (including `/foo.bar`, no more 500) a real 404 status in the visitor's locale, with `noindex`
* :globe_with_meridians: Localize AbButton links through AbLinkProvider (no more server-computed hrefs)
* :card_file_box: Register the `link_off` and `settings` icons, so they never fall back to the Material Symbols font
* :arrow_up: Pin the published ab-nextjs-components 0.3.1 & ab-nextjs-icons 0.2.6, with exact release-age pins that expire 24h after each publish
* :white_check_mark: Test the 404 in every locale (status, h1, localized links, mobile rows, global 404) and run axe on it at every width in both themes

### [0.2.21](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.20...v0.2.21) (2026-10-30)

* :building_construction: :iphone: Rebuild the Welcome on the packaged core panes: header · main · aside, with the counter in main, one scroller below 1180px (header, counter, playground and text scroll together) and the playground pane from 1180px
* :sparkles: Show the packaged v6 Live Playground scenes (`AbPlaygroundScene`, compact below 768px and full from 768px, no JS) with the abElements logo, code-name captions and the v6 page, pane and card surfaces
* :globe_with_meridians: Add the i18n slide "Every language, built in" (10 slides now; the last slide moves to s10) in en, fr, es & ru
* :iphone: Open the playground in a right drawer below 768px from a "Show playground" button (Esc, backdrop tap & swipe close it, focus returns)
* :pushpin: Pin the slide dots & arrows to the bottom of main at every width (a named "Slide controls" main bar, never an app footer); Skip stays in the top bar
* :art: Match the v6 call to action: a bronze rounded Get Started and a card-style Continue with GitHub (52px, 56px from 1180px)
* :wheelchair: Put the top bar in a banner landmark and make each slide title the page's single `h1` (no axe issues at any width)
* :arrow_up: Pin the published ab-nextjs-components 0.2.3, ab-nextjs-core 0.2.3, ab-nextjs-theme 0.3.7 & ab-nextjs-animations 0.2.5, with exact release-age pins that expire 24h after each publish, and drop the expired pins
* :white_check_mark: Test the 10 slides, the playground drawer (dialog, Esc, backdrop tap, real-touch swipe, hit-testing, focus return) and the packaged scenes, and refresh the Welcome visual baselines

### [0.2.20](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.19...v0.2.20) (2026-10-21)

* :sparkles: :iphone: Build the docs shell from packaged pieces only: the compact app bar, the sidebar (rail, version switcher, profile button), the bottom nav (Home · Packages · Search · Profile) and the 768 / 1180 / 1920 panes, where only the main pane scrolls
* :sparkles: Build Home with the packaged package cards & previews, Guides, What's new and a scroll-spied "On this page" aside with the "New" promo
* :card_file_box: Add the drawers: the mobile header (logo · language · theme), Settings (theme & language), the nav drawer (left edge swipe), the search drawer (components & hooks grouped by package, "Did you mean") and the outline drawer (right edge swipe below 1180, or the tablet `<<`)
* :sparkles: Share one `ab-pm` install key across the app & migrate the Welcome's `ab-welcome-pm`
* :globe_with_meridians: Add the Shell & Home messages in en, fr, es & ru, including the drawer and Components preview labels
* :recycle: Use the packaged `abThemeScript` instead of the app's own theme script
* :art: Load Mulish & Roboto Mono and set the Home pane widths & surfaces as token overrides
* :arrow_up: Pin the published ab-nextjs-theme 0.3.6, ab-nextjs-core ^0.2.2 & ab-nextjs-components 0.2.2 (plus hooks 0.1.7, icons 0.2.4 & fonts 0.2.6), with exact release-age pins that expire 24h after each publish
* :white_check_mark: Test the docs shell, the shell data & messages, the theme script, the shell icons and the release-age pins

### [0.2.19](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.18...v0.2.19) (2026-10-16)

* :globe_with_meridians: Polish & refine the Welcome translations in fr, es & ru
* :wheelchair: Make long Welcome slides a focusable, keyboard-scrollable region
* :heavy_plus_sign: Add @axe-core/playwright for the accessibility e2e tests
* :white_check_mark: Test the Welcome messages & the full gate table
* :white_check_mark: Add the Welcome e2e tests: gate (incl. Get Started without JavaScript), slides (incl. swipe at 390px), Splash shown once, theme, motion, axe & Cyrillic
* :bento: Add the Welcome visual snapshot baselines (s01 & s09; laptop & mobile, light & dark)
* :arrow_up: Bump ab-nextjs-theme 0.3.3 & ab-nextjs-components 0.1.12: the globe menu can be clicked with a mouse again (scoped layout `main` z-index), and the `AbInstallSnippet` tabs pass AA in every state
* :white_check_mark: Drop the globe menu & AbInstallSnippet test allowances (no axe exceptions left)
* :lipstick: Use the filled (solid bronze) AbButton for the Welcome Get Started
* Deferred: WebKit e2e, the full 72+ visual set & tablet frame, Lighthouse / JS budget, the HTTPS (`Secure`) cookie check, and a CI e2e job (0.2.20+)

### [0.2.18](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.17...v0.2.18) (2026-10-15)

* :sparkles: Add the Welcome v6 walkthrough at `/[locale]/welcome`: 9 slides built on `AbCarousel` & `AbFlowDiagram`, with Skip to the last slide and a Get Started action
* :passport_control: Gate the first home visit behind the Welcome, remembered for one year (`AB_APP_COOKIE_MAX_AGE.oneYear`); direct links, bots & browsers without `sec-fetch-dest` never see it
* :globe_with_meridians: Add the Welcome messages (en, fr, es, ru)
* :lipstick: Keep the system theme mode in the no-flash theme script
* :lipstick: Keep the Welcome diagrams clear of their header, never clip a slide's top, and show Skip as plain bronze text
* :fire: Remove the app-side theme workarounds now fixed in ab-nextjs-theme 0.3.2
* :arrow_up: Bump ab-nextjs-theme 0.3.2, ab-nextjs-components 0.1.11 & the other Ab packages for the Welcome
* :white_check_mark: Test the Welcome gate, the Get Started action, the slides, messages & scenes
* :bento: Swap the README screenshots to the Welcome v6 (laptop & mobile)

### [0.2.17](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.16...v0.2.17) (2026-10-14)

* :sparkles: Add the Splash screen (light & dark), shown on the first visit only
* :recycle: Make the Splash a thin wrapper over `ab-nextjs-components/ab-splash`, with the gate built from the i18n config
* :arrow_up: Bump ab-nextjs-components 0.1.9, ab-nextjs-hooks 0.1.5 & ab-nextjs-animations 0.2.3
* :white_check_mark: Test the Splash gate & timing (skips `/en`, bots & webdriver, and second visits)
* :pencil2: Move the global styles comment back above `globals.css`

### [0.2.16](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.15...v0.2.16) (2026-10-14)

### [0.2.15](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.14...v0.2.15) (2026-10-14)

* :lock: Add baseline security headers: HSTS, nosniff, Referrer-Policy, Permissions-Policy, COOP, `X-Frame-Options: DENY` & a report-only CSP; drop `X-Powered-By`
* :white_check_mark: Test the security headers with Vitest & Playwright (new `test:e2e` script)
* :bulb: Update the copyright year to 2026 in the license headers & the LICENSE

### [0.2.14](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.13...v0.2.14) (2026-10-14)

### [0.2.13](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.12...v0.2.13) (2026-10-08)

### [0.2.12](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.11...v0.2.12) (2026-10-08)

### [0.2.11](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.10...v0.2.11) (2026-10-06)

### [0.2.10](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.9...v0.2.10) (2026-10-06)

### [0.2.9](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.8...v0.2.9) (2026-10-06)

### [0.2.8](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.7...v0.2.8) (2026-10-05)

### [0.2.7](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.6...v0.2.7) (2026-10-05)

### [0.2.6](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.5...v0.2.6) (2026-10-03)

### [0.2.5](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.4...v0.2.5) (2026-10-03)

### [0.2.4](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.3...v0.2.4) (2026-10-03)

### [0.2.3](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.2...v0.2.3) (2026-10-03)

### [0.2.2](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.1...v0.2.2) (2026-10-03)

### [0.2.1](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.2.0...v0.2.1) (2026-10-03)

## [0.2.0](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.1.5...v0.2.0) (2025-03-09)

### [0.1.5](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.1.4...v0.1.5) (2024-06-09)

### [0.1.4](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.1.3...v0.1.4) (2024-06-07)

### [0.1.3](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.1.2...v0.1.3) (2024-06-07)

### [0.1.2](https://github.com/abraham-ukachi/ab-elements-app/compare/v0.1.1...v0.1.2) (2024-06-07)

### 0.1.1 (2024-06-07)
