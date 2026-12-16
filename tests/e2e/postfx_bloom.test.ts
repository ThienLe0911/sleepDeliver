import { expect, test, type Page } from '@playwright/test';

// F2B-TC-15/16: bloom thật trên cảnh thử `?scene=postfx_test`: nguồn sáng nhỏ trên nền đen.
const TEST_TIMEOUT_MS = 120000;
const SETTLE_MS = 300;
const CHANNELS = 4;
const LAMP = { x: 1500, y: 300 };
const NEAR: [number, number, number, number] = [1512, 300, 8, 10];
const FAR: [number, number, number, number] = [1700, 700, 10, 10];

interface FxTest {
  setLamp(x: number | null, y?: number): void;
  setTuning(patch: { bloomStrength?: number }): void;
  setEnabled(name: string, on: boolean): void;
  pixels(x: number, y: number, w: number, h: number): Promise<number[]>;
}

const boot = async (page: Page): Promise<void> => {
  test.setTimeout(TEST_TIMEOUT_MS);
  await page.goto('/?scene=postfx_test');
  await page.locator('#start-overlay').click();
  await page.waitForFunction(() => (window as unknown as { __postfxTest?: unknown }).__postfxTest);
};

const shoot = (
  page: Page,
  code: string,
  area: [number, number, number, number],
): Promise<number[]> =>
  page.evaluate(
    async ([c, a, ms]) => {
      const fx = (window as unknown as { __postfxTest: FxTest }).__postfxTest;
      new Function('fx', c as string)(fx);
      await new Promise((r) => setTimeout(r, ms as number));
      const [x, y, w, h] = a as [number, number, number, number];
      return fx.pixels(x, y, w, h);
    },
    [code, area, SETTLE_MS] as const,
  );

const red = (px: number[]): number[] => px.filter((_, i) => i % CHANNELS === 0);
const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length;

test.describe('F2B-TC-15/16 bloom', () => {
  test('F2B-TC-15/16 sáng hơn quanh nguồn sáng, vùng tối xa không đổi, strength 0 không đổi gì', async ({
    page,
  }) => {
    await boot(page);
    const lamp = `fx.setLamp(${LAMP.x}, ${LAMP.y});`;
    const nearOff = mean(red(await shoot(page, lamp, NEAR)));
    const farOff = mean(red(await shoot(page, '', FAR)));
    expect(nearOff).toBe(0);

    const nearOn = mean(red(await shoot(page, "fx.setEnabled('bloom', true);", NEAR)));
    const farOn = mean(red(await shoot(page, '', FAR)));
    expect(nearOn).toBeGreaterThan(nearOff + 10);
    expect(farOn).toBe(farOff);

    // TC-16: strength = 0 thì ảnh không đổi
    const zero = await shoot(page, 'fx.setTuning({bloomStrength: 0});', NEAR);
    expect(mean(red(zero))).toBe(nearOff);
  });
});
