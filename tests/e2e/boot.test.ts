import { expect, test } from '@playwright/test';
import { gzipSync } from 'node:zlib';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const GZIP_LIMIT_BYTES = 10 * 1024 * 1024;

function allFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? allFiles(p) : [p];
  });
}

interface Zoned {
  albedo: string;
  normal?: string;
  zone?: string;
}

/** Ảnh chỉ khu `zone` mới nạp (F30, ADR 015). */
function zoneOnly(): Map<string, string> {
  const read = (f: string): unknown => JSON.parse(readFileSync(`data/visuals/${f}.json`, 'utf8'));
  const { sprites } = read('sprite_manifest') as { sprites: Record<string, Zoned> };
  const { sheets } = read('sprite_actors') as { sheets: Record<string, Zoned> };
  const out = new Map<string, string>();
  for (const s of [...Object.values(sprites), ...Object.values(sheets)])
    if (s.zone !== undefined)
      for (const f of [s.albedo, s.normal]) if (f !== undefined) out.set(join('dist', f), s.zone);
  return out;
}

test('F0W-TC-01 F30-TC-05 F33-TC-06 mỗi khu tải dưới 10 MB gzip (ADR 012, ADR 015)', () => {
  const owner = zoneOnly();
  const sizes = allFiles('dist').map((f) => [f, gzipSync(readFileSync(f)).length] as const);
  for (const zone of ['zone_rain_station', 'zone_lantern_moss', 'zone_dusk_market']) {
    const total = sizes
      .filter(([f]) => (owner.get(f) ?? zone) === zone)
      .reduce((sum, [, n]) => sum + n, 0);
    console.log(zone, (total / 1024 / 1024).toFixed(2), 'MB');
    expect(total, zone).toBeLessThan(GZIP_LIMIT_BYTES);
  }
});

test('F0W-TC-02 màn bắt đầu rồi nhãn tiếng Việt', async ({ page }) => {
  await page.goto('/?room=f02a&autofx=0');
  const start = page.locator('#start-overlay');
  await expect(start).toBeVisible();
  await start.click();
  await expect(start).toBeHidden();
  await page.waitForFunction(() => (window as unknown as { __boot?: string }).__boot !== undefined);
  const title = await page.evaluate(() => (window as unknown as { __boot: string }).__boot);
  expect(title).toBe('Rừng Vĩnh Dạ');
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
