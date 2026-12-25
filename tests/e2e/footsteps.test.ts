import { expect, test, type Page } from '@playwright/test';

interface Probe {
  __player: { stateName: string };
  __game: {
    audio?: { state: string; cuesPlayed: number; sfxLog: { id: string }[] };
    pause?: unknown;
  };
}

async function boot(page: Page, room: string): Promise<void> {
  await page.goto(`/?room=${room}&plain=1&newgame=1`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as Probe).__game?.pause !== undefined,
    undefined,
    { timeout: 60000 },
  );
  await page.waitForFunction(() => (window as unknown as Probe).__game.audio?.state === 'running', {
    timeout: 30000,
  });
}

const cues = (page: Page): Promise<string[]> =>
  page.evaluate(() => (window as unknown as Probe).__game.audio!.sfxLog.map((e) => e.id));

test('F15-TC-07 chạy ở R1 phát bước chân sàn; đứng yên thì không phát thêm', async ({ page }) => {
  test.setTimeout(150000);
  await boot(page, 'r1_sanh_ve');
  expect((await cues(page)).filter((c) => c.startsWith('footstep'))).toEqual([]);
  await page.keyboard.down('KeyD');
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.audio!.sfxLog.some((e) => e.id === 'footstepFloor'),
    undefined,
    { timeout: 60000 },
  );
  await page.keyboard.up('KeyD');
  await page.waitForFunction(
    () => (window as unknown as Probe).__player.stateName === 'idle',
    undefined,
    { timeout: 30000 },
  );
  const n = (await cues(page)).length;
  await page.waitForTimeout(1500);
  expect((await cues(page)).length).toBe(n);
  expect(await cues(page)).not.toContain('footstepPuddle');
});

test('F15-TC-07 chạy ở R4 (sàn là vũng nước) phát bước chân vũng nước', async ({ page }) => {
  test.setTimeout(150000);
  await boot(page, 'r4_ham_nuoc');
  await page.keyboard.down('KeyD');
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.audio!.sfxLog.some((e) => e.id === 'footstepPuddle'),
    undefined,
    { timeout: 60000 },
  );
  await page.keyboard.up('KeyD');
  expect(await cues(page)).not.toContain('footstepFloor');
});
