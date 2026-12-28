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
* @name: Database Validation Tests
* @file: tests/unit/db-validation.test.ts
* @type: TypeScript (Vitest)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm test tests/unit/db-validation
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🧪 App-level CHECK / ENUM validation (TiDB ignores SQL CHECK by default).

import { describe, expect, it } from 'vitest';
import {
  FONT_SIZE_PX_VALUES,
  assertFontSizePx,
  isFontSizePx,
  validateUserSettings,
} from '../../database/validation';


describe('🔠 font_size_px', () => {
  it.each(FONT_SIZE_PX_VALUES)('accepts %s', (value) => {
    expect(isFontSizePx(value)).toBe(true);
    expect(assertFontSizePx(value)).toBe(value);
  });

  it.each([0, 13, 17, 19, 16.5, '16', null, undefined])('rejects %s', (value) => {
    expect(isFontSizePx(value)).toBe(false);
    expect(() => assertFontSizePx(value)).toThrow(/font_size_px/);
  });
});


describe('⚙️ validateUserSettings', () => {
  it('accepts a valid partial payload', () => {
    expect(validateUserSettings({ fontSizePx: 18, theme: 'dark', localeCode: 'fr' })).toEqual({ ok: true });
  });

  it('collects every invalid field', () => {
    const result = validateUserSettings({
      fontSizePx: 17,
      theme: 'neon',
      density: 'roomy',
      packageManager: 'pnpmx',
      localeCode: 'de',
      digestFrequency: 'daily',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toHaveLength(6);
    }
  });
});
