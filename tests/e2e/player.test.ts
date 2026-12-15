import { expect, test } from '@playwright/test';

interface Probe {
  body: { x: number; y: number };
  stateName: string;
  facing: number;
}
const probe = (): { x: number; y: number; stateName: string } => {
  const p = (window as unknown as { __player: Probe }).__player;
  return { x: p.body.x, y: p.body.y, stateName: p.stateName };
};

test('F1A-TC-23 phòng thử chạy lên, Lam đứng trên sàn rồi chạy và nhảy được', async ({ page }) => {
  await page.goto('/');
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __player?: unknown }).__player !== undefined,
  );
  await page.waitForTimeout(500);
  const idle = await page.evaluate(probe);
  expect(idle.stateName).toBe('idle');
  await page.keyboard.down('Space');
  const floorY = idle.y;
  await page.waitForFunction(
    (y) => (window as unknown as { __player: { body: { y: number } } }).__player.body.y < y - 50,
    floorY,
    { timeout: 5000 },
  );
  await page.keyboard.up('Space');
  await page.waitForFunction(
    () => (window as unknown as { __player: { onFloor: boolean } }).__player.onFloor,
  );
  const startX = idle.x;

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(600);
  const run = await page.evaluate(probe);
  expect(run.x).toBeGreaterThan(startX + 40);
  expect(run.stateName).toBe('run');
  await page.keyboard.up('KeyD');

  await page.screenshot({ path: 'test-results/f1a-room.png' });
});
