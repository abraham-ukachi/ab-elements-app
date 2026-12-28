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
* @name: Database App Validation
* @file: database/validation.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> assertFontSizePx(16)
*    -|> validateUserSettings({ fontSizePx: 16, theme: 'dark' })
*
* @since: 0.2.45
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🛡️ TiDB ignores SQL CHECK constraints unless `tidb_enable_check_constraint = ON`.
//    The app therefore validates every CHECK-constrained field (and the matching ENUMs)
//    before writing `user_settings` / related rows.


// 🔠 allowed Settings > Appearance font sizes (schema CHECK: 14 | 15 | 16 | 18)
export const FONT_SIZE_PX_VALUES = [14, 15, 16, 18] as const;

// 🔠 one of the four allowed pixel sizes
export type FontSizePx = (typeof FONT_SIZE_PX_VALUES)[number];

// 🎨 Settings > Appearance > Theme
export const THEME_VALUES = ['system', 'light', 'dark'] as const;
export type ThemeValue = (typeof THEME_VALUES)[number];

// 📏 Settings > Appearance > Density
export const DENSITY_VALUES = ['compact', 'comfortable'] as const;
export type DensityValue = (typeof DENSITY_VALUES)[number];

// 📦 Settings > Docs preferences > package manager
export const PACKAGE_MANAGER_VALUES = ['pnpm', 'npm', 'yarn', 'bun'] as const;
export type PackageManagerValue = (typeof PACKAGE_MANAGER_VALUES)[number];

// 📬 Settings > Notifications digest cadence
export const DIGEST_FREQUENCY_VALUES = ['weekly', 'monthly'] as const;
export type DigestFrequencyValue = (typeof DIGEST_FREQUENCY_VALUES)[number];

// 🌐 short locale codes (ab-nextjs-i18n + URL prefix)
export const LOCALE_CODE_VALUES = ['en', 'fr', 'es', 'ru'] as const;
export type LocaleCodeValue = (typeof LOCALE_CODE_VALUES)[number];


/**
 * `isFontSizePx` - true when `value` is 14, 15, 16 or 18 🔠
 *
 * @param { unknown } value
 * @returns { value is FontSizePx }
 */
export function isFontSizePx(value: unknown): value is FontSizePx {
  // 🔢 only integers in the CHECK list pass
  return typeof value === 'number' && (FONT_SIZE_PX_VALUES as readonly number[]).includes(value);
}


/**
 * `assertFontSizePx` - throw unless `value` is an allowed font size 🚦
 *
 * @param { unknown } value
 * @returns { FontSizePx }
 */
export function assertFontSizePx(value: unknown): FontSizePx {
  // ✅ keep the narrowed value
  if (isFontSizePx(value)) return value;
  // 🚫 TiDB would accept 17; the app must not
  throw new Error(`font_size_px must be 14, 15, 16 or 18 (got ${String(value)})`);
}


/**
 * `isOneOf` - true when `value` is one of `allowed` 🎯
 *
 * @param { unknown } value
 * @param { readonly string[] } allowed
 * @returns { boolean }
 */
function isOneOf(value: unknown, allowed: readonly string[]): boolean {
  // 🔤 enums are strings
  return typeof value === 'string' && allowed.includes(value);
}


// 🧾 a partial settings payload the Settings screen may send
export type UserSettingsInput = {
  theme?: unknown;
  density?: unknown;
  fontSizePx?: unknown;
  packageManager?: unknown;
  localeCode?: unknown;
  digestFrequency?: unknown;
};

// ✅ / 🚫 validation result
export type ValidationResult =
  | { ok: true }
  | { ok: false; errors: string[] };


/**
 * `validateUserSettings` - collect every invalid settings field 🧪
 *
 * Missing fields are skipped (partial updates). Present fields must match the
 * schema ENUMs / CHECK list, because TiDB will not enforce the CHECK.
 *
 * @param { UserSettingsInput } input
 * @returns { ValidationResult }
 */
export function validateUserSettings(input: UserSettingsInput): ValidationResult {
  // 📋 accumulate messages so the caller can show them all
  const errors: string[] = [];

  // 🎨 theme
  if (input.theme !== undefined && !isOneOf(input.theme, THEME_VALUES)) {
    errors.push(`theme must be system, light or dark (got ${String(input.theme)})`);
  }
  // 📏 density
  if (input.density !== undefined && !isOneOf(input.density, DENSITY_VALUES)) {
    errors.push(`density must be compact or comfortable (got ${String(input.density)})`);
  }
  // 🔠 CHECK-constrained font size
  if (input.fontSizePx !== undefined && !isFontSizePx(input.fontSizePx)) {
    errors.push(`font_size_px must be 14, 15, 16 or 18 (got ${String(input.fontSizePx)})`);
  }
  // 📦 package manager
  if (input.packageManager !== undefined && !isOneOf(input.packageManager, PACKAGE_MANAGER_VALUES)) {
    errors.push(`package_manager must be pnpm, npm, yarn or bun (got ${String(input.packageManager)})`);
  }
  // 🌐 locale
  if (input.localeCode !== undefined && !isOneOf(input.localeCode, LOCALE_CODE_VALUES)) {
    errors.push(`locale_code must be en, fr, es or ru (got ${String(input.localeCode)})`);
  }
  // 📬 digest cadence (email_preferences)
  if (input.digestFrequency !== undefined && !isOneOf(input.digestFrequency, DIGEST_FREQUENCY_VALUES)) {
    errors.push(`digest_frequency must be weekly or monthly (got ${String(input.digestFrequency)})`);
  }

  // 🚦 empty error list means the payload is safe to write
  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}
