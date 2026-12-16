import { expect, test, type Page } from '@playwright/test';

// F2B-TC-17/18: hậu kỳ chỉ nằm trên camera thế giới; không đổi mô phỏng (F2b AC7, BR2).
const TEST_TIMEOUT_MS = 180000;
const CINEMA_X = 5000;
const CLEARING_X = 1400;
const CLEARING_ZOOM = 1.0;
const ZOOM_TOLERANCE = 0.01;
const SETTLE_POLL_MS = 400;
const POSITION_TOLERANCE = 0.5;
const BAR_SAMPLE = { x: 100, y: 10, w: 64, h: 64 };
const CHANNELS = 4;
const ALL_FX_OFF = '-lut,-grain,-vignette,-chromaticAberration,-bloom';

interface Probe {
  rig: { x: number; y: number; zoom: number };
  player: { x: number; y: number };
}

const boot = async (page: Page, fx = ''): Promise<void> => {
  test.setTimeout(TEST_TIMEOUT_MS);
  await page.goto(`/?room=plain&postfx=1${fx === '' ? '' : `&fx=${fx}`}`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { postfx?: unknown } }).__game?.postfx !== undefined,
  );
};

const teleport = async (page: Page, x: number): Promise<void> => {
  await page.evaluate((px) => {
    const p = (window as unknown as { __player: { body: { x: number }; vx: number } }).__player;
    p.body.x = px;
    p.vx = 0;
  }, x);
};

const probe = (page: Page): Promise<Probe> =>
  page.evaluate(() => {
    const w = window as unknown as {
      __game: { rig: { x: number; y: number; zoom: number } };
      __player: { body: { x: number; y: number } };
    };
    const r = w.__game.rig;
    return {
      rig: { x: r.x, y: r.y, zoom: r.zoom },
      player: { x: w.__player.body.x, y: w.__player.body.y },
    };
  });

/**
 * Chờ Lam đứng trên sàn và zoom hội tụ. Vị trí camera (rig.x, rig.y) không so được giữa hai lần
 * chạy: trên WebGL phần mềm mô phỏng chạy chậm và lò xo camera còn dao động, nên chỉ so đại
 * lượng đã hội tụ (vị trí Lam, zoom); phần còn lại chứng minh bằng kiểm tra phụ thuộc (unit).
 */
const settled = async (page: Page, zoom: number): Promise<Probe> => {
  await page.waitForFunction(
    (z) =>
      Math.abs((window as unknown as { __game: { rig: { zoom: number } } }).__game.rig.zoom - z) <
      0.01,
    zoom,
    { timeout: 60000 },
  );
  await page.waitForFunction(
    () => (window as unknown as { __player: { onFloor: boolean } }).__player.onFloor,
    undefined,
    { timeout: 60000 },
  );
  return probe(page);
};

test('F2B-TC-17 thanh letterbox là #000 thuần và không có grain khi bật hết hậu kỳ', async ({
  page,
}) => {
  await boot(page);
  expect(await page.evaluate(() => window.__game?.postfx?.active())).toEqual([
    'bloom',
    'lut',
    'chromaticAberration',
    'vignette',
    'grain',
  ]);
  await teleport(page, CINEMA_X);
  await page.waitForFunction(
    () =>
      (window as unknown as { __game: { letterbox: { ratio: number } } }).__game.letterbox.ratio >=
      0.999,
    undefined,
    { timeout: 60000 },
  );
  await page.waitForTimeout(SETTLE_POLL_MS);
  const px = await page.evaluate(
    async ([x, y, w, h]) =>
      window.__game!.postfx!.pixels(x as number, y as number, w as number, h as number),
    [BAR_SAMPLE.x, BAR_SAMPLE.y, BAR_SAMPLE.w, BAR_SAMPLE.h],
  );
  const nonBlack = px.filter((v, i) => i % CHANNELS !== CHANNELS - 1 && v !== 0).length;
  expect(nonBlack).toBe(0);
  await page.screenshot({ path: 'test-results/f2b-cinema.png' });
});

test('F2B-TC-18 bật hay tắt hết hậu kỳ không đổi vị trí Lam và zoom camera', async ({ page }) => {
  await boot(page);
  await teleport(page, CLEARING_X);
  const withFx = await settled(page, CLEARING_ZOOM);
  await page.screenshot({ path: 'test-results/f2b-clearing-on.png' });

  await boot(page, ALL_FX_OFF);
  expect(await page.evaluate(() => window.__game?.postfx?.active())).toEqual([]);
  await teleport(page, CLEARING_X);
  const withoutFx = await settled(page, CLEARING_ZOOM);
  await page.screenshot({ path: 'test-results/f2b-clearing-off.png' });

  for (const k of ['x', 'y'] as const) {
    expect(Math.abs(withFx.rig[k] - withoutFx.rig[k])).toBeLessThanOrEqual(POSITION_TOLERANCE);
    expect(Math.abs(withFx.player[k] - withoutFx.player[k])).toBeLessThanOrEqual(
      POSITION_TOLERANCE,
    );
  }
  expect(Math.abs(withFx.rig.zoom - withoutFx.rig.zoom)).toBeLessThanOrEqual(ZOOM_TOLERANCE);
});
