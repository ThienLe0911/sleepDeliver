import { expect, test, type Page } from '@playwright/test';

interface Probe {
  __game: {
    pause?: {
      controller: { paused: boolean };
      settings: {
        data: { autoOff: string[]; autoEffects: boolean; effects: Record<string, boolean> };
      };
    };
    postfx?: { active(): string[] };
    visuals?: { debug(): { lightingOn: boolean } };
  };
}

async function boot(page: Page, query: string): Promise<void> {
  await page.goto(`/?intro=0&${query}`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => {
      const g = (window as unknown as { __game?: Probe['__game'] }).__game;
      return g?.pause !== undefined && g.visuals !== undefined && g.postfx !== undefined;
    },
    undefined,
    { timeout: 90000 },
  );
}

const autoOff = (page: Page): Promise<string[]> =>
  page.evaluate(() => [...(window as unknown as Probe).__game.pause!.settings.data.autoOff]);

test('F16-TC-06 phòng nghệ thuật render chậm: hiệu ứng đầu danh sách tự tắt, lưu autoOff, không tải lại', async ({
  page,
}) => {
  test.setTimeout(240000);
  await boot(page, 'room=f02a&newgame=1&audio=0');
  await page.evaluate(() => ((window as unknown as { __marker: number }).__marker = 1));
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.pause!.settings.data.autoOff.length > 0,
    undefined,
    { timeout: 200000 },
  );
  expect((await autoOff(page))[0]).toBe('bloom');
  const active = await page.evaluate(() => (window as unknown as Probe).__game.postfx!.active());
  expect(active).not.toContain('bloom');
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('sleepdeliver.settings')!),
  );
  expect(stored.autoOff[0]).toBe('bloom');
  expect(await page.evaluate(() => (window as unknown as { __marker?: number }).__marker)).toBe(1);
});

test('F16-TC-07 ?autofx=0 không tự tắt; bật lại tay được ghim; bỏ chọn ô khôi phục', async ({
  page,
}) => {
  test.setTimeout(300000);
  await boot(page, 'room=f02a&newgame=1&audio=0');
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.pause!.settings.data.autoOff.length > 0,
    undefined,
    { timeout: 200000 },
  );
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.pause!.controller.paused,
    undefined,
    { timeout: 60000 },
  );
  await expect(page.locator('.pause-auto-off')).toBeVisible();
  const first = (await autoOff(page))[0]!;
  // Bật lại tay hiệu ứng đầu tiên: thoát khỏi danh sách tự tắt.
  await page.locator(`#pause-fx-${first}`).check();
  expect(await autoOff(page)).not.toContain(first);
  // Bỏ chọn "tự giảm": xóa autoOff và ẩn dòng báo.
  await page.locator('#pause-autoEffects').uncheck();
  expect(await autoOff(page)).toEqual([]);
  await expect(page.locator('.pause-auto-off')).toHaveCount(0);
  const active = await page.evaluate(() => (window as unknown as Probe).__game.postfx!.active());
  expect(active).toContain('bloom');
});

test('F16-TC-07 ?autofx=0: bộ đo không chạy', async ({ page }) => {
  test.setTimeout(180000);
  await boot(page, 'room=f02a&newgame=1&audio=0&autofx=0');
  await page.waitForTimeout(25000);
  expect(await autoOff(page)).toEqual([]);
});
