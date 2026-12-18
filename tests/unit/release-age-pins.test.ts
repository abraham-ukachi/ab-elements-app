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
* @name: abElements Release-Age Pin Tests
* @file: tests/unit/release-age-pins.test.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm test tests/unit/release-age-pins
*    -|>
*
*/

/*
* 🛡️ D33 guard: every `minimumReleaseAgeExclude` pin in pnpm-workspace.yaml must
*    1. 📌 name ONE exact `name@version` (no ranges, no wildcards),
*    2. 🎯 match the version that is actually locked (no stale pins left behind),
*    3. ⏳ when marked `D33: expires YYYY-MM-DD HH:MM[:SS[.mmm]] Paris`, still be in date.
*       Seconds matter: a minute-only stamp would fail 48.855s before this pin is a day old.
*       Once a pin expires this test FAILS on purpose: the release is a day old,
*       so pnpm's normal release-age rule covers it and the pin should be deleted.
*       The 0.7.0 pin used seconds and was removed after 09:41 Paris on 2026-11-07.
*       🧹 The seven 2026-11-12 pins used seconds too and were removed after 06:32 Paris
*       on 2026-11-13: core 0.2.4, theme 0.3.10, fonts 0.2.8, components 0.7.1,
*       animations 0.2.6, icons 0.2.8 and hooks 0.1.8. i18n 0.1.0 was never pinned. 🌍
*       Each of those pins had three cases (exact version, locked version, still in date).
*       ⌨️ hooks 0.1.9 used seconds too and was removed after 01:30:22.769 Paris
*       on 2026-11-23 (24h after 2026-11-22T00:30:22.769Z).
*       🧩 components 0.8.1 used milliseconds and was removed after 04:31:43.818 Paris
*       on 2026-12-03 (24h after 2026-12-02T03:31:43.818Z).
*       🧩 components 0.8.2 used milliseconds and was removed after 06:22:25.459 Paris
*       on 2026-12-04 (24h after 2026-12-03T05:22:25.459Z).
*       🔣 icons 0.3.1 used milliseconds and was removed after 01:07:44.587 Paris
*       on 2026-12-04 (24h after 2026-12-03T00:07:44.587Z).
*       🎨 theme 0.3.11 used milliseconds and was removed for 0.2.38, which does not
*       merge before 04:57:45.825 Paris on 2026-12-06 (24h after 2026-12-05T03:57:45.825Z).
*       🧩 components 0.8.4 used seconds and was removed after 13:33:53 Paris
*       on 2026-12-15 (24h after 2026-12-14T12:33:53.209Z, tag v0.8.4).
*       🎨 theme 0.3.12 used milliseconds and was removed after 00:15:02.376 Paris
*       on 2026-12-18 (24h after 2026-12-16T23:15:02.376Z). The dependency stays ^0.3.12.
*       🧩 components 0.8.6 used milliseconds and was removed after 19:41:42.326 Paris
*       on 2026-12-18 (24h after 2026-12-17T18:41:42.326Z). The dependency stays ^0.8.6.
*       With the list gone, only the empty-list guard remains.
*/

import { readFileSync } from 'node:fs'; // 📂
import { join } from 'node:path'; // 🧭
import { describe, expect, it } from 'vitest'; // 🧪

// 📂 read a repo file as text
const read = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');

// 🕰️ one Paris civil time. A minute stamp is the start of that minute; seconds and millis are kept.
function parisExpiry(date: string, time: string): Date {
  const offset = date < '2026-10-25' ? '+02:00' : '+01:00';
  const clock = time.split(':').length === 2 ? `${time}:00` : time;
  return new Date(`${date}T${clock}${offset}`);
}

// 📌 one parsed pin: name, version and its optional expiry
type Pin = { name: string; version: string; expires?: Date; raw: string };

// 🔍 pull the pins out of the `minimumReleaseAgeExclude:` list
function readPins(): Pin[] {
  const lines = read('pnpm-workspace.yaml').split('\n');
  const start = lines.findIndex((l) => l.startsWith('minimumReleaseAgeExclude:'));
  const pins: Pin[] = [];
  for (const line of lines.slice(start + 1)) {
    const m = /^\s+-\s+'?([^'#\s]+)'?\s*(?:#\s*(.*))?$/.exec(line);
    if (!m) break; // 🛑 end of the list
    const [, spec, comment = ''] = m;
    const at = spec.lastIndexOf('@');
    const exp = /D33: expires (\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?) Paris/.exec(comment);
    pins.push({
      name: spec.slice(0, at),
      version: spec.slice(at + 1),
      // 🕰️ Paris is UTC+2 until the 25 Oct 2026 DST switch, UTC+1 after.
      //    HH:MM is read as HH:MM:00. HH:MM:SS and HH:MM:SS.mmm are kept, so a pin is not treated as expired early.
      expires: exp ? parisExpiry(exp[1], exp[2]) : undefined,
      raw: line.trim(),
    });
  }
  return pins;
}

const pins = readPins();
const lock = read('pnpm-lock.yaml');

describe('🛡️ D33 minimumReleaseAgeExclude pins', () => {
  // 🧹 0.2.23: every pin can expire (all Ab releases a day old), so "no list" is valid; an EMPTY list key is not
  it('📋 the list is either gone or holds pins (no empty `minimumReleaseAgeExclude:` left behind)', () => {
    const hasKey = /^minimumReleaseAgeExclude:/m.test(read('pnpm-workspace.yaml'));
    expect(hasKey ? pins.length > 0 : pins.length === 0).toBe(true);
  });

  it.each(pins.map((p) => [p.raw, p] as const))('📌 %s is one exact version', (_raw, pin) => {
    expect(pin.version).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it.each(pins.map((p) => [p.raw, p] as const))('🎯 %s is the locked version', (_raw, pin) => {
    expect(lock).toContain(`\n  ${pin.name}@${pin.version}:`);
  });

  it.each(pins.filter((p) => p.expires).map((p) => [p.raw, p] as const))(
    '⏳ %s has not expired yet (delete it once it has)',
    (_raw, pin) => {
      expect(Number.isNaN(pin.expires!.getTime())).toBe(false);
      expect(pin.expires!.getTime()).toBeGreaterThan(Date.now());
    },
  );
});
