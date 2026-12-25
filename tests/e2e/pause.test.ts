import { expect, test, type Page } from '@playwright/test';

interface Probe {
  __game: {
    pause: {
      controller: { paused: boolean };
      settings: { data: Record<string, unknown> };
      ticks(): number;
    };
    combat: { world: { damageTakenFactor: number } };
    visuals?: { debug(): { rainVisible: boolean } };
  };
}

async function boot(page: Page, query: string): Promise<void> {
  await page.goto(`/?${query}&autofx=0`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { pause?: unknown } }).__game?.pause !== undefined,
  );
}

const ticks = (page: Page): Promise<number> =>
  page.evaluate(() => (window as unknown as Probe).__game.pause.ticks());

test('F9-TC-08 Esc mở menu, tick đứng yên, Esc đóng và chạy tiếp', async ({ page }) => {
  test.setTimeout(90000);
  await boot(page, 'room=plain&newgame=1');
  await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.pause.controller.paused,
    undefined,
    { timeout: 30000 },
  );
  await expect(page.locator('#pause-menu')).toBeVisible();
  expect(await page.locator('#pause-menu input[type=checkbox]').count()).toBe(10);
  const frozen = await ticks(page);
  await page.waitForTimeout(1000);
  expect(await ticks(page)).toBe(frozen);
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => !(window as unknown as Probe).__game.pause.controller.paused,
    undefined,
    { timeout: 30000 },
  );
  await expect(page.locator('#pause-menu')).toBeHidden();
  await page.waitForFunction(
    (t) => (window as unknown as Probe).__game.pause.ticks() > (t as number),
    frozen,
    {
      timeout: 30000,
    },
  );
});

test('F9-TC-09 kéo thanh nhạc: lưu localStorage, nạp lại giữ giá trị', async ({ page }) => {
  test.setTimeout(90000);
  await boot(page, 'room=plain&newgame=1');
  await page.keyboard.press('Escape');
  await expect(page.locator('#pause-menu')).toBeVisible({ timeout: 30000 });
  await page.locator('#pause-musicVolume').fill('0.3');
  const saved = await page.evaluate(() => window.localStorage.getItem('sleepdeliver.settings'));
  expect(JSON.parse(saved!).musicVolume).toBeCloseTo(0.3);
  await page.reload();
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { pause?: unknown } }).__game?.pause !== undefined,
  );
  expect(
    await page.evaluate(
      () => (window as unknown as Probe).__game.pause.settings.data['musicVolume'],
    ),
  ).toBeCloseTo(0.3);
});

test('F9-TC-10 Đêm Nhẹ trong menu đổi hệ số ngay; ?gentle=0 thắng Settings', async ({ page }) => {
  test.setTimeout(90000);
  await boot(page, 'room=plain&newgame=1');
  const factor = (): Promise<number> =>
    page.evaluate(() => (window as unknown as Probe).__game.combat.world.damageTakenFactor);
  expect(await factor()).toBe(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('#pause-menu')).toBeVisible({ timeout: 30000 });
  await page.locator('#pause-gentle').check();
  expect(await factor()).toBe(0.5);
  await page.locator('#pause-gentle').uncheck();
  expect(await factor()).toBe(1);
  await page.locator('#pause-gentle').check();
  await page.goto('/?room=plain&gentle=0');
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { pause?: unknown } }).__game?.pause !== undefined,
  );
  expect(await factor()).toBe(1);
});

test('F9-TC-11 tắt mưa trong menu rồi tải lại; nút ☰ cảm ứng mở menu', async ({ page }) => {
  test.setTimeout(120000);
  await boot(page, 'room=f02a&newgame=1&touch=1');
  await page.locator('.touch-menu').click();
  await expect(page.locator('#pause-menu')).toBeVisible({ timeout: 30000 });
  await page.locator('#pause-fx-rain').uncheck();
  await page.locator('.pause-resume').click();
  await expect(page.locator('#pause-menu')).toBeHidden();
  await page.reload();
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: Probe['__game'] }).__game?.visuals !== undefined,
    undefined,
    { timeout: 60000 },
  );
  expect(
    await page.evaluate(() => (window as unknown as Probe).__game.visuals!.debug().rainVisible),
  ).toBe(false);
});
