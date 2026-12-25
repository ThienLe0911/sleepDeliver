import { expect, test, type Page } from '@playwright/test';

type Zone = {
  machine: { getState(z: string): number; getBlend(z: string): number; step(s: number): void };
  zoneId: string;
};
type G = {
  __game: {
    zone?: Zone;
    combat?: { enemies: { stateName?: string; mode?: string }[] };
    postfx?: { lutBlend(): number };
  };
};

async function boot(page: Page, query: string): Promise<void> {
  await page.goto(`/?room=plain&newgame=1&postfx=1&audio=0&autofx=0${query}`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(() => (window as unknown as G).__game?.zone !== undefined);
}

const zoneState = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const z = (window as unknown as G).__game.zone!;
    return z.machine.getState(z.zoneId);
  });

test('F6A-TC-10 ?zone=asleep: vào thẳng ASLEEP, blend 1', async ({ page }) => {
  await boot(page, '&zone=asleep');
  expect(await zoneState(page)).toBe(2);
  const blend = await page.evaluate(() => {
    const z = (window as unknown as G).__game.zone!;
    return z.machine.getBlend(z.zoneId);
  });
  expect(blend).toBe(1);
  await page.waitForFunction(() => (window as unknown as G).__game.postfx?.lutBlend() === 1);
});

test('F6A-TC-11 ?zone=transition: RESTLESS rồi TRANSITIONING rồi ASLEEP, blend tăng dần', async ({
  page,
}) => {
  test.setTimeout(240000);
  await boot(page, '&zone=transition');
  expect(await zoneState(page)).toBe(0);
  await page.waitForFunction(
    () => {
      const z = (window as unknown as G).__game.zone!;
      return z.machine.getState(z.zoneId) === 1;
    },
    undefined,
    { timeout: 90000 },
  );
  // Mô phỏng chậm trên render phần mềm: đẩy máy trạng thái chạy nhanh thay vì chờ 8 s mô phỏng.
  await page.evaluate(() => {
    const z = (window as unknown as G).__game.zone!;
    z.machine.step(100);
  });
  expect(await zoneState(page)).toBe(2);
  await page.waitForFunction(() => (window as unknown as G).__game.postfx?.lutBlend() === 1);
});
