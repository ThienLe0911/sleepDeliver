import { expect, test } from '@playwright/test';

interface Dapple {
  visible: boolean;
  shades: number;
  shafts: number;
}
interface Probe {
  __game?: { visuals?: { debug(): { dapple: Dapple } } };
}

test('F28-TC-04 bóng tán và cột nắng theo cờ Ánh sáng', async ({ page }) => {
  const read = async (fx: string): Promise<Dapple> => {
    await page.goto(`/?room=r1_sanh_ve&newgame=1&audio=0&autofx=0${fx}`);
    await page.locator('#start-overlay').click();
    await page.waitForFunction(
      () => (window as unknown as Probe).__game?.visuals !== undefined,
      undefined,
      { timeout: 60000 },
    );
    await page.waitForTimeout(1500);
    return page.evaluate(() => (window as unknown as Probe).__game!.visuals!.debug().dapple);
  };
  test.setTimeout(120000);
  const on = await read('');
  expect(on).toMatchObject({ visible: true, shades: 2 });
  expect(on.shafts).toBeGreaterThan(0);
  expect(await read('&fx=-lighting')).toMatchObject({ visible: false, shafts: 0 });
});
