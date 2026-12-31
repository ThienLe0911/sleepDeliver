import { expect, test } from '@playwright/test';

interface Probe {
  __player: { body: { x: number; y: number } };
  __game?: { growth?: { litNooks(): string[] } };
}

const QUIET = 'audio=0&autofx=0&fx=-lut,-grain,-vignette,-chromaticAberration,-bloom,-lighting';

test('F37-TC-04 Trại Cổ Mộc: cửa hốc sáng khi chưa có bùa, nhặt xong thì tắt', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`/?${QUIET}&newgame=1&room=r3_hanh_lang_cho`);
  await page.locator('#start-overlay').click();
  const lit = (want: string[]) =>
    page.waitForFunction(
      (w) =>
        JSON.stringify((window as unknown as Probe).__game?.growth?.litNooks()) ===
        JSON.stringify(w),
      want,
      { timeout: 60000 },
    );
  await lit(['charm_wind']);
  await page.evaluate(() => {
    const { body } = (window as unknown as Probe).__player;
    body.x = 3100;
    body.y = 1610;
  });
  await page.keyboard.down('KeyD');
  await lit([]);
  await page.keyboard.up('KeyD');
  expect(errors).toEqual([]);
});
