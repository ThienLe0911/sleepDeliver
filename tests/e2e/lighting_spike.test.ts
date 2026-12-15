import { expect, test } from '@playwright/test';

// F2A-TC-35 (spike T1): sprite có normal map sáng theo hướng đèn.
interface Spike {
  setLight(x: number, y: number): void;
  pixel(x: number, y: number): Promise<[number, number, number]>;
  center: { x: number; y: number };
  radiusPx: number;
}

test('F2A-TC-35 sprite có normal map sáng theo hướng đèn', async ({ page }) => {
  await page.goto('/?scene=lighting_spike');
  await page.locator('#start-overlay').click();
  await page.waitForFunction(() => (window as unknown as { __spike?: unknown }).__spike);

  const read = async (lightDx: number): Promise<{ left: number; right: number; far: number }> => {
    return page.evaluate(async (dx) => {
      const s = (window as unknown as { __spike: Spike }).__spike;
      const r = s.radiusPx * 0.6;
      s.setLight(s.center.x + dx, s.center.y);
      await new Promise((res) => setTimeout(res, 400));
      const sum = (p: [number, number, number]): number => p[0] + p[1] + p[2];
      const left = sum(await s.pixel(s.center.x - r, s.center.y));
      const right = sum(await s.pixel(s.center.x + r, s.center.y));
      s.setLight(s.center.x + 5000, s.center.y);
      await new Promise((res) => setTimeout(res, 400));
      const far = sum(await s.pixel(s.center.x - r, s.center.y));
      return { left, right, far };
    }, lightDx);
  };

  const lightLeft = await read(-300);
  const lightRight = await read(300);
  await page.evaluate(async () => {
    const s = (window as unknown as { __spike: Spike }).__spike;
    s.setLight(s.center.x - 300, s.center.y);
    await new Promise((res) => setTimeout(res, 400));
  });
  await page.screenshot({ path: 'test-results/f2a-spike.png' });

  // Đèn bên trái làm nửa trái của quả cầu sáng hơn nửa phải; đèn bên phải thì ngược lại.
  expect(lightLeft.left).toBeGreaterThan(lightLeft.right + 30);
  expect(lightRight.right).toBeGreaterThan(lightRight.left + 30);
  // Đèn ở quá xa thì tối hơn hẳn khi đèn ở gần.
  expect(lightLeft.far).toBeLessThan(lightLeft.left - 30);
});
