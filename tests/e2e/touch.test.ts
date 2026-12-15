import { devices, expect, test } from '@playwright/test';

// Giả lập iPhone (kích thước, cảm ứng, user agent). Chạy trên Chromium; chưa phải Safari thật.
const { defaultBrowserType: _ignored, ...iphone } = devices['iPhone 14 Pro Max landscape'] ?? {};
test.use({ ...iphone });

test('F0W-TC-12 nút cảm ứng điều khiển Lam trên màn hình iPhone', async ({ page }) => {
  await page.goto('/');
  await page.locator('#start-overlay').tap();
  await page.waitForFunction(
    () => (window as unknown as { __player?: unknown }).__player !== undefined,
  );
  await expect(page.locator('.touch-btn')).toHaveCount(3);
  const x0 = await page.evaluate(
    () => (window as unknown as { __player: { body: { x: number } } }).__player.body.x,
  );
  const right = page.locator('.touch-right');
  const box = (await right.boundingBox())!;
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  // tap ngắn có thể chưa đủ tick; giữ bằng sự kiện pointer
  await right.dispatchEvent('pointerdown', { pointerId: 1, pointerType: 'touch' });
  await page.waitForTimeout(600);
  await right.dispatchEvent('pointerup', { pointerId: 1, pointerType: 'touch' });
  const x1 = await page.evaluate(
    () => (window as unknown as { __player: { body: { x: number } } }).__player.body.x,
  );
  expect(x1).toBeGreaterThan(x0 + 30);
  await page.screenshot({ path: 'test-results/iphone-touch.png' });
});
