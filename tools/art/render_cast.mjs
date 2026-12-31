/* global process, document, Buffer, console */
// Vẽ nhân vật tranh mở đầu (F38) ra PNG. Cách dùng: node tools/art/render_cast.mjs <thư mục> <tỉ lệ>
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = dirname(fileURLToPath(import.meta.url));
const [folder, scale] = [process.argv[2], Number(process.argv[3])];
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
await page.addScriptTag({ path: join(here, 'prologue_cast.js') });
const all = await page.evaluate((s) => {
  const out = {};
  for (const name of Object.keys(globalThis.CAST)) {
    const c = document.getElementById('c');
    c.width = 760 * s;
    c.height = 700 * s;
    const ctx = c.getContext('2d');
    ctx.setTransform(s, 0, 0, s, 380 * s, 540 * s);
    globalThis.renderCast(ctx, name, s);
    out[name] = c.toDataURL('image/png').split(',')[1];
  }
  return out;
}, scale);
for (const [name, data] of Object.entries(all))
  writeFileSync(join(folder, `${name}.png`), Buffer.from(data, 'base64'));
await browser.close();
