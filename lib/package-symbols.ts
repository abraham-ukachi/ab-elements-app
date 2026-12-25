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
* @name: abElements Bundled Package Symbols
* @file: lib/package-symbols.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> AB_PACKAGE_SYMBOLS.components // ['AbIcon', 'AbButton', ...]
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🔎 Names the 404 search drawer shows for each Ab package.
//    Parsed once from each package's root `index.ts` (`export { AbButton }` / `export function useAbX`).
//    Bundled here so the Vercel 404 function does not `readFileSync` an untraced `node_modules` path.
//    fonts, icons, theme and core publish no `Ab*` / `useAb*` name from that root file, so their lists are empty.
//    A unit test re-parses the installed indexes and fails when this table drifts.

// 📦 one list per package id, in export order
export const AB_PACKAGE_SYMBOLS = {
  fonts: [], // 🔤 the root index exports font helpers, not Ab* / useAb* names
  icons: [], // 🔣 no root index; icons are imported from subpaths
  animations: [
    'AbSlideStepDirection', // 📦
    'AbStateCycleClass', // 📦
  ], // 🎬 motion helpers exported from the root index
  theme: [], // 🎨 the root index exports tokens, not Ab* / useAb* names
  hooks: [
    'useAbTheme', // 📦
    'AbThemeResult', // 📦
    'AbThemeMode', // 📦
    'AbResolvedTheme', // 📦
    'AbThemeModeResult', // 📦
    'useAbLocalStorage', // 📦
    'useAbMedia', // 📦
    'useAbClipboard', // 📦
    'useAbOnline', // 📶 hooks 0.2.0
    'useAbToastQueue', // 🍞 hooks 0.2.0
    'AbToastAction', // 🍞 hooks 0.2.0
    'AbToastOptions', // 🍞 hooks 0.2.0
    'useAbReducedMotion', // 📦
    'useAbScrollSpy', // 📦
    'useAbHotkey', // 📦
    'useAbHotkeyLabel', // 📦
    'useAbApplePlatform', // 📦
    'AbHotkey', // 📦
    'AbHotkeyHandler', // 📦
    'AbHotkeyLabel', // 📦
    'AbHotkeyNavigator', // 📦
    'AbHotkeyPlatform', // 📦
    'AbThemeScriptOptions', // 📦
    'useAbSwipe', // 📦
    'AbSwipeAxis', // 📦
    'AbSwipeDirection', // 📦
    'AbSwipeEvent', // 📦
    'AbSwipeLogical', // 📦
    'AbSwipePointerType', // 📦
    'AbSwipeThresholds', // 📦
    'useAbMenu', // 📦
    'useAbDialog', // 📦
    'AbDialogPart', // 📦
    'AbDialogResult', // 📦
    'AbDialog', // 📦
    'useAbToast', // 📦
    'useAbConfetti', // 📦
    'useAbDataIndexer', // 📦
    'useAbDataMapper', // 📦
    'useAbColorHexes', // 📦
    'useAbProductCart', // 📦
    'useAbProductLikes', // 📦
    'useAbProductDefaultQuantities', // 📦
    'useAbUser', // 📦
    'useAbBrand', // 📦
    'useAbBrandRequest', // 📦
    'useAbBrandLabels', // 📦
    'useAbBrandColors', // 📦
    'useAbCollection', // 📦
    'useAbCollectionRequest', // 📦
    'useAbCollectionLabels', // 📦
    'useAbColorLabels', // 📦
    'useAbCountryLabels', // 📦
    'useAbFAQ', // 📦
    'useAbFaq', // 📦
    'useAbFaqRequest', // 📦
    'useAbFilter', // 📦
    'useAbFilterRequest', // 📦
    'useAbFilterLabels', // 📦
    'useAbGenderLabels', // 📦
    'useAbLensLabels', // 📦
    'useAbMaterialLabels', // 📦
    'useAbPriceLabels', // 📦
    'useAbProduct', // 📦
    'useAbProductRequest', // 📦
    'useAbProductLabels', // 📦
    'useAbShapeLabels', // 📦
    'useAbBranchLabels', // 📦
    'useAbBridgeLabels', // 📦
    'useAbAuthRequest', // 📦
  ], // 🪝 public hooks from the root barrel
  core: [], // 🧱 the root index exports layout helpers, not Ab* / useAb* names
  components: [
    'AbIcon', // 📦
    'AbIconRegistrar', // 📦
    'AbLogo', // 📦
    'AbLinearProgress', // 📦
    'AbButton', // 📦
    'AbIconButton', // 📦
    'AbInput', // 📦
    'AbSlider', // 📦
    'AbBalloon', // 📦
    'AbAvatar', // 📦
    'AbTab', // 📦
    'AbTabs', // 📦
    'AbMenu', // 📦
    'AbCollapsible', // 📦
    'AbColor', // 📦
    'AbInfo', // 📦
    'AbLikeButton', // 📦
    'AbSearchbar', // 📦
    'AbSearchResult', // 📦
    'AbPagePaginator', // 📦
    'AbPageSwitcher', // 📦
    'AbProgressChips', // 📦
    'AbPrice', // 📦
    'AbPriceTag', // 📦
    'AbImage', // 📦
    'AbBrand', // 📦
    'AbName', // 📦
    'AbNavbar', // 📦
    'AbSidebar', // 📦
    'AbSidebarProfileButton', // 📦
    'AbToc', // 📦
    'AbTocPromo', // 📦
    'AbErrorHero', // 📦
    'AbDrawer', // 📦
    'useAbDrawer', // 📦
    'useAbEdgeSwipe', // 📦
    'AbDrawerList', // 📦
    'AbConfirmDrawer', // 📦
    'AbBottomDrawer', // 📦
    'useAbSwipeDown', // 📦
    'AbMobileHeader', // 📦
    'AbThemeModeProvider', // 📦
    'useAbThemeModeContext', // 📦
    'AbSearchDrawer', // 📦
    'AbSearchOfflineError', // 📦
    'AbTocDrawer', // 📦
    'AbNavDrawer', // 📦
    'AbSettingsDrawer', // 📦
    'AbProfileAvatar', // 📦
    'AbVersionSwitcher', // 📦
    'AbBreadcrumbs', // 📦
    'AbList', // 📦
    'AbText', // 📦
    'AbProduct', // 📦
    'AbDemoBox', // 📦
    'AbDemoCode', // 📦
    'AbPreviewCode', // 📦
    'AbPreviewStage', // 📦
    'AbPolygon', // 📦
    'AbCallout', // 📦
    'AbCodeBlock', // 📦
    'AbCodeBlockCopy', // 📦
    'AbContentTabs', // 📦
    'AbContentTab', // 📦
    'AbDocPager', // 📦
    'AbPropsTable', // 📦
    'AbToast', // 🍞 components 0.9.0
    'AbToaster', // 🍞 components 0.9.0
  ], // 🧩 public components from the root barrel
  i18n: [
    'AbI18nProvider', // 📦
    'AbI18nConfigProvider', // 📦
    'useAbI18nConfig', // 📦
    'useAbLocaleSwitch', // 📦
    'useAbFormatter', // 📦
    'useAbLocale', // 📦
    'useAbMessages', // 📦
    'useAbTranslations', // 📦
  ], // 🌍 public i18n hooks and the provider
} as const;
