import { expect, test, type Page } from '@playwright/test';
import { lutData } from '../../tools/make_placeholder_luts.mjs';
import { applyLut, blendLut, type Lut, type Rgb } from '../../src/visuals/lut';

// F2B-TC-12/13/14: shader LUT khớp hàm CPU `applyLut`/`blendLut`, trên nền phẳng của `?room=plain&postfx=1`.
const TOLERANCE = 3;
const PATCH = { x: 200, y: 200, w: 16, h: 16 };
const TEST_TIMEOUT_MS = 120000;

const lutOf = (name: 'restless' | 'asleep'): Lut => ({ data: lutData(name) });

interface Fx {
  setLutBlend(t: number): void;
  setEnabled(name: string, on: boolean): void;
  active(): string[];
  lutBlend(): number;
  avg(x: number, y: number, w: number, h: number): Promise<Rgb>;
}

// Chỉ đo LUT: tắt grain, vignette, chromatic aberration và bloom.
const OTHERS_OFF = ['-grain', '-vignette', '-chromaticAberration', '-bloom'];

const boot = async (page: Page, query = '', extraOff: string[] = []): Promise<void> => {
  test.setTimeout(TEST_TIMEOUT_MS);
  await page.goto(
    `/?room=plain&postfx=1&fx=${[...OTHERS_OFF, ...extraOff].join(',')}${query}&autofx=0`,
  );
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { postfx?: unknown } }).__game?.postfx !== undefined,
  );
};

const measure = (page: Page, set: string): Promise<Rgb> =>
  page.evaluate(
    async ([code, p]) => {
      const fx = (window as unknown as { __game: { postfx: Fx } }).__game.postfx;
      new Function('fx', code as string)(fx);
      await new Promise((r) => setTimeout(r, 400));
      const r = p as typeof PATCH;
      return fx.avg(r.x, r.y, r.w, r.h);
    },
    [set, PATCH] as const,
  );

const near = (got: Rgb, want: Rgb, tol = TOLERANCE): void => {
  for (let i = 0; i < 3; i++)
    expect(Math.abs(got[i]! - want[i]!), `kênh ${i}: ${got} vs ${want}`).toBeLessThanOrEqual(tol);
};

test.describe('F2B-TC-12/13/14 LUT trên camera thật', () => {
  test('F2B-TC-12/13/14 lutBlend 0, 1, 0,5 khớp CPU; ngoài [0,1] bị kẹp', async ({ page }) => {
    await boot(page);
    expect(await page.evaluate(() => window.__game?.postfx?.active())).toEqual(['lut']);

    // Nền gốc (tắt LUT): màu phẳng của phòng không hình ảnh (đã gồm lớp tô vùng camera).
    const src = await measure(page, "fx.setEnabled('lut', false);");
    const srcRounded = src.map(Math.round) as Rgb;

    await measure(page, "fx.setEnabled('lut', true);");
    const a = lutOf('restless');
    const b = lutOf('asleep');
    near(await measure(page, 'fx.setLutBlend(0);'), applyLut(srcRounded, a));
    near(await measure(page, 'fx.setLutBlend(1);'), applyLut(srcRounded, b));
    near(await measure(page, 'fx.setLutBlend(0.5);'), applyLut(srcRounded, blendLut(a, b, 0.5)));
    // ngoài [0,1]: kẹp về 0 và 1
    near(await measure(page, 'fx.setLutBlend(-4);'), applyLut(srcRounded, a));
    near(await measure(page, 'fx.setLutBlend(9);'), applyLut(srcRounded, b));
  });

  test('F2B-TC-14 ?lut=1 đặt lutBlend khi khởi động, ?lut=5 bị kẹp', async ({ page }) => {
    await boot(page, '&lut=1');
    expect(await page.evaluate(() => window.__game?.postfx?.lutBlend())).toBe(1);
    await boot(page, '&lut=5');
    expect(await page.evaluate(() => window.__game?.postfx?.lutBlend())).toBe(1);
  });

  test('F2B-TC-01 ?fx=-lut: camera không còn filter, ảnh giống ảnh tắt LUT lúc chạy', async ({
    page,
  }) => {
    await boot(page, '', ['-lut']);
    expect(await page.evaluate(() => window.__game?.postfx?.active())).toEqual([]);
    const off = await measure(page, '');
    await boot(page);
    near(await measure(page, "fx.setEnabled('lut', false);"), off, 1);
  });
});
