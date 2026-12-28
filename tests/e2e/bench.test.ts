import { expect, test, type Page } from '@playwright/test';

const GROUND_Y = 1270;
const BENCH_X = 400;
const SIT_ZOOM = 0.58;

async function boot(page: Page, query = ''): Promise<void> {
  await page.goto(`/?room=plain${query}`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { save?: unknown } }).__game?.save !== undefined,
  );
}

const stateOf = (page: Page): Promise<string> =>
  page.evaluate(
    () => (window as unknown as { __player: { stateName: string } }).__player.stateName,
  );

test('F5B-TC-12 chạy tới ghế, bấm E: ngồi, lưu, zoom xa; bấm D đứng dậy', async ({ page }) => {
  test.setTimeout(90000);
  await boot(page, '&newgame=1');
  await page.evaluate(
    ([x, y]) => {
      const p = (window as unknown as { __player: { body: { x: number; y: number } } }).__player;
      p.body.x = (x as number) + 60;
      p.body.y = y as number;
    },
    [BENCH_X, GROUND_Y],
  );
  await page.waitForTimeout(500);
  await page.keyboard.press('KeyE');
  await page.waitForFunction(
    () =>
      (window as unknown as { __player: { stateName: string } }).__player.stateName === 'sit_bench',
    undefined,
    { timeout: 15000 },
  );
  const saved = await page.evaluate(() => window.localStorage.getItem('sleepdeliver.save.0'));
  expect(JSON.parse(saved!).lastBenchId).toBe('bench_test_1');
  await page.waitForFunction(
    (z) =>
      Math.abs(
        (window as unknown as { __game: { rig: { zoom: number } } }).__game.rig.zoom -
          (z as number),
      ) < 0.02,
    SIT_ZOOM,
    { timeout: 30000 },
  );
  await page.keyboard.down('KeyD');
  await page.waitForFunction(
    () => !(window as unknown as { __player: { isSitting: boolean } }).__player.isSitting,
    undefined,
    { timeout: 30000 },
  );
  await page.keyboard.up('KeyD');
  expect(await stateOf(page)).not.toMatch(/bench/);
});

test('F5B-TC-11 ngồi rồi tải lại trang: Lam bắt đầu ở ghế cuối', async ({ page }) => {
  test.setTimeout(90000);
  await boot(page, '&newgame=1');
  await page.evaluate(
    ([x, y]) => {
      const p = (window as unknown as { __player: { body: { x: number; y: number } } }).__player;
      p.body.x = x as number;
      p.body.y = y as number;
    },
    [BENCH_X + 30, GROUND_Y],
  );
  await page.waitForTimeout(500);
  await page.keyboard.press('KeyE');
  await page.waitForFunction(
    () =>
      (window as unknown as { __player: { stateName: string } }).__player.stateName === 'sit_bench',
    undefined,
    { timeout: 15000 },
  );
  await page.goto('/?room=plain');
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { save?: unknown } }).__game?.save !== undefined,
  );
  const x = await page.evaluate(
    () => (window as unknown as { __player: { body: { x: number } } }).__player.body.x,
  );
  expect(Math.abs(x - BENCH_X)).toBeLessThan(5);
});
