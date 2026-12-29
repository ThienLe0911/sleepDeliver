import { expect, test, type Page } from '@playwright/test';

type Lamp = { lit: boolean; kindle(): void };
type G = {
  __game: {
    moss?: { lanterns: Lamp[] };
    trail?: { world: { surfing: { id: string } | null } };
    boss?: {
      fight: { state: string };
      boss: { depth: string; takeHit(info: object, dir: number): number };
    };
    zone?: { machine: { getState(z: string): number; forceState(z: string, s: number): void } };
    world?: { roomId: string };
    audio?: { originS: number };
    save?: { state: { abilities: Set<string>; lanternsLit: Set<string>; charms: Set<string> } };
  };
  __player: {
    body: { x: number; y: number };
    health: { current: number; restoreFull(t: number): void };
  };
};
const WAIT = { timeout: 90000 };
/** Đủ 25 ngọn, trừ ngọn đầu của Cửa Sông để thắp trong ca kiểm. */
const LAMPS = { k1: 5, k2: 7, k3: 7, k4: 6 };

async function boot(page: Page, query: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`/?newgame=1&autofx=0&fx=-bloom,-lighting,-vignette${query}`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as G).__game?.moss !== undefined,
    undefined,
    WAIT,
  );
  return errors;
}

test('F33-TC-07 từ Lòng Mẹ Rễ đã ngủ đi sang Cửa Sông, nhạc đổi, Khu 2 vẫn ngủ', async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors = await boot(page, '&room=l5_root_heart');
  await page.waitForFunction(
    () => (window as unknown as G).__game.audio !== undefined,
    undefined,
    WAIT,
  );
  const before = await page.evaluate(() => {
    const w = window as unknown as G;
    w.__game.zone!.machine.forceState('zone_lantern_moss', 2);
    w.__player.body.x = 3440;
    return w.__game.audio!.originS;
  });
  await page.waitForFunction(
    () => (window as unknown as G).__game.world?.roomId === 'k1_river_mouth',
    undefined,
    WAIT,
  );
  await page.waitForFunction(
    (o) => ((window as unknown as G).__game.audio?.originS ?? o) > o,
    before,
    WAIT,
  );
  const zones = await page.evaluate(() => {
    const m = (window as unknown as G).__game.zone!.machine;
    return [m.getState('zone_lantern_moss'), m.getState('zone_dusk_market')];
  });
  expect(zones).toEqual([2, 0]);
  expect(errors).toEqual([]);
});

test('F33-TC-05 F35-TC-04 thắp nốt đèn cuối thì có Túi Bụi Mơ; có Ghe Giấy thì chạy qua sông', async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors = await boot(page, '&room=k1_river_mouth&audio=0');
  await page.evaluate((lamps) => {
    const w = window as unknown as G;
    const { state } = w.__game.save!;
    for (const [room, n] of Object.entries(lamps))
      for (let i = 1; i <= n; i++) state.lanternsLit.add(`${room}_lamp_${i}`);
    state.lanternsLit.delete('k1_lamp_1');
    w.__game.moss!.lanterns[0]!.kindle();
    state.abilities.add('ability_paper_boat');
    w.__player.body.x = 1450;
  }, LAMPS);
  await page.waitForFunction(
    () => (window as unknown as G).__game.save!.state.charms.has('charm_purse'),
    undefined,
    WAIT,
  );
  await page.keyboard.down('KeyD');
  await page.waitForFunction(
    () => (window as unknown as G).__game.trail!.world.surfing !== null,
    undefined,
    WAIT,
  );
  await page.waitForFunction(
    () => (window as unknown as G).__player.body.x > 1900,
    undefined,
    WAIT,
  );
  await page.keyboard.up('KeyD');
  expect(errors).toEqual([]);
});

test('F34-TC-05 Kình Ngư trồi lên, hết máu thì ngủ: khu dịu xuống, có Ghe Giấy và Hạc Giấy', async ({
  page,
}) => {
  test.setTimeout(300000);
  const errors = await boot(page, '&room=k5_ledger_deep&audio=0');
  await page.evaluate(() => {
    const w = window as unknown as G;
    w.__player.body.x = 1700;
    w.__player.body.y = 1300;
    window.setInterval(() => w.__player.health.restoreFull(0), 50);
  });
  await page.waitForFunction(
    () => (window as unknown as G).__game.boss!.fight.state === 'fighting',
    undefined,
    { timeout: 180000 },
  );
  await page.waitForFunction(
    () => (window as unknown as G).__game.boss!.boss.depth === 'up',
    undefined,
    { timeout: 180000 },
  );
  await page.evaluate(() => {
    (window as unknown as G).__game.boss!.boss.takeHit({ damage: 99 }, 1);
  });
  await page.waitForFunction(
    () => {
      const g = (window as unknown as G).__game;
      return (
        g.boss!.fight.state === 'defeated' &&
        g.save!.state.abilities.has('ability_paper_boat') &&
        g.save!.state.charms.has('charm_crane') &&
        g.zone!.machine.getState('zone_dusk_market') > 0
      );
    },
    undefined,
    WAIT,
  );
  expect(errors).toEqual([]);
});
