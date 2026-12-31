/* global process, console, document, Buffer */
// Vẽ các khung hình F36 bằng Chromium rồi ghi PNG; tools/make_moss_fox.py gọi file này.
// Cách dùng: node tools/art/render_fox.mjs <việc.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = dirname(fileURLToPath(import.meta.url));
const { width, height, originX, originY, scale, jobs } = JSON.parse(
  readFileSync(process.argv[2], 'utf8'),
);
const browser = await chromium.launch({
  executablePath: process.env.PW_CHROMIUM_PATH || undefined,
});
const page = await browser.newPage();
page.on('pageerror', (e) => {
  console.error(e.stack);
  process.exitCode = 1;
});
await page.setContent('<canvas id="c"></canvas>');
await page.addScriptTag({ path: join(here, 'moss_fox.js') });
for (const { kind, name, frames, loop, out } of jobs) {
  const data = await page.evaluate(
    ([kind, name, n, loop, w, h, ox, oy, s]) => {
      const c = document.getElementById('c');
      c.width = w;
      c.height = h * n;
      const ctx = c.getContext('2d');
      const cell = document.createElement('canvas');
      cell.width = w;
      cell.height = h;
      const cx = cell.getContext('2d');
      for (let i = 0; i < n; i++) {
        cx.setTransform(1, 0, 0, 1, 0, 0);
        cx.clearRect(0, 0, w, h);
        cx.setTransform(s, 0, 0, s, ox, oy);
        globalThis.renderFrame(cx, kind, name, loop ? i / n : i / Math.max(1, n - 1), s);
        ctx.drawImage(cell, 0, h * i);
      }
      return c.toDataURL('image/png').split(',')[1];
    },
    [kind, name, frames, loop, width, height, originX, originY, scale],
  );
  writeFileSync(out, Buffer.from(data, 'base64'));
}
await browser.close();
