import { expect, test, type Page } from '@playwright/test';

type Lamp = { id: string; lit: boolean; body: { x: number; y: number }; kindle(): void };
type G = {
  __game: {
    moss?: { lanterns: Lamp[] };
    boss?: { fight: { state: string; hazards: unknown[] } };
    zone?: {
      machine: { getState(z: string): number; forceState(z: string, s: number): void };
      zoneId: string;
    };
    world?: { roomId: string };
    audio?: { originS: number; notesScheduled: number; music?: { beatsPerBar: number } };
    save?: { state: { abilities: Set<string>; lanternsLit: Set<string>; charms: Set<string> } };
    bo?: unknown;
  };
  __player: { body: { x: number; y: number }; stateName: string; onCue(id: string): void };
  __cues?: string[];
};
const WAIT = { timeout: 90000 };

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

test('F30-TC-06 Lối Mòn Rêu: chém đèn thì cháy và được nhớ; dây leo kéo Lam bay', async ({
  page,
}) => {
  test.setTimeout(200000);
  const errors = await boot(page, '&room=l1_moss_path&audio=0');
  await page.evaluate(() => {
    const w = window as unknown as G;
    const lamp = w.__game.moss!.lanterns[0]!;
    w.__player.body.x = lamp.body.x - 110;
  });
  await page.keyboard.down('KeyJ');
  await page.waitForFunction(
    () => (window as unknown as G).__game.moss!.lanterns[0]!.lit,
    undefined,
    WAIT,
  );
  await page.keyboard.up('KeyJ');
  const saved = await page.evaluate(() => {
    const g = (window as unknown as G).__game;
    return g.save!.state.lanternsLit.has(g.moss!.lanterns[0]!.id);
  });
  expect(saved).toBe(true);
  await page.evaluate(() => {
    const w = window as unknown as G;
    // Dây kéo xong trong vài khung hình: nghe tiếng bắn dây thay vì rình trạng thái.
    w.__cues = [];
    const old = w.__player.onCue;
    w.__player.onCue = (id) => {
      w.__cues!.push(id);
      old(id);
    };
    w.__game.save!.state.abilities.add('ability_firefly_vine');
    w.__player.body.x = 1300;
    w.__player.body.y = 860;
  });
  // Chém xong đã, đang chém thì nút tương tác không có tác dụng.
  await page.waitForFunction(
    () => (window as unknown as G).__player.stateName === 'idle',
    undefined,
    WAIT,
  );
  await page.keyboard.down('KeyE');
  await page.waitForFunction(
    () => (window as unknown as G).__cues!.includes('vineShot'),
    undefined,
    WAIT,
  );
  await page.keyboard.up('KeyE');
  expect(errors).toEqual([]);
});

test('F30-TC-07 từ Sân Đền Nguyệt đã ngủ đi qua cành lớn sang Khu 2, nhạc đổi, Khu 1 vẫn ngủ', async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors = await boot(page, '&room=f07_boss_arena');
  await page.waitForFunction(
    () => (window as unknown as G).__game.audio !== undefined,
    undefined,
    WAIT,
  );
  const before = await page.evaluate(() => (window as unknown as G).__game.audio!.originS);
  await page.evaluate(() => {
    const w = window as unknown as G;
    w.__game.zone!.machine.forceState('zone_rain_station', 2);
    const b = w.__player.body;
    b.x = 9020;
    b.y = 1040;
  });
  await page.waitForFunction(
    () => (window as unknown as G).__game.world?.roomId === 'l1_moss_path',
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
    return [m.getState('zone_rain_station'), m.getState('zone_lantern_moss')];
  });
  expect(zones).toEqual([2, 0]);
  expect(errors).toEqual([]);
});

test('F31-TC-06 thắp đủ sáu đèn: Mẹ Rễ ngủ, khu dịu xuống, nhận dây leo và bùa', async ({
  page,
}) => {
  test.setTimeout(300000);
  const errors = await boot(page, '&room=l5_root_heart&audio=0');
  await page.evaluate(() => {
    (window as unknown as G).__player.body.x = 1300;
  });
  await page.waitForFunction(
    () => (window as unknown as G).__game.boss!.fight.state === 'fighting',
    undefined,
    { timeout: 180000 },
  );
  await page.evaluate(() => {
    for (const l of (window as unknown as G).__game.moss!.lanterns) l.kindle();
  });
  await page.waitForFunction(
    () => {
      const g = (window as unknown as G).__game;
      return (
        g.boss!.fight.state === 'defeated' &&
        g.save!.state.abilities.has('ability_firefly_vine') &&
        g.save!.state.charms.has('charm_musicbox') &&
        g.zone!.machine.getState('zone_lantern_moss') > 0
      );
    },
    undefined,
    WAIT,
  );
  expect(errors).toEqual([]);
});
