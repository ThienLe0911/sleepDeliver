import { expect, test, type Page } from '@playwright/test';

const GROUND_Y = 1270;
const ENEMY_X = 2600;

async function boot(page: Page, query: string): Promise<void> {
  await page.goto(`/?room=plain${query}`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { combat?: unknown } }).__game?.combat !== undefined,
  );
}

const stateOf = (page: Page): Promise<string> =>
  page.evaluate(
    () =>
      (
        window as unknown as {
          __game: { combat: { enemies: { stateName: string }[] } };
        }
      ).__game.combat.enemies[0]!.stateName,
  );

test('F4A-TC-13 ?zone=asleep: quái ở trạng thái asleep và Lam đứng cạnh không mất máu', async ({
  page,
}) => {
  await boot(page, '&zone=asleep');
  expect(await stateOf(page)).toBe('asleep');
  await page.evaluate(
    ([x, y]) => {
      const p = (window as unknown as { __player: { body: { x: number; y: number } } }).__player;
      p.body.x = (x as number) - 60;
      p.body.y = y as number;
    },
    [ENEMY_X, GROUND_Y],
  );
  await page.waitForTimeout(1500);
  const hp = await page.evaluate(
    () =>
      (window as unknown as { __player: { health: { current: number; max: number } } }).__player
        .health,
  );
  expect(hp.current).toBe(hp.max);
});

test('F4A-TC-14 đánh bại quái: ngủ thiếp rồi tan', async ({ page }) => {
  test.setTimeout(120000);
  await boot(page, '');
  await page.evaluate(
    ([x, y]) => {
      const p = (window as unknown as { __player: { body: { x: number; y: number } } }).__player;
      p.body.x = (x as number) - 90;
      p.body.y = y as number;
    },
    [ENEMY_X, GROUND_Y],
  );
  expect(await stateOf(page)).toBe('restless');
  // Đánh liên tục cho tới khi quái ngủ thiếp.
  await page.evaluate(() => {
    const w = window as unknown as {
      __player: { input: { setKey(k: string, d: boolean): void }; body: { x: number } };
      __game: { combat: { enemies: { stateName: string }[] } };
    };
    let on = false;
    const loop = (): void => {
      on = !on;
      // Giữ Lam ở phía trước quái: đòn lao tới không được đưa Lam đi xuyên qua.
      w.__player.body.x = Math.min(w.__player.body.x, 2600 - 70);
      w.__player.input.setKey('KeyJ', on);
      if (w.__game.combat.enemies[0]!.stateName === 'restless') requestAnimationFrame(loop);
      else w.__player.input.setKey('KeyJ', false);
    };
    loop();
  });
  await page.waitForFunction(
    () =>
      (window as unknown as { __game: { combat: { enemies: { stateName: string }[] } } }).__game
        .combat.enemies[0]!.stateName === 'dozing',
    undefined,
    { timeout: 60000 },
  );
  await page.waitForFunction(
    () =>
      (window as unknown as { __game: { combat: { enemies: { stateName: string }[] } } }).__game
        .combat.enemies[0]!.stateName === 'gone',
    undefined,
    { timeout: 60000 },
  );
});
