import { expect, test, type Page } from '@playwright/test';

const GROUND_Y = 1270;
const PICKUP_X = 700;
const BENCH_X = 400;

interface Probe {
  __player: { body: { x: number; y: number }; stateName: string };
  __game: {
    letters: { reading: { letterId: string } | null };
    save: { state: { lettersCollected: Set<string> } };
  };
}

async function boot(page: Page): Promise<void> {
  await page.goto('/?room=plain&newgame=1');
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { letters?: unknown } }).__game?.letters !== undefined,
  );
}

const teleport = (page: Page, x: number): Promise<void> =>
  page.evaluate(
    ([px, py]) => {
      const p = (window as unknown as Probe).__player;
      p.body.x = px as number;
      p.body.y = py as number;
    },
    [x, GROUND_Y],
  );

test('F8-TC-08 đi tới thư: nhặt, bảng hiện; E đóng; ngồi ghế lưu; nạp lại không còn thư', async ({
  page,
}) => {
  test.setTimeout(120000);
  await boot(page);
  await teleport(page, PICKUP_X);
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.letters.reading !== null,
    undefined,
    { timeout: 30000 },
  );
  expect(
    await page.evaluate(() => (window as unknown as Probe).__game.save.state.lettersCollected.size),
  ).toBe(1);
  await page.keyboard.press('KeyE');
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.letters.reading === null,
    undefined,
    { timeout: 30000 },
  );
  await teleport(page, BENCH_X + 60);
  await page.waitForTimeout(500);
  await page.keyboard.press('KeyE');
  await page.waitForFunction(
    () => (window as unknown as Probe).__player.stateName === 'sit_bench',
    undefined,
    { timeout: 30000 },
  );
  const saved = await page.evaluate(() => window.localStorage.getItem('sleepdeliver.save.0'));
  expect(JSON.parse(saved!).lettersCollected).toEqual(['letter_grandma']);
  await page.goto('/?room=plain');
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { letters?: unknown } }).__game?.letters !== undefined,
  );
  expect(
    await page.evaluate(() => (window as unknown as Probe).__game.save.state.lettersCollected.size),
  ).toBe(1);
  await teleport(page, PICKUP_X);
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => (window as unknown as Probe).__game.letters.reading)).toBeNull();
});
