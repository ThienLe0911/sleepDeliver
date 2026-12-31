import { expect, test, type Page } from '@playwright/test';

interface Probe {
  __player: { body: { x: number; y: number }; machine: { transitionTo(s: string): void } };
  __game: {
    world: { roomId: string };
    zone?: {
      machine: { beginTransition(id: string): boolean; step(deltaS: number): void };
      zoneId: string;
    };
    sprites?: {
      lam: { sprite: { visible: boolean }; clipName: string };
      enemies: unknown[];
    } | null;
    story?: { current: { key: string } | null } | null;
    figures?: { lam: { polyCount: number } };
    rig: unknown;
  };
}
type W = Window & Probe;

const ROOMS = [
  'r1_sanh_ve',
  'r2_san_ga_mot',
  'r3_hanh_lang_cho',
  'r4_ham_nuoc',
  'r5_cau_vuot',
  'r6_tien_sanh_soat_ve',
  'f07_boss_arena',
];
/** Hậu kỳ có ca riêng; tắt ở đây vì CI vẽ bằng CPU. */
const NO_POST_FX = 'fx=-lut,-grain,-vignette,-chromaticAberration,-bloom';
const BOOT_TIMEOUT_MS = 90000;

async function boot(page: Page, query: string, fx = NO_POST_FX): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  await page.goto(`/?intro=0&newgame=1&audio=0&autofx=0&${fx}&${query}`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as Partial<Probe>).__game?.world !== undefined,
    undefined,
    { timeout: BOOT_TIMEOUT_MS },
  );
  return errors;
}

/** Giá trị HUD (`hudStory`, `hudBanner`, `hudEnding`) đọc từ registry của Phaser. */
const hud = (page: Page, key: string): Promise<{ alpha: number; text?: string } | null> =>
  page.evaluate((k) => {
    const art = (window as unknown as Probe).__game.sprites as unknown as {
      effects: { scene: { registry: { get(key: string): unknown } } };
    };
    return art.effects.scene.registry.get(k) as { alpha: number; text?: string } | null;
  }, key);

for (const room of ROOMS) {
  test(`F22-TC-08 ${room} dựng bằng sprite, không lỗi, hình tạm ẩn`, async ({ page }) => {
    test.setTimeout(180000);
    const errors = await boot(page, `room=${room}`);
    await page.waitForFunction(
      () => (window as unknown as Probe).__game.sprites?.lam.sprite.visible === true,
      undefined,
      { timeout: BOOT_TIMEOUT_MS },
    );
    const state = await page.evaluate(() => {
      const g = (window as unknown as W).__game;
      return { room: g.world.roomId, polys: g.figures!.lam.polyCount };
    });
    expect(state).toEqual({ room, polys: 0 });
    await expect(page.locator('#title-screen')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('F22-TC-09 lời dẫn và tên phòng hiện khi vào Cửa Rừng', async ({ page }) => {
  test.setTimeout(180000);
  await boot(page, 'room=r1_sanh_ve');
  await expect
    .poll(async () => (await hud(page, 'hudBanner'))?.alpha ?? 0, { timeout: BOOT_TIMEOUT_MS })
    .toBeGreaterThan(0.2);
  expect((await hud(page, 'hudBanner'))?.text).toBe('Cửa Rừng');
  await expect
    .poll(async () => (await hud(page, 'hudStory'))?.text ?? '', { timeout: BOOT_TIMEOUT_MS })
    .toContain('Rừng Vĩnh Dạ');
});

test('F22-TC-10 khu ngủ xong thì đoạn kết hiện', async ({ page }) => {
  test.setTimeout(240000);
  // Đoạn kết đếm theo tick mà máy không GPU chỉ chạy khoảng một tick mỗi khung: tắt cả ánh sáng.
  await boot(page, 'room=r1_sanh_ve', `${NO_POST_FX},-lighting`);
  expect(await hud(page, 'hudEnding')).toBeNull();
  // Đẩy thẳng máy trạng thái khu qua hết đoạn chuyển, vì render phần mềm chỉ chạy vài tick/giây.
  await page.evaluate(() => {
    const zone = (window as unknown as Probe).__game.zone!;
    zone.machine.beginTransition(zone.zoneId);
    for (let i = 0; i < 1200; i++) zone.machine.step(1 / 60);
  });
  await expect
    .poll(async () => (await hud(page, 'hudEnding'))?.alpha ?? 0, { timeout: 120000 })
    .toBeGreaterThan(0.2);
});

test('F22-TC-11 ?plain=1 không tải ảnh Rừng Vĩnh Dạ', async ({ page }) => {
  test.setTimeout(180000);
  const requested: string[] = [];
  page.on('request', (r) => {
    if (/spritecanvas|evernight|sprites\/user/.test(r.url())) requested.push(r.url());
  });
  await boot(page, 'room=r2_san_ga_mot&plain=1');
  expect(requested).toEqual([]);
});
