import { expect, test, type Page } from '@playwright/test';

interface Probe {
  __player: {
    body: { x: number; y: number };
    stateName: string;
    onFloor: boolean;
    health: { current: number; max: number };
  };
  __game: {
    rig: { zoom: number };
    trail: { world: { safe: { x: number } }; seeds: { seeds: { collected: boolean }[] } };
    world: {
      roomId: string;
      session: { state: { abilities: Set<string>; dreamSeeds: Set<string> } };
    };
  };
}

/** Hậu kỳ và ánh sáng có ca riêng; tắt ở đây vì CI vẽ bằng CPU, khung chậm làm mô phỏng chậm theo. */
const NO_POST_FX = 'fx=-lut,-grain,-vignette,-chromaticAberration,-bloom,-lighting';
const TIMEOUT_MS = 90000;

async function boot(page: Page, room: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`/?newgame=1&audio=0&autofx=0&${NO_POST_FX}&room=${room}`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { trail?: unknown } }).__game?.trail !== undefined,
    undefined,
    { timeout: TIMEOUT_MS },
  );
  return errors;
}

const teleport = (page: Page, x: number, y: number): Promise<void> =>
  page.evaluate(
    ([px, py]) => {
      const p = (window as unknown as Probe).__player;
      p.body.x = px as number;
      p.body.y = py as number;
    },
    [x, y],
  );

test('F24-TC-06 sau trùm: rơi vực thì về đảo, Cổng Nguyệt đưa về Trại Cổ Mộc và có lời chỉ đường', async ({
  page,
}) => {
  test.setTimeout(300000);
  const errors = await boot(page, 'f07_boss_arena&zone=asleep');
  await teleport(page, 6900, 1270);
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.trail.world.safe.x > 6000,
    undefined,
    { timeout: TIMEOUT_MS },
  );
  await teleport(page, 6600, 1690);
  await page.waitForFunction(
    () => {
      const p = (window as unknown as Probe).__player;
      return p.health.current === 4 && p.body.y === 1270 && p.body.x > 6700;
    },
    undefined,
    { timeout: TIMEOUT_MS },
  );
  await teleport(page, 9090, 1270);
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.world.roomId === 'r3_hanh_lang_cho',
    undefined,
    { timeout: TIMEOUT_MS },
  );
  const x = await page.evaluate(() => (window as unknown as Probe).__player.body.x);
  expect(Math.abs(x - 6650)).toBeLessThan(60);
  expect(errors).toEqual([]);
});

test('F24-TC-06 đứng được trên tán cây và qua cửa trên cao sang Đồng Ma Trơi', async ({ page }) => {
  test.setTimeout(240000);
  const errors = await boot(page, 'r1_sanh_ve');
  await teleport(page, 5900, 1060);
  await page.waitForFunction(
    () => {
      const p = (window as unknown as Probe).__player;
      return p.onFloor && p.body.y === 1060;
    },
    undefined,
    { timeout: TIMEOUT_MS },
  );
  await teleport(page, 6310, 1060);
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.world.roomId === 'r2_san_ga_mot',
    undefined,
    { timeout: TIMEOUT_MS },
  );
  expect(await page.evaluate(() => (window as unknown as Probe).__player.body.y)).toBeLessThan(
    1300,
  );
  expect(errors).toEqual([]);
});

test('F23-TC-12 Cửa Rừng: máy quay lùi xa; rơi hố mất một tim và về mép hố; nhặt hạt mơ', async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors = await boot(page, 'r1_sanh_ve');
  await page.waitForFunction(
    () => Math.abs((window as unknown as Probe).__game.rig.zoom - 0.64) < 0.02,
    undefined,
    { timeout: TIMEOUT_MS },
  );
  await teleport(page, 2850, 2370);
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.trail.world.safe.x > 2800,
    undefined,
    { timeout: TIMEOUT_MS },
  );
  await teleport(page, 3010, 2600);
  await page.waitForFunction(
    () => (window as unknown as Probe).__player.health.current === 4,
    undefined,
    { timeout: TIMEOUT_MS },
  );
  const back = await page.evaluate(() => (window as unknown as Probe).__player.body);
  expect(back.x).toBeGreaterThan(2750);
  expect(back.x).toBeLessThan(2900);
  await teleport(page, 1200, 2180);
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.world.session.state.dreamSeeds.size === 1,
    undefined,
    { timeout: TIMEOUT_MS },
  );
  expect(errors).toEqual([]);
});

test('F23-TC-12 Trại Cổ Mộc: tới miếu thì nhận Cánh Đom Đóm và hiện tên kỹ năng', async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors = await boot(page, 'r3_hanh_lang_cho');
  await teleport(page, 5180, 2160);
  await page.waitForFunction(
    () =>
      (window as unknown as Probe).__game.world.session.state.abilities.has(
        'ability_firefly_wings',
      ),
    undefined,
    { timeout: TIMEOUT_MS },
  );
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const g = (window as unknown as { __game: { sprites: unknown } }).__game;
          const art = g.sprites as {
            effects: { scene: { registry: { get(k: string): { text: string } } } };
          };
          return art.effects.scene.registry.get('hudBanner').text;
        }),
      { timeout: TIMEOUT_MS },
    )
    .toBe('Cánh Đom Đóm');
  expect(errors).toEqual([]);
});
