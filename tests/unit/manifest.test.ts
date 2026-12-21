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
* @name: abElements Web App Manifest Tests
* @file: tests/unit/manifest.test.ts
* @type: TypeScript
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm test
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 📱 0.2.40: the English `/manifest.webmanifest` is the shared builder for `en`.

// import the file reader so screenshot `sizes` can be checked against the PNG itself 📁
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
// import the test helpers from `vitest` 🧪
import { describe, expect, it } from 'vitest';

// import the web app manifest & the default (en) messages
import manifest from '@/app/manifest';
import enMessages from '@/messages/en.json';
// import the shared builder so the root file cannot drift from the locale routes 📱
import { PWA_MANIFEST_ID, buildPwaManifest } from '@/lib/pwa-manifest';
// import the light theme colour the install splash uses 🎨
import { THEME_COLORS } from '@/app/viewport';


// 📐 read a PNG's width & height from the IHDR chunk
const pngSize = (src: string): string => {
  // 📁 `src` is a public URL (`/assets/...`)
  const bytes = readFileSync(join(process.cwd(), 'public', src));
  // 🧾 PNG IHDR: width @ 16, height @ 20
  return `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`;
};


describe('app/manifest', () => {
  it('takes its lang, name & description from the default (en) messages', () => {
    // get the manifest's language, names & description
    const { lang, name, short_name, description } = manifest();

    // expect the default locale & the en copy ✅
    expect(lang).toBe('en');
    expect(name).toBe('abElements');
    expect(short_name).toBe('abElements');
    expect(description).toBe(enMessages.Metadata.description);
  });

  it('is the shared English builder, with the light install colours 🎨', () => {
    // 📱 the root file must match `buildPwaManifest('en')`
    expect(manifest()).toEqual(buildPwaManifest('en'));
    // 🎨 splash / install chrome uses the light background
    expect(THEME_COLORS.light).toBe('#FFF8F5');
    expect(manifest().theme_color).toBe('#FFF8F5');
    expect(manifest().background_color).toBe('#FFF8F5');
    // 🆔 one installed app for every locale
    expect(manifest().id).toBe(PWA_MANIFEST_ID);
    expect(manifest().start_url).toBe('/?homescreen=1');
  });

  it('ships any + maskable 192/512 icons, shortcuts & labelled screenshots 📦', () => {
    // get the English manifest
    const data = manifest();

    // 🖼️ Chrome installability: 192 and 512, both purposes
    expect(data.icons).toEqual([
      { src: '/assets/images/manifest/any/icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/assets/images/manifest/any/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/assets/images/manifest/maskable/icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/assets/images/manifest/maskable/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ]);

    // ⭐ Home, Packages, Icons, Changelog — English URLs stay unprefixed
    expect(data.shortcuts?.map((shortcut) => shortcut.url)).toEqual(['/', '/docs', '/icons', '/changelog']);
    expect(data.shortcuts?.map((shortcut) => shortcut.name)).toEqual([
      enMessages.Shell.bottomBar.home,
      enMessages.Shell.nav.packages,
      enMessages.Shell.nav.icons,
      enMessages.Shell.nav.changelog,
    ]);
    for (const shortcut of data.shortcuts ?? []) {
      expect(shortcut.icons).toEqual([
        { src: '/assets/images/manifest/squircle/icon-96x96.png', sizes: '96x96', type: 'image/png' },
      ]);
    }

    // 📸 narrow + wide, with labels, and `sizes` matching the PNG pixels
    expect(data.screenshots).toHaveLength(2);
    expect(data.screenshots?.[0]).toMatchObject({
      src: '/assets/images/screenshots/mobile_screenshot_light.png',
      type: 'image/png',
      form_factor: 'narrow',
    });
    expect(data.screenshots?.[1]).toMatchObject({
      src: '/assets/images/screenshots/laptop_screenshot_light.png',
      type: 'image/png',
      form_factor: 'wide',
    });
    expect(data.screenshots?.[0]?.label).toBeTruthy();
    expect(data.screenshots?.[1]?.label).toBeTruthy();
    expect(data.screenshots?.[0]?.sizes).toBe(pngSize(data.screenshots![0].src));
    expect(data.screenshots?.[1]?.sizes).toBe(pngSize(data.screenshots![1].src));
  });
});
