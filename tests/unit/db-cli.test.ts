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
* @name: Database CLI Entrypoint Tests
* @file: tests/unit/db-cli.test.ts
* @type: TypeScript (Vitest)
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*
* Example usage:
*   1+|> pnpm test tests/unit/db-cli
*    -|>
*
*/


/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🧪 `pnpm db:migrate` and `pnpm db:seed` must load under Node's native ESM
//    resolver (`--experimental-strip-types`). Extensionless `./client` fails
//    with ERR_MODULE_NOT_FOUND; a missing DATABASE_URL must be the clean error.


// import spawnSync from node 🖥️
import { spawnSync } from 'node:child_process';
// import Vitest 🧪
import { describe, expect, it } from 'vitest';
// import the missing-URL message the CLI should print 💬
import { DATABASE_URL_MISSING_ERROR } from '../../database/client.ts';


/**
 * `runCli` - execute a database CLI file the same way package.json does 🖥️
 *
 * @param { string } file
 * @returns {{ status: number | null; stderr: string; stdout: string }}
 */
function runCli(file: string): { status: number | null; stderr: string; stdout: string } {
  // 🚫 empty DATABASE_URL so the script reaches getDb() instead of opening TiDB
  const result = spawnSync(
    process.execPath,
    ['--experimental-strip-types', file],
    {
      cwd: process.cwd(),
      encoding: 'utf8',
      env: { ...process.env, DATABASE_URL: '' },
    },
  );
  return {
    status: result.status,
    stderr: result.stderr ?? '',
    stdout: result.stdout ?? '',
  };
}


describe('🖥️ database CLI entrypoints', () => {
  it.each(['database/migrate.ts', 'database/seed.ts'] as const)(
    '%s loads under node --experimental-strip-types',
    (file) => {
      const result = runCli(file);
      const output = `${result.stdout}\n${result.stderr}`;
      // 🚫 the live bug: extensionless relative imports
      expect(output).not.toContain('ERR_MODULE_NOT_FOUND');
      expect(output).not.toContain('Cannot find module');
      // ✅ modules resolved; getDb() then refuses the empty URL
      expect(output).toContain(DATABASE_URL_MISSING_ERROR);
      expect(result.status).toBe(1);
    },
  );
});
