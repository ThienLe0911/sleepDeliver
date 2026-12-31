import { expect, test, type Page } from '@playwright/test';

const TIMEOUT_MS = 60000;
const QUIET = 'audio=0&autofx=0&fx=-bloom,-lighting,-vignette,-grain,-lut';

interface Probe {
  __game?: { world: { roomId: string } };
  __player?: { body: { x: number }; health: { current: number } };
}

function watch(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

const gameReady = (page: Page): Promise<unknown> =>
  page.waitForFunction(() => (window as unknown as Probe).__player !== undefined, undefined, {
    timeout: TIMEOUT_MS,
  });
const lamX = (page: Page): Promise<number> =>
  page.evaluate(() => (window as unknown as Probe).__player!.body.x);
const dotsOn = (page: Page): Promise<number> => page.locator('.pro-foot i.on').count();

test('F38-TC-05 F38-TC-06 đi hết sáu cảnh, game đứng yên phía sau rồi chạy; tải lại không chiếu nữa', async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors = watch(page);
  await page.goto(`/?${QUIET}`);
  await expect(page.locator('#replay-prologue')).toBeHidden();
  await page.locator('#start-overlay').click();
  const text = page.locator('.pro-text');
  await expect(text).toContainText('Ngày xưa');

  // Bấm khi chữ đang hiện: hiện hết, chưa lật.
  await page.locator('#prologue').click();
  await expect(text).toHaveClass(/done/);
  expect(await dotsOn(page)).toBe(1);
  await page.locator('#prologue').click();
  await expect(text).toContainText('ác mộng');
  expect(await dotsOn(page)).toBe(2);

  await gameReady(page);
  const before = await lamX(page);
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(600);
  expect(await lamX(page)).toBe(before);
  await page.keyboard.up('KeyD');

  for (let i = 0; i < 12 && (await page.locator('#prologue:not(.gone)').count()) > 0; i++)
    await page.keyboard.press('KeyF');
  await expect(page.locator('#prologue')).toHaveCount(0);

  await page.keyboard.down('KeyD');
  await page.waitForFunction(
    (x) => (window as unknown as Probe).__player!.body.x > x + 40,
    before,
    { timeout: TIMEOUT_MS },
  );
  await page.keyboard.up('KeyD');

  await page.reload();
  await expect(page.locator('#replay-prologue')).toBeVisible();
  await page.locator('#start-overlay').click();
  await gameReady(page);
  await expect(page.locator('#prologue')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('F38-TC-07 xem lại từ màn tiêu đề giữ bản lưu; bỏ qua bằng nút', async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => {
    window.localStorage.setItem('sleepdeliver.prologue', '1');
    window.localStorage.setItem('sleepdeliver.settings.marker', 'giữ');
  });
  await page.goto(`/?${QUIET}`);
  await page.locator('#replay-prologue').click();
  await expect(page.locator('.pro-text')).toContainText('Ngày xưa');
  await page.locator('.pro-skip').click();
  await expect(page.locator('#prologue')).toHaveCount(0);
  await gameReady(page);
  expect(
    await page.evaluate(() => window.localStorage.getItem('sleepdeliver.settings.marker')),
  ).toBe('giữ');
});

for (const [name, size] of [
  ['máy tính', { width: 1280, height: 720 }],
  ['điện thoại ngang', { width: 844, height: 390 }],
] as const) {
  test(`F38-TC-08 chữ và nút nằm gọn trong màn: ${name}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto(`/?newgame=1&${QUIET}`);
    await page.locator('#start-overlay').click();
    for (let i = 0; i < 6; i++) {
      await expect(page.locator('.pro-foot i.on')).toHaveCount(i + 1);
      const text = (await page.locator('.pro-text').boundingBox())!;
      const foot = (await page.locator('.pro-foot').boundingBox())!;
      expect(text.y, `cảnh ${i + 1}`).toBeGreaterThan(size.height * 0.6);
      expect(foot.y + foot.height).toBeLessThanOrEqual(size.height);
      expect(text.x).toBeGreaterThanOrEqual(0);
      expect(text.x + text.width).toBeLessThanOrEqual(size.width);
      if (i < 5) {
        await page.keyboard.press('KeyF');
        await page.keyboard.press('KeyF');
      }
    }
    await page.keyboard.press('Escape');
    await expect(page.locator('#prologue')).toHaveCount(0);
  });
}
