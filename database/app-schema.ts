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
* @name: abElements App Drizzle Schema
* @file: database/app-schema.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> import { profiles, userSettings, packages } from './app-schema'
*    -|>
*
* @since: 0.2.45
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📦 App + catalogue tables from database/schema.sql.
//    User-owned rows reference Better Auth `user.id` (varchar(36)), never the old BIGINT `users.id`.


// import Drizzle's SQL helper for CHECK constraints 🛡️
import { sql } from 'drizzle-orm';
// import the MySQL column builders 🧱
import {
  bigint,
  binary,
  boolean,
  char,
  check,
  datetime,
  foreignKey,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  smallint,
  text,
  uniqueIndex,
  varchar,
  varbinary,
} from 'drizzle-orm/mysql-core';
// import Better Auth's user table (string ids) 🔐
import { AUTH_ID_LENGTH, session, user, verification } from './auth-schema.ts';


// 🕒 DATETIME(3) stored in UTC by the app
const utc = (name: string) => datetime(name, { fsp: 3, mode: 'date' });


// =============================================================================
// 1. LOOKUPS
// =============================================================================

// 🌐 languages offered in Settings > Docs preferences > Language
export const locales = mysqlTable('locales', {
  code: varchar('code', { length: 16 }).primaryKey(), // 🗣️ en / fr / es / ru
  englishName: varchar('english_name', { length: 64 }).notNull(),
  nativeName: varchar('native_name', { length: 64 }).notNull(),
  isRtl: boolean('is_rtl').notNull().default(false),
  isEnabled: boolean('is_enabled').notNull().default(true),
  sortOrder: smallint('sort_order').notNull().default(0),
    createdAt: utc('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
});


// 📚 'Docs v1.x' version switcher (declared before user_settings so the FK can point here)
export const docVersions = mysqlTable(
  'doc_versions',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    label: varchar('label', { length: 16 }).notNull(),
    slug: varchar('slug', { length: 16 }).notNull(),
    status: mysqlEnum('status', ['next', 'current', 'legacy', 'archived']).notNull().default('current'),
    isDefault: boolean('is_default').notNull().default(false),
    releasedAt: utc('released_at'),
    createdAt: utc('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    uniqueIndex('uq_doc_versions_slug').on(table.slug),
  ],
);


// =============================================================================
// 2. PROFILE (Better Auth owns identity; this is the public Profile screen)
// =============================================================================

// 👤 public-ish profile data (Profile screen header)
export const profiles = mysqlTable('profiles', {
  userId: varchar('user_id', { length: AUTH_ID_LENGTH })
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  displayName: varchar('display_name', { length: 100 }).notNull(), // 📛 Register > Name
  initials: varchar('initials', { length: 4 }), // 🔤 avatar fallback
  avatarUrl: varchar('avatar_url', { length: 2048 }),
  avatarSource: mysqlEnum('avatar_source', ['initials', 'github', 'upload']).notNull().default('initials'),
  bio: varchar('bio', { length: 280 }),
  websiteUrl: varchar('website_url', { length: 2048 }),
  location: varchar('location', { length: 100 }),
  timezone: varchar('timezone', { length: 64 }), // 🌍 IANA, e.g. Europe/Paris
  createdAt: utc('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  updatedAt: utc('updated_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
});


// =============================================================================
// 3. SETTINGS & PREFERENCES
// =============================================================================

// ⚙️ synced appearance + docs preferences (Settings screen)
export const userSettings = mysqlTable(
  'user_settings',
  {
    userId: varchar('user_id', { length: AUTH_ID_LENGTH })
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),
    theme: mysqlEnum('theme', ['system', 'light', 'dark']).notNull().default('system'),
    accentColor: varchar('accent_color', { length: 32 }).notNull().default('primary'),
    density: mysqlEnum('density', ['compact', 'comfortable']).notNull().default('comfortable'),
    fontSizePx: smallint('font_size_px', { unsigned: true }).notNull().default(16), // 🔠 14 | 15 | 16 | 18
    reducedMotion: boolean('reduced_motion'), // NULL = follow OS
    alwaysShowFocusRings: boolean('always_show_focus_rings').notNull().default(false),
    packageManager: mysqlEnum('package_manager', ['pnpm', 'npm', 'yarn', 'bun']).notNull().default('pnpm'),
    localeCode: varchar('locale_code', { length: 16 }).notNull().default('en'),
    docsVersionId: int('docs_version_id', { unsigned: true }),
    sidebarCollapsed: boolean('sidebar_collapsed').notNull().default(false),
    settingsVersion: int('settings_version', { unsigned: true }).notNull().default(1),
    createdAt: utc('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
    updatedAt: utc('updated_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    index('ix_user_settings_locale').on(table.localeCode),
    index('ix_user_settings_docs_version').on(table.docsVersionId),
    // 🛡️ TiDB ignores this CHECK unless tidb_enable_check_constraint = ON; the app validates too
    check('ck_user_settings_font_size', sql`${table.fontSizePx} IN (14, 15, 16, 18)`),
    foreignKey({
      name: 'fk_user_settings_locale',
      columns: [table.localeCode],
      foreignColumns: [locales.code],
    }).onUpdate('cascade'),
    foreignKey({
      name: 'fk_user_settings_docs_version',
      columns: [table.docsVersionId],
      foreignColumns: [docVersions.id],
    }).onDelete('set null'),
  ],
);


// 📬 Settings > Notifications + legally required mail toggles
export const emailPreferences = mysqlTable(
  'email_preferences',
  {
    userId: varchar('user_id', { length: AUTH_ID_LENGTH })
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),
    whatsNewDigest: boolean('whats_new_digest').notNull().default(true),
    digestFrequency: mysqlEnum('digest_frequency', ['weekly', 'monthly']).notNull().default('monthly'),
    productAnnouncements: boolean('product_announcements').notNull().default(false),
    securityAlerts: boolean('security_alerts').notNull().default(true),
    unsubscribeTokenHash: binary('unsubscribe_token_hash', { length: 32 }),
    unsubscribedAllAt: utc('unsubscribed_all_at'),
    updatedAt: utc('updated_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    uniqueIndex('uq_email_prefs_unsub').on(table.unsubscribeTokenHash),
  ],
);


// =============================================================================
// 4. CATALOGUE
// =============================================================================

// 📦 npm packages documented by AbElements
export const packages = mysqlTable(
  'packages',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    slug: varchar('slug', { length: 64 }).notNull(),
    npmName: varchar('npm_name', { length: 214 }).notNull(),
    displayName: varchar('display_name', { length: 64 }).notNull(),
    framework: mysqlEnum('framework', ['nextjs', 'react', 'vue', 'lit', 'flutter']).notNull().default('nextjs'),
    tagline: varchar('tagline', { length: 160 }),
    description: text('description'),
    iconName: varchar('icon_name', { length: 64 }),
    githubRepo: varchar('github_repo', { length: 140 }),
    defaultBranch: varchar('default_branch', { length: 64 }).notNull().default('main'),
    status: mysqlEnum('status', ['planned', 'pending', 'beta', 'stable', 'deprecated']).notNull().default('pending'),
    latestVersion: varchar('latest_version', { length: 32 }),
    sortOrder: smallint('sort_order').notNull().default(0),
    isPublished: boolean('is_published').notNull().default(true),
    createdAt: utc('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
    updatedAt: utc('updated_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    uniqueIndex('uq_packages_slug').on(table.framework, table.slug),
    uniqueIndex('uq_packages_npm_name').on(table.npmName),
    index('ix_packages_sort').on(table.isPublished, table.sortOrder),
  ],
);


// 🏷️ released versions per package
export const packageVersions = mysqlTable(
  'package_versions',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    packageId: int('package_id', { unsigned: true }).notNull(),
    version: varchar('version', { length: 32 }).notNull(),
    releaseLine: varchar('release_line', { length: 16 }).notNull(),
    channel: mysqlEnum('channel', ['latest', 'beta', 'next', 'canary']).notNull().default('latest'),
    isLatest: boolean('is_latest').notNull().default(false),
    gitTag: varchar('git_tag', { length: 64 }),
    changelogMd: text('changelog_md'),
    nextPeerRange: varchar('next_peer_range', { length: 64 }),
    reactPeerRange: varchar('react_peer_range', { length: 64 }),
    deprecatedMessage: varchar('deprecated_message', { length: 255 }),
    releasedAt: utc('released_at').notNull(),
    createdAt: utc('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    uniqueIndex('uq_package_versions').on(table.packageId, table.version),
    index('ix_package_versions_latest').on(table.packageId, table.isLatest),
    index('ix_package_versions_released').on(table.releasedAt),
    foreignKey({
      name: 'fk_package_versions_package',
      columns: [table.packageId],
      foreignColumns: [packages.id],
    }).onDelete('restrict'),
  ],
);


// 🧱 everything a package exports
export const elements = mysqlTable(
  'elements',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    packageId: int('package_id', { unsigned: true }).notNull(),
    slug: varchar('slug', { length: 100 }).notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    exportName: varchar('export_name', { length: 100 }).notNull(),
    kind: mysqlEnum('kind', [
      'component',
      'layout',
      'hook',
      'helper',
      'provider',
      'icon',
      'icon_set',
      'animation',
      'font',
      'theme_token',
      'type',
    ]).notNull(),
    rendering: mysqlEnum('rendering', ['client', 'server', 'universal']).notNull().default('universal'),
    importPath: varchar('import_path', { length: 255 }).notNull(),
    sourcePath: varchar('source_path', { length: 255 }),
    summary: varchar('summary', { length: 500 }),
    status: mysqlEnum('status', ['pending', 'beta', 'stable', 'deprecated']).notNull().default('stable'),
    sinceVersion: varchar('since_version', { length: 32 }),
    sortOrder: smallint('sort_order').notNull().default(0),
    createdAt: utc('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
    updatedAt: utc('updated_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    uniqueIndex('uq_elements_export').on(table.packageId, table.exportName, table.rendering),
    index('ix_elements_slug').on(table.packageId, table.slug),
    index('ix_elements_kind').on(table.kind),
    foreignKey({
      name: 'fk_elements_package',
      columns: [table.packageId],
      foreignColumns: [packages.id],
    }).onDelete('cascade'),
  ],
);


// 📋 props table on element docs
export const elementProps = mysqlTable(
  'element_props',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    elementId: bigint('element_id', { mode: 'number', unsigned: true }).notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    typeSignature: varchar('type_signature', { length: 1024 }).notNull(),
    defaultValue: varchar('default_value', { length: 255 }),
    isRequired: boolean('is_required').notNull().default(false),
    description: varchar('description', { length: 1000 }),
    deprecated: boolean('deprecated').notNull().default(false),
    sortOrder: smallint('sort_order').notNull().default(0),
  },
  (table) => [
    uniqueIndex('uq_element_props').on(table.elementId, table.name),
    foreignKey({
      name: 'fk_element_props_element',
      columns: [table.elementId],
      foreignColumns: [elements.id],
    }).onDelete('cascade'),
  ],
);


// 👀 live Preview / Code tabs
export const elementExamples = mysqlTable(
  'element_examples',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    elementId: bigint('element_id', { mode: 'number', unsigned: true }).notNull(),
    slug: varchar('slug', { length: 100 }).notNull(),
    title: varchar('title', { length: 150 }).notNull(),
    filename: varchar('filename', { length: 150 }),
    language: varchar('language', { length: 32 }).notNull().default('tsx'),
    code: text('code').notNull(),
    previewKey: varchar('preview_key', { length: 150 }),
    sortOrder: smallint('sort_order').notNull().default(0),
    createdAt: utc('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
    updatedAt: utc('updated_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    uniqueIndex('uq_element_examples').on(table.elementId, table.slug),
    foreignKey({
      name: 'fk_element_examples_element',
      columns: [table.elementId],
      foreignColumns: [elements.id],
    }).onDelete('cascade'),
  ],
);


// =============================================================================
// 5. DOCS CONTENT
// =============================================================================

// 🗂️ sidebar groups
export const docSections = mysqlTable(
  'doc_sections',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    docVersionId: int('doc_version_id', { unsigned: true }).notNull(),
    slug: varchar('slug', { length: 64 }).notNull(),
    title: varchar('title', { length: 100 }).notNull(),
    requiresAuth: boolean('requires_auth').notNull().default(false),
    sortOrder: smallint('sort_order').notNull().default(0),
  },
  (table) => [
    uniqueIndex('uq_doc_sections').on(table.docVersionId, table.slug),
    foreignKey({
      name: 'fk_doc_sections_version',
      columns: [table.docVersionId],
      foreignColumns: [docVersions.id],
    }).onDelete('cascade'),
  ],
);


// 📄 every docs page (content stays in MDX)
export const docPages = mysqlTable(
  'doc_pages',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    docVersionId: int('doc_version_id', { unsigned: true }).notNull(),
    sectionId: int('section_id', { unsigned: true }),
    parentId: bigint('parent_id', { mode: 'number', unsigned: true }),
    packageId: int('package_id', { unsigned: true }),
    elementId: bigint('element_id', { mode: 'number', unsigned: true }),
    kind: mysqlEnum('kind', ['guide', 'package', 'element', 'reference', 'changelog', 'page']).notNull().default('guide'),
    slug: varchar('slug', { length: 100 }).notNull(),
    path: varchar('path', { length: 255 }).notNull(),
    title: varchar('title', { length: 150 }).notNull(),
    description: varchar('description', { length: 500 }),
    iconName: varchar('icon_name', { length: 64 }),
    mdxSourcePath: varchar('mdx_source_path', { length: 255 }),
    contentHash: binary('content_hash', { length: 32 }),
    editUrl: varchar('edit_url', { length: 2048 }),
    sourceUrl: varchar('source_url', { length: 2048 }),
    sortOrder: smallint('sort_order').notNull().default(0),
    isPublished: boolean('is_published').notNull().default(true),
    publishedAt: utc('published_at'),
    createdAt: utc('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
    updatedAt: utc('updated_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    uniqueIndex('uq_doc_pages_path').on(table.docVersionId, table.path),
    index('ix_doc_pages_section').on(table.sectionId, table.sortOrder),
    index('ix_doc_pages_parent').on(table.parentId),
    index('ix_doc_pages_package').on(table.packageId),
    index('ix_doc_pages_element').on(table.elementId),
    foreignKey({
      name: 'fk_doc_pages_version',
      columns: [table.docVersionId],
      foreignColumns: [docVersions.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'fk_doc_pages_section',
      columns: [table.sectionId],
      foreignColumns: [docSections.id],
    }).onDelete('set null'),
    foreignKey({
      name: 'fk_doc_pages_parent',
      columns: [table.parentId],
      foreignColumns: [table.id],
    }).onDelete('set null'),
    foreignKey({
      name: 'fk_doc_pages_package',
      columns: [table.packageId],
      foreignColumns: [packages.id],
    }).onDelete('set null'),
    foreignKey({
      name: 'fk_doc_pages_element',
      columns: [table.elementId],
      foreignColumns: [elements.id],
    }).onDelete('set null'),
  ],
);


// 📑 'On this page' headings
export const docHeadings = mysqlTable(
  'doc_headings',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    pageId: bigint('page_id', { mode: 'number', unsigned: true }).notNull(),
    parentId: bigint('parent_id', { mode: 'number', unsigned: true }),
    anchor: varchar('anchor', { length: 150 }).notNull(),
    text: varchar('text', { length: 255 }).notNull(),
    level: smallint('level', { unsigned: true }).notNull(),
    sortOrder: smallint('sort_order').notNull().default(0),
  },
  (table) => [
    uniqueIndex('uq_doc_headings').on(table.pageId, table.anchor),
    index('ix_doc_headings_parent').on(table.parentId),
    foreignKey({
      name: 'fk_doc_headings_page',
      columns: [table.pageId],
      foreignColumns: [docPages.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'fk_doc_headings_parent',
      columns: [table.parentId],
      foreignColumns: [table.id],
    }).onDelete('cascade'),
  ],
);


// 🔗 Related card in the docs aside
export const docPageRelations = mysqlTable(
  'doc_page_relations',
  {
    pageId: bigint('page_id', { mode: 'number', unsigned: true }).notNull(),
    relatedPageId: bigint('related_page_id', { mode: 'number', unsigned: true }).notNull(),
    sortOrder: smallint('sort_order').notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.pageId, table.relatedPageId] }),
    index('ix_doc_page_relations_related').on(table.relatedPageId),
    foreignKey({
      name: 'fk_doc_rel_page',
      columns: [table.pageId],
      foreignColumns: [docPages.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'fk_doc_rel_related',
      columns: [table.relatedPageId],
      foreignColumns: [docPages.id],
    }).onDelete('cascade'),
  ],
);


// ↪️ 404 suggestions + permanent redirects
export const redirects = mysqlTable(
  'redirects',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    fromPath: varchar('from_path', { length: 255 }).notNull(),
    toPath: varchar('to_path', { length: 255 }).notNull(),
    statusCode: smallint('status_code', { unsigned: true }).notNull().default(308),
    isSuggestion: boolean('is_suggestion').notNull().default(false),
    hits: int('hits', { unsigned: true }).notNull().default(0),
    lastHitAt: utc('last_hit_at'),
    createdAt: utc('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    uniqueIndex('uq_redirects_from').on(table.fromPath),
  ],
);


// 📈 aggregated views
export const docPageStats = mysqlTable(
  'doc_page_stats',
  {
    pageId: bigint('page_id', { mode: 'number', unsigned: true }).primaryKey(),
    viewsTotal: bigint('views_total', { mode: 'number', unsigned: true }).notNull().default(0),
    views7d: int('views_7d', { unsigned: true }).notNull().default(0),
    views30d: int('views_30d', { unsigned: true }).notNull().default(0),
    bookmarksCount: int('bookmarks_count', { unsigned: true }).notNull().default(0),
    helpfulYes: int('helpful_yes', { unsigned: true }).notNull().default(0),
    helpfulNo: int('helpful_no', { unsigned: true }).notNull().default(0),
    lastViewedAt: utc('last_viewed_at'),
    updatedAt: utc('updated_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    index('ix_doc_page_stats_popular').on(table.views7d),
    foreignKey({
      name: 'fk_doc_page_stats_page',
      columns: [table.pageId],
      foreignColumns: [docPages.id],
    }).onDelete('cascade'),
  ],
);


// =============================================================================
// 6. SEARCH, BOOKMARKS, HISTORY
// =============================================================================

// 🔎 denormalised search documents
export const searchDocuments = mysqlTable(
  'search_documents',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    docVersionId: int('doc_version_id', { unsigned: true }).notNull(),
    entityType: mysqlEnum('entity_type', ['package', 'element', 'prop', 'page', 'heading', 'guide']).notNull(),
    entityId: bigint('entity_id', { mode: 'number', unsigned: true }).notNull(),
    pageId: bigint('page_id', { mode: 'number', unsigned: true }),
    title: varchar('title', { length: 255 }).notNull(),
    breadcrumb: varchar('breadcrumb', { length: 255 }),
    url: varchar('url', { length: 512 }).notNull(),
    keywords: varchar('keywords', { length: 1024 }),
    excerpt: text('excerpt'),
    weight: smallint('weight').notNull().default(0),
    updatedAt: utc('updated_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    uniqueIndex('uq_search_documents_entity').on(table.docVersionId, table.entityType, table.entityId),
    index('ix_search_documents_title').on(table.title),
    index('ix_search_documents_page').on(table.pageId),
    foreignKey({
      name: 'fk_search_documents_version',
      columns: [table.docVersionId],
      foreignColumns: [docVersions.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'fk_search_documents_page',
      columns: [table.pageId],
      foreignColumns: [docPages.id],
    }).onDelete('cascade'),
  ],
);


// 🕘 recent searches
export const searchQueries = mysqlTable(
  'search_queries',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    userId: varchar('user_id', { length: AUTH_ID_LENGTH }), // NULL = signed-out visitor
    anonId: char('anon_id', { length: 26 }),
    query: varchar('query', { length: 255 }).notNull(),
    scope: mysqlEnum('scope', ['all', 'components', 'props', 'guides', 'packages']).notNull().default('all'),
    source: mysqlEnum('source', ['cmdk', 'searchbar', 'not_found']).notNull().default('cmdk'),
    resultsCount: smallint('results_count', { unsigned: true }).notNull().default(0),
    selectedUrl: varchar('selected_url', { length: 512 }),
    selectedDocId: bigint('selected_doc_id', { mode: 'number', unsigned: true }),
    clearedAt: utc('cleared_at'),
    createdAt: utc('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    index('ix_search_queries_user').on(table.userId, table.clearedAt, table.createdAt),
    index('ix_search_queries_anon').on(table.anonId, table.createdAt),
    index('ix_search_queries_created').on(table.createdAt),
    foreignKey({
      name: 'fk_search_queries_user',
      columns: [table.userId],
      foreignColumns: [user.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'fk_search_queries_doc',
      columns: [table.selectedDocId],
      foreignColumns: [searchDocuments.id],
    }).onDelete('set null'),
  ],
);


// 🔖 Profile > Bookmarked docs
export const bookmarks = mysqlTable(
  'bookmarks',
  {
    userId: varchar('user_id', { length: AUTH_ID_LENGTH }).notNull(),
    pageId: bigint('page_id', { mode: 'number', unsigned: true }).notNull(),
    note: varchar('note', { length: 280 }),
    createdAt: utc('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.pageId] }),
    index('ix_bookmarks_user_created').on(table.userId, table.createdAt),
    index('ix_bookmarks_page').on(table.pageId),
    foreignKey({
      name: 'fk_bookmarks_user',
      columns: [table.userId],
      foreignColumns: [user.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'fk_bookmarks_page',
      columns: [table.pageId],
      foreignColumns: [docPages.id],
    }).onDelete('cascade'),
  ],
);


// 👀 Profile > Recently viewed
export const recentlyViewed = mysqlTable(
  'recently_viewed',
  {
    userId: varchar('user_id', { length: AUTH_ID_LENGTH }).notNull(),
    pageId: bigint('page_id', { mode: 'number', unsigned: true }).notNull(),
    viewCount: int('view_count', { unsigned: true }).notNull().default(1),
    firstViewedAt: utc('first_viewed_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
    lastViewedAt: utc('last_viewed_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.pageId] }),
    index('ix_recently_viewed_user_last').on(table.userId, table.lastViewedAt),
    index('ix_recently_viewed_page').on(table.pageId),
    foreignKey({
      name: 'fk_recently_viewed_user',
      columns: [table.userId],
      foreignColumns: [user.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'fk_recently_viewed_page',
      columns: [table.pageId],
      foreignColumns: [docPages.id],
    }).onDelete('cascade'),
  ],
);


// =============================================================================
// 7. COMMUNICATION, FEEDBACK & AUDIT
// =============================================================================

// 📣 Home aside highlights
export const announcements = mysqlTable(
  'announcements',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    badge: varchar('badge', { length: 16 }).notNull().default('New'),
    title: varchar('title', { length: 150 }).notNull(),
    body: varchar('body', { length: 500 }),
    url: varchar('url', { length: 512 }),
    packageId: int('package_id', { unsigned: true }),
    packageVersionId: bigint('package_version_id', { mode: 'number', unsigned: true }),
    startsAt: utc('starts_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
    endsAt: utc('ends_at'),
    includeInDigest: boolean('include_in_digest').notNull().default(true),
    createdBy: varchar('created_by', { length: AUTH_ID_LENGTH }),
    createdAt: utc('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    index('ix_announcements_active').on(table.startsAt, table.endsAt),
    index('ix_announcements_package').on(table.packageId),
    index('ix_announcements_version').on(table.packageVersionId),
    index('ix_announcements_created_by').on(table.createdBy),
    foreignKey({
      name: 'fk_announcements_package',
      columns: [table.packageId],
      foreignColumns: [packages.id],
    }).onDelete('set null'),
    foreignKey({
      name: 'fk_announcements_version',
      columns: [table.packageVersionId],
      foreignColumns: [packageVersions.id],
    }).onDelete('set null'),
    foreignKey({
      name: 'fk_announcements_author',
      columns: [table.createdBy],
      foreignColumns: [user.id],
    }).onDelete('set null'),
  ],
);


// ✉️ outbound mail log (no bodies stored)
export const emailDeliveries = mysqlTable(
  'email_deliveries',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    userId: varchar('user_id', { length: AUTH_ID_LENGTH }),
    toEmail: varchar('to_email', { length: 320 }).notNull(),
    template: mysqlEnum('template', [
      'magic_sign_in',
      'magic_sign_up',
      'email_verification',
      'password_reset',
      'email_change',
      'password_changed',
      'new_sign_in',
      'whats_new_digest',
      'account_deleted',
    ]).notNull(),
    verificationId: varchar('verification_id', { length: AUTH_ID_LENGTH }),
    provider: varchar('provider', { length: 32 }),
    providerMessageId: varchar('provider_message_id', { length: 191 }),
    status: mysqlEnum('status', ['queued', 'sent', 'delivered', 'bounced', 'complained', 'failed']).notNull().default('queued'),
    error: varchar('error', { length: 500 }),
    createdAt: utc('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
    sentAt: utc('sent_at'),
  },
  (table) => [
    index('ix_email_deliveries_user').on(table.userId, table.createdAt),
    index('ix_email_deliveries_verification').on(table.verificationId),
    index('ix_email_deliveries_provider_msg').on(table.providerMessageId),
    foreignKey({
      name: 'fk_email_deliveries_user',
      columns: [table.userId],
      foreignColumns: [user.id],
    }).onDelete('set null'),
    foreignKey({
      name: 'fk_email_deliveries_verification',
      columns: [table.verificationId],
      foreignColumns: [verification.id],
    }).onDelete('set null'),
  ],
);


// 📝 Report an issue / broken link / helpful votes
export const feedback = mysqlTable(
  'feedback',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    userId: varchar('user_id', { length: AUTH_ID_LENGTH }),
    pageId: bigint('page_id', { mode: 'number', unsigned: true }),
    kind: mysqlEnum('kind', ['broken_link', 'issue', 'helpful', 'not_helpful', 'suggestion']).notNull(),
    path: varchar('path', { length: 512 }).notNull(),
    message: text('message'),
    contactEmail: varchar('contact_email', { length: 320 }),
    githubIssueUrl: varchar('github_issue_url', { length: 512 }),
    status: mysqlEnum('status', ['new', 'triaged', 'resolved', 'spam']).notNull().default('new'),
    userAgent: varchar('user_agent', { length: 512 }),
    createdAt: utc('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
    updatedAt: utc('updated_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    index('ix_feedback_status').on(table.status, table.createdAt),
    index('ix_feedback_page').on(table.pageId),
    index('ix_feedback_user').on(table.userId),
    foreignKey({
      name: 'fk_feedback_user',
      columns: [table.userId],
      foreignColumns: [user.id],
    }).onDelete('set null'),
    foreignKey({
      name: 'fk_feedback_page',
      columns: [table.pageId],
      foreignColumns: [docPages.id],
    }).onDelete('set null'),
  ],
);


// 🕵️ security & account audit trail
export const auditLogs = mysqlTable(
  'audit_logs',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    userId: varchar('user_id', { length: AUTH_ID_LENGTH }), // kept as NULL after account deletion
    sessionId: varchar('session_id', { length: AUTH_ID_LENGTH }),
    event: varchar('event', { length: 64 }).notNull(),
    ipAddress: varbinary('ip_address', { length: 16 }),
    userAgent: varchar('user_agent', { length: 512 }),
    metadata: json('metadata'),
    createdAt: utc('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (table) => [
    index('ix_audit_logs_user').on(table.userId, table.createdAt),
    index('ix_audit_logs_session').on(table.sessionId),
    index('ix_audit_logs_event').on(table.event, table.createdAt),
    foreignKey({
      name: 'fk_audit_logs_user',
      columns: [table.userId],
      foreignColumns: [user.id],
    }).onDelete('set null'),
    foreignKey({
      name: 'fk_audit_logs_session',
      columns: [table.sessionId],
      foreignColumns: [session.id],
    }).onDelete('set null'),
  ],
);
