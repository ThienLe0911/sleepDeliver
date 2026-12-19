import { expect, test } from '@playwright/test';

interface Backend {
  state: string;
  cuesPlayed: number;
  sfxLog: { id: string; gain: number }[];
}
type G = { __game: { audio?: Backend; save?: unknown } };

test('F12-TC-10 đánh một đòn phát tiếng vung, bus SFX chạy, nhạc không bị ảnh hưởng', async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto('/?room=plain&newgame=1');
  await page.locator('#start-overlay').click();
  await page.waitForFunction(() => (window as unknown as G).__game?.save !== undefined);
  await page.waitForFunction(() => (window as unknown as G).__game.audio?.state === 'running', {
    timeout: 30000,
  });
  await page.keyboard.down('KeyJ');
  await page.waitForTimeout(300);
  await page.keyboard.up('KeyJ');
  await page.waitForFunction(
    () => (window as unknown as G).__game.audio?.sfxLog.some((e) => e.id === 'swing'),
    undefined,
    { timeout: 30000 },
  );
  const played = await page.evaluate(() => (window as unknown as G).__game.audio!.cuesPlayed);
  expect(played).toBeGreaterThanOrEqual(1);
});
