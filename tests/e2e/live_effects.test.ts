import { expect, test, type Page } from '@playwright/test';

interface VisualsDebug {
  lightingOn: boolean;
  rainVisible: boolean;
  layers: { blurred: boolean; blurLevel: number; textureKey: string | null }[];
}
interface Probe {
  __marker?: number;
  __player: { body: { x: number; y: number } };
  __game: {
    visuals?: { debug(): VisualsDebug };
    postfx?: { active(): string[] };
    pause: { controller: { paused: boolean }; ticks(): number };
  };
}

async function boot(page: Page, query: string, needVisuals: boolean): Promise<void> {
  await page.goto(`/?${query}&autofx=0`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    (v) => {
      const g = (window as unknown as Probe).__game;
      return g?.pause !== undefined && (!v || g.visuals !== undefined);
    },
    needVisuals,
    { timeout: 60000 },
  );
  await page.evaluate(() => ((window as unknown as Probe).__marker = 1));
}

async function openMenu(page: Page): Promise<void> {
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.pause.controller.paused,
    undefined,
    { timeout: 60000 },
  );
  await expect(page.locator('#pause-menu')).toBeVisible();
}

const debug = (page: Page): Promise<VisualsDebug> =>
  page.evaluate(() => (window as unknown as Probe).__game.visuals!.debug());

test('F14-TC-04 ánh sáng, mưa, làm mờ nền xa: tắt/bật trong menu đổi ngay, không tải lại', async ({
  page,
}) => {
  test.setTimeout(240000);
  await boot(page, 'room=f02a&newgame=1', true);
  const before = await debug(page);
  expect(before.lightingOn && before.rainVisible).toBe(true);
  expect(before.layers.some((l) => l.blurred)).toBe(true);
  const blurredKeys = before.layers.filter((l) => l.blurred).map((l) => l.textureKey);
  await openMenu(page);

  await page.locator('#pause-fx-lighting').uncheck();
  expect((await debug(page)).lightingOn).toBe(false);
  await page.locator('#pause-fx-rain').uncheck();
  expect((await debug(page)).rainVisible).toBe(false);
  await page.locator('#pause-fx-parallaxBlur').uncheck();
  const off = await debug(page);
  expect(off.layers.some((l) => l.blurred)).toBe(false);
  for (const k of blurredKeys) expect(k).toMatch(/__blur/);
  expect(off.layers.every((l) => !(l.textureKey ?? '').includes('__blur'))).toBe(true);

  await page.locator('#pause-fx-lighting').check();
  await page.locator('#pause-fx-rain').check();
  await page.locator('#pause-fx-parallaxBlur').check();
  const back = await debug(page);
  expect(back.lightingOn && back.rainVisible).toBe(true);
  expect(back.layers.filter((l) => l.blurred).map((l) => l.textureKey)).toEqual(blurredKeys);
  expect(await page.evaluate(() => (window as unknown as Probe).__marker)).toBe(1);
});

test('F14-TC-05 năm hậu kỳ: tắt/bật trong menu khớp postfx.active()', async ({ page }) => {
  test.setTimeout(240000);
  await boot(page, 'room=f02a&newgame=1', true);
  const active = (): Promise<string[]> =>
    page.evaluate(() => (window as unknown as Probe).__game.postfx!.active());
  const full = await active();
  expect(full).toHaveLength(5);
  await openMenu(page);
  for (const n of ['lut', 'grain', 'vignette', 'chromaticAberration', 'bloom']) {
    await page.locator(`#pause-fx-${n}`).uncheck();
    expect(await active()).not.toContain(n);
  }
  expect(await active()).toEqual([]);
  for (const n of ['bloom', 'chromaticAberration', 'vignette', 'grain', 'lut']) {
    await page.locator(`#pause-fx-${n}`).check();
    expect(await active()).toContain(n);
  }
  expect(await active()).toEqual(full);
});

test('F14-TC-06 đổi hiệu ứng khi tạm dừng không làm lệch mô phỏng', async ({ page }) => {
  test.setTimeout(240000);
  await boot(page, 'room=f02a&newgame=1', true);
  await openMenu(page);
  const snap = (): Promise<[number, number, number]> =>
    page.evaluate(() => {
      const w = window as unknown as Probe;
      return [w.__game.pause.ticks(), w.__player.body.x, w.__player.body.y];
    });
  const a = await snap();
  await page.locator('#pause-fx-rain').uncheck();
  await page.locator('#pause-fx-bloom').uncheck();
  await page.waitForTimeout(1500);
  expect(await snap()).toEqual(a);
});

test('F14-TC-07 phòng hình khối: đổi hiệu ứng không lỗi', async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await boot(page, 'room=plain&newgame=1', false);
  await openMenu(page);
  for (const n of ['rain', 'lighting', 'parallaxBlur', 'lut', 'bloom']) {
    await page.locator(`#pause-fx-${n}`).uncheck();
    await page.locator(`#pause-fx-${n}`).check();
  }
  expect(errors).toEqual([]);
});

test('F14-TC-02e ?fx=-rain thắng: bật ô Mưa trong menu mà mưa vẫn tắt', async ({ page }) => {
  test.setTimeout(240000);
  await boot(page, 'room=f02a&newgame=1&fx=-rain', true);
  expect((await debug(page)).rainVisible).toBe(false);
  await openMenu(page);
  await page.locator('#pause-fx-rain').uncheck();
  await page.locator('#pause-fx-rain').check();
  expect((await debug(page)).rainVisible).toBe(false);
});
