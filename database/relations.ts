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
* @name: Drizzle Relations
* @file: database/relations.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> import { userRelations, profilesRelations } from './relations'
*    -|>
*
* @since: 0.2.45
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🔗 Drizzle `relations(...)` so Better Auth joins and app queries can walk the graph.


// import `relations` from `drizzle-orm` 🔗
import { relations } from 'drizzle-orm';
// import Better Auth tables 🔐
import { account, session, user, verification } from './auth-schema.ts';
// import every app table 📦
import {
  announcements,
  auditLogs,
  bookmarks,
  docHeadings,
  docPageRelations,
  docPages,
  docPageStats,
  docSections,
  docVersions,
  elementExamples,
  elementProps,
  elements,
  emailDeliveries,
  emailPreferences,
  feedback,
  locales,
  packageVersions,
  packages,
  profiles,
  recentlyViewed,
  searchDocuments,
  searchQueries,
  userSettings,
} from './app-schema.ts';


// 👤 Better Auth user → sessions, accounts, and every user-owned app table
export const userRelations = relations(user, ({ many, one }) => ({
  sessions: many(session),
  accounts: many(account),
  profile: one(profiles),
  settings: one(userSettings),
  emailPreferences: one(emailPreferences),
  bookmarks: many(bookmarks),
  recentlyViewed: many(recentlyViewed),
  searchQueries: many(searchQueries),
  feedback: many(feedback),
  auditLogs: many(auditLogs),
  announcements: many(announcements),
  emailDeliveries: many(emailDeliveries),
}));


// 🍪 session belongs to one user; audit logs may point at it
export const sessionRelations = relations(session, ({ one, many }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
  auditLogs: many(auditLogs),
}));


// 🔐 account belongs to one user
export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}));


// ✉️ verification rows may be referenced by outbound mail
export const verificationRelations = relations(verification, ({ many }) => ({
  emailDeliveries: many(emailDeliveries),
}));


// 📛 profile is 1:1 with user
export const profilesRelations = relations(profiles, ({ one }) => ({
  user: one(user, { fields: [profiles.userId], references: [user.id] }),
}));


// ⚙️ settings belong to a user, a locale and an optional docs version
export const userSettingsRelations = relations(userSettings, ({ one }) => ({
  user: one(user, { fields: [userSettings.userId], references: [user.id] }),
  locale: one(locales, { fields: [userSettings.localeCode], references: [locales.code] }),
  docsVersion: one(docVersions, { fields: [userSettings.docsVersionId], references: [docVersions.id] }),
}));


// 📬 email preferences are 1:1 with user
export const emailPreferencesRelations = relations(emailPreferences, ({ one }) => ({
  user: one(user, { fields: [emailPreferences.userId], references: [user.id] }),
}));


// 🌐 a locale is chosen by many settings rows
export const localesRelations = relations(locales, ({ many }) => ({
  userSettings: many(userSettings),
}));


// 📦 package → versions, elements, pages, announcements
export const packagesRelations = relations(packages, ({ many }) => ({
  versions: many(packageVersions),
  elements: many(elements),
  docPages: many(docPages),
  announcements: many(announcements),
}));


// 🏷️ version belongs to a package
export const packageVersionsRelations = relations(packageVersions, ({ one, many }) => ({
  package: one(packages, { fields: [packageVersions.packageId], references: [packages.id] }),
  announcements: many(announcements),
}));


// 🧱 element → props, examples, optional docs page
export const elementsRelations = relations(elements, ({ one, many }) => ({
  package: one(packages, { fields: [elements.packageId], references: [packages.id] }),
  props: many(elementProps),
  examples: many(elementExamples),
  docPages: many(docPages),
}));


export const elementPropsRelations = relations(elementProps, ({ one }) => ({
  element: one(elements, { fields: [elementProps.elementId], references: [elements.id] }),
}));


export const elementExamplesRelations = relations(elementExamples, ({ one }) => ({
  element: one(elements, { fields: [elementExamples.elementId], references: [elements.id] }),
}));


// 📚 docs version → sections, pages, search docs, settings
export const docVersionsRelations = relations(docVersions, ({ many }) => ({
  sections: many(docSections),
  pages: many(docPages),
  searchDocuments: many(searchDocuments),
  userSettings: many(userSettings),
}));


export const docSectionsRelations = relations(docSections, ({ one, many }) => ({
  version: one(docVersions, { fields: [docSections.docVersionId], references: [docVersions.id] }),
  pages: many(docPages),
}));


export const docPagesRelations = relations(docPages, ({ one, many }) => ({
  version: one(docVersions, { fields: [docPages.docVersionId], references: [docVersions.id] }),
  section: one(docSections, { fields: [docPages.sectionId], references: [docSections.id] }),
  parent: one(docPages, {
    fields: [docPages.parentId],
    references: [docPages.id],
    relationName: 'doc_pages_parent',
  }),
  children: many(docPages, { relationName: 'doc_pages_parent' }),
  package: one(packages, { fields: [docPages.packageId], references: [packages.id] }),
  element: one(elements, { fields: [docPages.elementId], references: [elements.id] }),
  headings: many(docHeadings),
  stats: one(docPageStats),
  bookmarks: many(bookmarks),
  recentlyViewed: many(recentlyViewed),
  feedback: many(feedback),
  searchDocuments: many(searchDocuments),
  relatedFrom: many(docPageRelations, { relationName: 'doc_page_relations_page' }),
  relatedTo: many(docPageRelations, { relationName: 'doc_page_relations_related' }),
}));


export const docHeadingsRelations = relations(docHeadings, ({ one, many }) => ({
  page: one(docPages, { fields: [docHeadings.pageId], references: [docPages.id] }),
  parent: one(docHeadings, {
    fields: [docHeadings.parentId],
    references: [docHeadings.id],
    relationName: 'doc_headings_parent',
  }),
  children: many(docHeadings, { relationName: 'doc_headings_parent' }),
}));


export const docPageRelationsRelations = relations(docPageRelations, ({ one }) => ({
  page: one(docPages, {
    fields: [docPageRelations.pageId],
    references: [docPages.id],
    relationName: 'doc_page_relations_page',
  }),
  related: one(docPages, {
    fields: [docPageRelations.relatedPageId],
    references: [docPages.id],
    relationName: 'doc_page_relations_related',
  }),
}));


export const docPageStatsRelations = relations(docPageStats, ({ one }) => ({
  page: one(docPages, { fields: [docPageStats.pageId], references: [docPages.id] }),
}));


export const searchDocumentsRelations = relations(searchDocuments, ({ one, many }) => ({
  version: one(docVersions, { fields: [searchDocuments.docVersionId], references: [docVersions.id] }),
  page: one(docPages, { fields: [searchDocuments.pageId], references: [docPages.id] }),
  queries: many(searchQueries),
}));


export const searchQueriesRelations = relations(searchQueries, ({ one }) => ({
  user: one(user, { fields: [searchQueries.userId], references: [user.id] }),
  selectedDoc: one(searchDocuments, { fields: [searchQueries.selectedDocId], references: [searchDocuments.id] }),
}));


export const bookmarksRelations = relations(bookmarks, ({ one }) => ({
  user: one(user, { fields: [bookmarks.userId], references: [user.id] }),
  page: one(docPages, { fields: [bookmarks.pageId], references: [docPages.id] }),
}));


export const recentlyViewedRelations = relations(recentlyViewed, ({ one }) => ({
  user: one(user, { fields: [recentlyViewed.userId], references: [user.id] }),
  page: one(docPages, { fields: [recentlyViewed.pageId], references: [docPages.id] }),
}));


export const announcementsRelations = relations(announcements, ({ one }) => ({
  package: one(packages, { fields: [announcements.packageId], references: [packages.id] }),
  packageVersion: one(packageVersions, { fields: [announcements.packageVersionId], references: [packageVersions.id] }),
  author: one(user, { fields: [announcements.createdBy], references: [user.id] }),
}));


export const emailDeliveriesRelations = relations(emailDeliveries, ({ one }) => ({
  user: one(user, { fields: [emailDeliveries.userId], references: [user.id] }),
  verification: one(verification, { fields: [emailDeliveries.verificationId], references: [verification.id] }),
}));


export const feedbackRelations = relations(feedback, ({ one }) => ({
  user: one(user, { fields: [feedback.userId], references: [user.id] }),
  page: one(docPages, { fields: [feedback.pageId], references: [docPages.id] }),
}));


export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(user, { fields: [auditLogs.userId], references: [user.id] }),
  session: one(session, { fields: [auditLogs.sessionId], references: [session.id] }),
}));
