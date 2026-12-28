import { expect, test } from '@playwright/test';
import { gzipSync } from 'node:zlib';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const GZIP_LIMIT_BYTES = 3 * 1024 * 1024;

function allFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? allFiles(p) : [p];
  });
}

test('F0W-TC-01 dist gzip dưới 3 MB', () => {
  const total = allFiles('dist').reduce((sum, f) => sum + gzipSync(readFileSync(f)).length, 0);
  expect(total).toBeLessThan(GZIP_LIMIT_BYTES);
});

test('F0W-TC-02 màn bắt đầu rồi nhãn tiếng Việt', async ({ page }) => {
  await page.goto('/?room=f02a&autofx=0');
  const start = page.locator('#start-overlay');
  await expect(start).toBeVisible();
  await start.click();
  await expect(start).toBeHidden();
  await page.waitForFunction(() => (window as unknown as { __boot?: string }).__boot !== undefined);
  const title = await page.evaluate(() => (window as unknown as { __boot: string }).__boot);
  expect(title).toBe('Người Đưa Thư Của Giấc Ngủ');
});

for (const [w, h] of [
  [1280, 720],
  [800, 800],
  [2560, 1080],
] as const) {
  test(`F0W-TC-03 canvas 16:9 ở ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/?room=f02a&autofx=0');
    await page.locator('#start-overlay').click();
    await page.waitForSelector('canvas');
    const box = await page.locator('canvas').boundingBox();
    expect(box).not.toBeNull();
    const b = box!;
    expect(Math.abs(b.width / b.height - 16 / 9)).toBeLessThan(0.02);
    expect(Math.abs(b.x + b.width / 2 - w / 2)).toBeLessThan(2);
    expect(Math.abs(b.y + b.height / 2 - h / 2)).toBeLessThan(2);
  });
}
