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

test('F4B-TC-11 đứng dưới đàn quạ: có quạ lao xuống và Lam bị đánh', async ({ page }) => {
  test.setTimeout(150000);
  await boot(page, '');
  await page.evaluate(() => {
    const p = (window as unknown as { __player: { body: { x: number; y: number } } }).__player;
    p.body.x = 3350;
    p.body.y = 1000; // trên bệ giữa phòng
  });
  await page.waitForFunction(
    () => {
      const w = window as unknown as {
        __player: { health: { current: number; max: number } };
        __game: { combat: { enemies: { id: string; behavior: { phaseName?: string } }[] } };
      };
      const dived = w.__game.combat.enemies.some((e) => e.behavior.phaseName === 'dive');
      (window as unknown as { __sawDive?: boolean }).__sawDive ||= dived;
      return (
        (window as unknown as { __sawDive?: boolean }).__sawDive === true &&
        w.__player.health.current < w.__player.health.max
      );
    },
    undefined,
    { timeout: 120000, polling: 50 },
  );
});

test('F4C-TC-09 đứng gần bầy vé: bầy vào pulse và Lam mất máu', async ({ page }) => {
  test.setTimeout(150000);
  await boot(page, '');
  await page.evaluate(() => {
    const p = (window as unknown as { __player: { body: { x: number; y: number } } }).__player;
    p.body.x = 4500;
    p.body.y = 1270;
  });
  await page.waitForFunction(
    () => {
      const w = window as unknown as {
        __player: { health: { current: number; max: number } };
        __game: { combat: { enemies: { id: string; behavior: { phaseName?: string } }[] } };
        __sawPulse?: boolean;
      };
      const sw = w.__game.combat.enemies.find((e) => e.id === 'swarm_1')!;
      if (sw.behavior.phaseName === 'pulse') w.__sawPulse = true;
      return w.__sawPulse === true && w.__player.health.current < w.__player.health.max;
    },
    undefined,
    { timeout: 120000, polling: 50 },
  );
});

const PASSENGER_X = 5300;

test('F4D-TC-10 quay lưng thì hành khách tiến và đánh trúng', async ({ page }) => {
  test.setTimeout(150000);
  await boot(page, '');
  await page.evaluate(
    ([x, y]) => {
      const w = window as unknown as {
        __player: { body: { x: number; y: number }; facing: number };
      };
      w.__player.body.x = (x as number) + 300;
      w.__player.body.y = y as number;
      const loop = (): void => {
        w.__player.facing = 1; // quay lưng lại hành khách (hành khách ở bên trái Lam)
        requestAnimationFrame(loop);
      };
      loop();
    },
    [PASSENGER_X, GROUND_Y],
  );
  await page.waitForFunction(
    () => {
      const w = window as unknown as {
        __player: { health: { current: number; max: number } };
      };
      return w.__player.health.current < w.__player.health.max;
    },
    undefined,
    { timeout: 120000, polling: 50 },
  );
});

test('F4D-TC-10 nhìn hành khách thì nó đứng yên và không đánh', async ({ page }) => {
  test.setTimeout(60000);
  await boot(page, '');
  await page.evaluate(
    ([x, y]) => {
      const w = window as unknown as {
        __player: { body: { x: number; y: number }; facing: number };
      };
      w.__player.body.x = (x as number) + 300;
      w.__player.body.y = y as number;
      const loop = (): void => {
        w.__player.facing = -1;
        requestAnimationFrame(loop);
      };
      loop();
    },
    [PASSENGER_X, GROUND_Y],
  );
  await page.waitForTimeout(5000);
  const r = await page.evaluate(() => {
    const w = window as unknown as {
      __player: { health: { current: number; max: number } };
      __game: { combat: { enemies: { id: string; body: { x: number } }[] } };
    };
    return {
      hp: w.__player.health.current === w.__player.health.max,
      x: w.__game.combat.enemies.find((e) => e.id === 'passenger_1')!.body.x,
    };
  });
  expect(r.hp).toBe(true);
  expect(r).toEqual({ hp: true, x: PASSENGER_X });
});

test('F3E-TC-10 Lam chạy vào quái hung thì bị chặn, không xuyên qua', async ({ page }) => {
  test.setTimeout(60000);
  await boot(page, '');
  await page.evaluate(
    ([x, y]) => {
      const p = (window as unknown as { __player: { body: { x: number; y: number } } }).__player;
      p.body.x = (x as number) - 400;
      p.body.y = y as number;
    },
    [ENEMY_X, GROUND_Y],
  );
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(6000);
  await page.keyboard.up('KeyD');
  const r = await page.evaluate(() => {
    const w = window as unknown as {
      __player: { body: { x: number } };
      __game: { combat: { enemies: { id: string; body: { x: number; w: number } }[] } };
    };
    const e = w.__game.combat.enemies.find((q) => q.id === 'idle_1')!;
    return { px: w.__player.body.x, ex: e.body.x };
  });
  expect(r.px).toBeLessThan(r.ex);
});
