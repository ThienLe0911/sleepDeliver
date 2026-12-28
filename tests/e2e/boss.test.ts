import { expect, test, type Page } from '@playwright/test';

interface FightApi {
  state: string;
  hazards: unknown[];
  boss: { health: { current: number; max: number }; hurtbox: unknown };
  step(dt: number, p: unknown): void;
}
type G = { __game: { boss?: { fight: FightApi }; letterbox?: { barHeightPx(): number } } };

async function boot(page: Page): Promise<void> {
  await page.goto('/?room=boss&newgame=1&audio=0&autofx=0');
  await page.locator('#start-overlay').click();
  await page.waitForFunction(() => (window as unknown as G).__game?.boss !== undefined);
}

const fightState = (page: Page): Promise<string> =>
  page.evaluate(() => (window as unknown as G).__game.boss!.fight.state);

test('F7A-TC-11 vào cửa đấu trường: intro rồi đánh, thanh máu, vòng hiện', async ({ page }) => {
  test.setTimeout(240000);
  await boot(page);
  expect(await fightState(page)).toBe('waiting');
  await page.evaluate(() => {
    const p = (window as unknown as { __player: { body: { x: number; y: number } } }).__player;
    p.body.x = 1700;
    p.body.y = 1270;
  });
  await page.waitForFunction(
    () => (window as unknown as G).__game.boss!.fight.state === 'intro',
    undefined,
    { timeout: 30000 },
  );
  await page.waitForFunction(
    () => (window as unknown as G).__game.boss!.fight.state === 'fighting',
    undefined,
    { timeout: 180000 },
  );
  expect(
    await page.evaluate(() => (window as unknown as G).__game.boss!.fight.boss.hurtbox !== null),
  ).toBe(true);
  await page.waitForFunction(
    () => (window as unknown as G).__game.boss!.fight.hazards.length > 0,
    undefined,
    { timeout: 120000 },
  );
  // Đánh boss: đặt Lam sát boss rồi bấm J.
  await page.evaluate(() => {
    const w = window as unknown as {
      __player: { body: { x: number; y: number; w: number }; facing: number };
      __game: { boss: { fight: FightApi & { boss: { body: { x: number; w: number } } } } };
    };
    const b = w.__game.boss.fight.boss.body;
    w.__player.body.x = b.x - b.w / 2 - w.__player.body.w / 2 - 20;
    w.__player.body.y = 1270;
    w.__player.facing = 1;
  });
  await page.keyboard.down('KeyJ');
  await page.waitForFunction(
    () => {
      const h = (window as unknown as G).__game.boss!.fight.boss.health;
      return h.current < h.max;
    },
    undefined,
    { timeout: 60000 },
  );
  await page.keyboard.up('KeyJ');
});

test('F7B-TC-08 ép máu boss ≤ 50%: chuyển pha 2, Lam lên tàu, rồi đánh tiếp', async ({ page }) => {
  test.setTimeout(240000);
  await boot(page);
  await page.evaluate(() => {
    const p = (window as unknown as { __player: { body: { x: number; y: number } } }).__player;
    p.body.x = 1700;
    p.body.y = 1270;
  });
  await page.waitForFunction(
    () => (window as unknown as G).__game.boss!.fight.state === 'fighting',
    undefined,
    { timeout: 180000 },
  );
  await page.evaluate(() => {
    const b = (window as unknown as G).__game.boss!.fight.boss.health as unknown as {
      damage(a: number, f: number, i: number): number;
      max: number;
    };
    b.damage(b.max / 2, 1, 0);
  });
  await page.waitForFunction(
    () => (window as unknown as G).__game.boss!.fight.state === 'transition',
    undefined,
    { timeout: 30000 },
  );
  const x = await page.evaluate(
    () => (window as unknown as { __player: { body: { x: number } } }).__player.body.x,
  );
  expect(x).toBeGreaterThan(4000);
  await page.waitForFunction(
    () => (window as unknown as G).__game.boss!.fight.state === 'fighting',
    undefined,
    { timeout: 120000 },
  );
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { __game: { boss: { fight: { runner: { phaseId: string } } } } })
          .__game.boss.fight.runner.phaseId,
    ),
  ).toBe('phase2');
});

test('F7C-TC-09 thắng boss: khu chuyển ngủ, mở Bước Sương và lướt được', async ({ page }) => {
  test.setTimeout(240000);
  await boot(page);
  await page.evaluate(() => {
    const p = (window as unknown as { __player: { body: { x: number; y: number } } }).__player;
    p.body.x = 1700;
    p.body.y = 1270;
  });
  await page.waitForFunction(
    () => (window as unknown as G).__game.boss!.fight.state === 'fighting',
    undefined,
    { timeout: 180000 },
  );
  await page.evaluate(() => {
    const h = (window as unknown as G).__game.boss!.fight.boss.health as unknown as {
      damage(a: number, f: number, i: number): number;
    };
    h.damage(999, 1, 0);
  });
  await page.waitForFunction(
    () => (window as unknown as G).__game.boss!.fight.state === 'defeated',
    undefined,
    { timeout: 30000 },
  );
  await page.waitForFunction(
    () => {
      const g = (
        window as unknown as {
          __game: {
            zone: { machine: { getState(z: string): number }; zoneId: string };
            save: { state: { abilities: Set<string> } };
          };
        }
      ).__game;
      return (
        g.zone.machine.getState(g.zone.zoneId) >= 1 &&
        g.save.state.abilities.has('ability_mist_step')
      );
    },
    undefined,
    { timeout: 30000 },
  );
  // Bước Sương dùng được.
  await page.evaluate(() => {
    const p = (window as unknown as { __player: { body: { x: number; y: number } } }).__player;
    p.body.x = 600;
    p.body.y = 1270;
  });
  await page.waitForTimeout(400);
  const x0 = await page.evaluate(
    () => (window as unknown as { __player: { body: { x: number } } }).__player.body.x,
  );
  await page.keyboard.down('KeyU');
  await page.waitForFunction(
    (x) =>
      (window as unknown as { __player: { body: { x: number } } }).__player.body.x >
      (x as number) + 200,
    x0,
    { timeout: 20000 },
  );
  await page.keyboard.up('KeyU');
});
