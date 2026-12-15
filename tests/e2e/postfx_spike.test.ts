import { expect, test } from '@playwright/test';

// F2B-TC-30 (spike T1): filter shader tùy chỉnh, texture thứ hai (LUT) và filter có sẵn trên camera.
type Mode = 'none' | 'invert' | 'lutIdentity' | 'lutSwap' | 'vignette' | 'bloom';
type Rgb = [number, number, number];
interface PostFxSpike {
  setMode(m: Mode): void;
  avg(x: number, y: number, w: number, h: number): Promise<Rgb>;
  patches: Record<string, { x: number; y: number; w: number; h: number }>;
}

const TOLERANCE = 4;
const near = (got: Rgb, want: Rgb, tol = TOLERANCE): void => {
  for (let i = 0; i < 3; i++)
    expect(Math.abs(got[i]! - want[i]!), `kênh ${i}`).toBeLessThanOrEqual(tol);
};

test('F2B-TC-30 spike: filter tùy chỉnh, LUT là texture thứ hai, filter có sẵn', async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.goto('/?scene=postfx_spike');
  await page.locator('#start-overlay').click();
  await page.waitForFunction(() => (window as unknown as { __postfx?: unknown }).__postfx);

  const measure = async (mode: Mode, patch: string): Promise<Rgb> =>
    page.evaluate(
      async ([m, p]) => {
        const s = (window as unknown as { __postfx: PostFxSpike }).__postfx;
        s.setMode(m as Mode);
        await new Promise((r) => setTimeout(r, 500));
        const r = s.patches[p as string]!;
        return s.avg(r.x, r.y, r.w, r.h);
      },
      [mode, patch],
    );

  near(await measure('none', 'a'), [200, 60, 30]);
  near(await measure('invert', 'a'), [55, 195, 225]);
  near(await measure('invert', 'b'), [225, 135, 35]);
  // LUT định danh: màu không đổi; LUT đảo đỏ ↔ lam: màu đổi chỗ hai kênh.
  near(await measure('lutIdentity', 'a'), [200, 60, 30], 6);
  near(await measure('lutIdentity', 'b'), [30, 120, 220], 6);
  near(await measure('lutSwap', 'a'), [30, 60, 200], 6);
  near(await measure('lutSwap', 'b'), [220, 120, 30], 6);
  // Bloom giả một lượt tự viết: quanh nguồn sáng sáng hơn, vùng tối xa không đổi.
  // (nearLamp là ô đen nằm sát nguồn sáng: nền thật chỉ có đen.)
  const without = await measure('none', 'nearLamp');
  const withBloom = await measure('bloom', 'nearLamp');
  expect(without[0]).toBe(0);
  expect(withBloom[0]).toBeGreaterThan(without[0] + 10);
  near(await measure('bloom', 'farDark'), [0, 0, 0], 1);
  // Filter có sẵn: vignette tối ở góc, giữ nguyên ở tâm.
  const center = await measure('vignette', 'center');
  const corner = await measure('vignette', 'corner');
  near(center, [128, 128, 128], 6);
  expect(corner[0]).toBeLessThan(100);
});
