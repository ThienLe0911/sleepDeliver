import { expect, test, type Page } from '@playwright/test';

const SAVE_KEY = 'sleepdeliver.save.0';
const SEED = {
  version: 1,
  lastBenchId: 'bench_test_1',
  zones: {},
  lettersCollected: ['rs_001'],
  abilities: [],
  player: { health: 3, lampOil: 40 },
};

async function boot(page: Page, query: string): Promise<void> {
  await page.goto(`/?room=plain${query}`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { save?: unknown } }).__game?.save !== undefined,
  );
}

const lastBench = (page: Page): Promise<string | null> =>
  page.evaluate(
    () =>
      (window as unknown as { __game: { save: { state: { lastBenchId: string | null } } } }).__game
        .save.state.lastBenchId,
  );

test('F5A-TC-08 có save thì nạp khi vào game', async ({ page }) => {
  await page.addInitScript(
    ([k, v]) => {
      if (!window.sessionStorage.getItem('seeded')) {
        window.localStorage.setItem(k as string, v as string);
        window.sessionStorage.setItem('seeded', '1');
      }
    },
    [SAVE_KEY, JSON.stringify(SEED)],
  );
  await boot(page, '');
  expect(await lastBench(page)).toBe('bench_test_1');
  await page.reload();
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { save?: unknown } }).__game?.save !== undefined,
  );
  expect(await lastBench(page)).toBe('bench_test_1');
});

test('F5A-TC-07 ?newgame=1 xóa save', async ({ page }) => {
  await page.addInitScript(
    ([k, v]) => window.localStorage.setItem(k as string, v as string),
    [SAVE_KEY, JSON.stringify(SEED)],
  );
  await boot(page, '&newgame=1');
  expect(await lastBench(page)).toBeNull();
  expect(await page.evaluate((k) => window.localStorage.getItem(k), SAVE_KEY)).toBeNull();
});
