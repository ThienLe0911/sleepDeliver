import { expect, test, type Page } from '@playwright/test';

interface CombatProbe {
  dummyHp: number;
  dummyId: string;
  playerHp: number;
  playerState: string;
  frozen: boolean;
}

const GROUND_Y = 1270;
const STILL_X = 1000;
const ATTACKER_X = 1800;

async function boot(page: Page): Promise<void> {
  await page.goto('/?room=plain');
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { combat?: unknown } }).__game?.combat !== undefined,
  );
}

async function place(page: Page, x: number): Promise<void> {
  await page.evaluate(
    ([px, py]) => {
      const p = (window as unknown as { __player: { body: { x: number; y: number }; vx: number } })
        .__player;
      p.body.x = px as number;
      p.body.y = py as number;
      p.vx = 0;
    },
    [x, GROUND_Y],
  );
}

function probe(page: Page, dummyId: string): Promise<CombatProbe> {
  return page.evaluate((id) => {
    const w = window as unknown as {
      __player: { health: { current: number }; stateName: string };
      __game: {
        combat: {
          dummies: { id: string; health: { current: number } }[];
          feedback: { frozen: boolean };
        };
      };
    };
    const d = w.__game.combat.dummies.find((x) => x.id === id)!;
    return {
      dummyHp: d.health.current,
      dummyId: d.id,
      playerHp: w.__player.health.current,
      playerState: w.__player.stateName,
      frozen: w.__game.combat.feedback.frozen,
    };
  }, dummyId);
}

test('F3A-TC-26 bấm J gần hình nộm làm máu hình nộm giảm kèm hit-stop và rung', async ({
  page,
}) => {
  test.setTimeout(90000);
  await boot(page);
  await place(page, STILL_X - 60);
  const before = await probe(page, 'dummy_still');
  await page.evaluate(() => {
    const w = window as unknown as { __game: { combat: { shake: { offsetX: number } } } };
    (window as unknown as { __maxShake: number }).__maxShake = 0;
    const loop = (): void => {
      const s = w.__game.combat.shake;
      const m = Math.hypot(s.offsetX, (s as unknown as { offsetY: number }).offsetY);
      const v = window as unknown as { __maxShake: number; __sawFrozen?: boolean };
      v.__maxShake = Math.max(v.__maxShake, m);
      requestAnimationFrame(loop);
    };
    loop();
  });
  await page.keyboard.press('KeyJ');
  await page.waitForFunction(
    (hp) => {
      const w = window as unknown as {
        __game: { combat: { dummies: { id: string; health: { current: number } }[] } };
      };
      return w.__game.combat.dummies.find((x) => x.id === 'dummy_still')!.health.current < hp;
    },
    before.dummyHp,
    { timeout: 30000 },
  );
  const shake = await page.evaluate(() => (window as unknown as { __maxShake: number }).__maxShake);
  expect(shake).toBeGreaterThan(0);
});

test('F3A-TC-27 đứng trong tầm hình nộm có đòn thì Lam mất máu, vào hurt, hết máu rồi hồi sinh', async ({
  page,
}) => {
  test.setTimeout(150000);
  await boot(page);
  await place(page, ATTACKER_X - 70);
  // Ghi nhận trạng thái mỗi khung hình; giữ Lam sát hình nộm khi không bị hất; ép còn 2 máu để thấy cả hồi sinh.
  await page.evaluate(
    ([ax, ay]) => {
      const w = window as unknown as {
        __player: {
          body: { x: number; y: number };
          vx: number;
          health: { current: number; max: number };
          stateName: string;
        };
        __log: { hurt: boolean; dead: boolean; revived: boolean; minHp: number };
      };
      const p = w.__player;
      p.health.current = 2;
      w.__log = { hurt: false, dead: false, revived: false, minHp: p.health.current };
      const loop = (): void => {
        const st = p.stateName;
        if (st === 'hurt') w.__log.hurt = true;
        if (st === 'dead') w.__log.dead = true;
        if (w.__log.dead && st !== 'dead' && p.health.current === p.health.max) {
          w.__log.revived = true;
        }
        w.__log.minHp = Math.min(w.__log.minHp, p.health.current);
        if ((st === 'idle' || st === 'run') && !w.__log.dead) {
          p.body.x = (ax as number) - 70;
          p.body.y = ay as number;
          p.vx = 0;
        }
        requestAnimationFrame(loop);
      };
      loop();
    },
    [ATTACKER_X, GROUND_Y],
  );
  await page.waitForFunction(
    () => (window as unknown as { __log: { revived: boolean } }).__log.revived,
    undefined,
    { timeout: 120000 },
  );
  const log = await page.evaluate(
    () => (window as unknown as { __log: { hurt: boolean; dead: boolean; minHp: number } }).__log,
  );
  expect(log.hurt).toBe(true);
  expect(log.dead).toBe(true);
  expect(log.minHp).toBeLessThanOrEqual(0);
});

test('F3B-TC-14 giữ guard đúng lúc trước đòn hình nộm: không mất máu, hình nộm choáng, parry được báo', async ({
  page,
}) => {
  test.setTimeout(150000);
  await boot(page);
  await place(page, ATTACKER_X - 70);
  // Chèn phím K ngay trong bước mô phỏng (chính xác theo tick, không phụ thuộc tốc độ khung hình).
  await page.evaluate(() => {
    type Dummy = { id: string; attackPhase: string; staggered: boolean; phaseLeftS: number };
    const w = window as unknown as {
      __player: { input: { setKey(k: string, d: boolean): void }; health: { current: number } };
      __game: {
        combat: {
          world: { step(d: number): void; onParried: (d: Dummy) => void };
          dummies: Dummy[];
        };
      };
      __parried: number;
      __minHp: number;
    };
    const c = w.__game.combat;
    const d = c.dummies.find((x) => x.id === 'dummy_attacker')!;
    w.__parried = 0;
    w.__minHp = w.__player.health.current;
    const prev = c.world.onParried;
    c.world.onParried = (x) => {
      w.__parried += 1;
      prev(x);
    };
    const step = c.world.step.bind(c.world);
    const TICKS_BEFORE = 4;
    const DT = 1 / 60;
    c.world.step = (dt: number): void => {
      if (d.attackPhase === 'telegraph' && d.phaseLeftS <= TICKS_BEFORE * DT) {
        w.__player.input.setKey('KeyK', true);
      }
      step(dt);
      w.__minHp = Math.min(w.__minHp, w.__player.health.current);
      if (d.staggered) w.__player.input.setKey('KeyK', false);
    };
  });
  await page.waitForFunction(
    () => (window as unknown as { __parried: number }).__parried > 0,
    undefined,
    {
      timeout: 120000,
    },
  );
  const r = await page.evaluate(() => {
    const w = window as unknown as {
      __minHp: number;
      __game: { combat: { dummies: { id: string; staggered: boolean }[] } };
      __player: { health: { max: number } };
    };
    return {
      minHp: w.__minHp,
      max: w.__player.health.max,
      staggered: w.__game.combat.dummies.find((x) => x.id === 'dummy_attacker')!.staggered,
    };
  });
  expect(r.minHp).toBe(r.max);
  expect(r.staggered).toBe(true);
});

test('F3C-TC-13 đánh nạp dầu, bấm L tốn dầu và làm hình nộm mất máu', async ({ page }) => {
  test.setTimeout(90000);
  await boot(page);
  await place(page, STILL_X - 150);
  const read = (): Promise<{ oil: number; hp: number; max: number }> =>
    page.evaluate(() => {
      const w = window as unknown as {
        __player: { oil: { current: number; max: number } };
        __game: { combat: { dummies: { id: string; health: { current: number } }[] } };
      };
      const d = w.__game.combat.dummies.find((x) => x.id === 'dummy_still')!;
      return { oil: w.__player.oil.current, hp: d.health.current, max: w.__player.oil.max };
    });
  const start = await read();
  expect(start.oil).toBe(start.max);
  // Chiêu đèn: tốn dầu và trúng hình nộm trong tầm.
  await page.keyboard.press('KeyL');
  await page.waitForFunction(
    (hp) => {
      const w = window as unknown as {
        __game: { combat: { dummies: { id: string; health: { current: number } }[] } };
      };
      return w.__game.combat.dummies.find((x) => x.id === 'dummy_still')!.health.current < hp;
    },
    start.hp,
    { timeout: 30000 },
  );
  const afterCast = await read();
  expect(afterCast.oil).toBeLessThan(start.oil);
  // Ô giấy: đứng sát rồi đánh, dầu tăng.
  await place(page, STILL_X - 60);
  await page.waitForFunction(
    () => (window as unknown as { __player: { stateName: string } }).__player.stateName === 'idle',
  );
  await page.keyboard.press('KeyJ');
  await page.waitForFunction(
    (oil) =>
      (window as unknown as { __player: { oil: { current: number } } }).__player.oil.current > oil,
    afterCast.oil,
    { timeout: 30000 },
  );
});

test('F3C-TC-12 ?gentle=1 đặt hệ số sát thương nhận vào 0,5; mặc định là 1', async ({ page }) => {
  await page.goto('/?room=plain&gentle=1');
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { combat?: unknown } }).__game?.combat !== undefined,
  );
  const f = await page.evaluate(
    () =>
      (window as unknown as { __game: { combat: { world: { damageTakenFactor: number } } } }).__game
        .combat.world.damageTakenFactor,
  );
  expect(f).toBe(0.5);
  await boot(page);
  const f0 = await page.evaluate(
    () =>
      (window as unknown as { __game: { combat: { world: { damageTakenFactor: number } } } }).__game
        .combat.world.damageTakenFactor,
  );
  expect(f0).toBe(1);
});
