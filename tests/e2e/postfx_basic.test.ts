import { expect, test, type Page } from '@playwright/test';

// F2B-TC-03..07: grain, vignette và chromatic aberration thật trên cảnh thử `?scene=postfx_test`.
const TEST_TIMEOUT_MS = 120000;
const SETTLE_MS = 300;
const CHANNELS = 4;
const SCENE_W = 1920;
const GREY = 0x808080;
const WHITE = 0xffffff;

interface Tuning {
  grainAmplitude: number;
  vignetteStrength: number;
  vignetteRadius: number;
  chromaticAberrationPx: number;
}
interface FxTest {
  setBackground(hex: number): void;
  setLine(x: number | null): void;
  setTuning(patch: Partial<Tuning>): void;
  setEnabled(name: string, on: boolean): void;
  setTick(tick: number): void;
  active(): string[];
  pixels(x: number, y: number, w: number, h: number): Promise<number[]>;
}

const boot = async (page: Page): Promise<void> => {
  test.setTimeout(TEST_TIMEOUT_MS);
  await page.goto('/?scene=postfx_test');
  await page.locator('#start-overlay').click();
  await page.waitForFunction(() => (window as unknown as { __postfxTest?: unknown }).__postfxTest);
};

/** Chạy một đoạn mã với `fx`, chờ vài khung, rồi đọc điểm ảnh của ô. */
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

const channel = (px: number[], c: number): number[] => {
  const out: number[] = [];
  for (let i = c; i < px.length; i += CHANNELS) out.push(px[i]!);
  return out;
};
const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length;
const std = (v: number[]): number => {
  const m = mean(v);
  return Math.sqrt(mean(v.map((x) => (x - m) ** 2)));
};
/** Trọng tâm của một kênh dọc theo dải 1 điểm ảnh cao. */
const centroid = (px: number[], c: number, x0: number): number => {
  const v = channel(px, c);
  const total = v.reduce((a, b) => a + b, 0);
  return v.reduce((a, b, i) => a + b * (x0 + i + 0.5), 0) / total;
};

test.describe('F2B-TC-03..07 grain, vignette, chromatic aberration', () => {
  test('F2B-TC-03/04 grain: trung bình không đổi, độ lệch chuẩn đúng biên độ, tất định theo tick', async ({
    page,
  }) => {
    await boot(page);
    const area: [number, number, number, number] = [500, 500, 64, 64];
    const setup = `fx.setBackground(${GREY}); fx.setEnabled('grain', true); fx.setTuning({grainAmplitude: 0.04});`;
    const a = await shoot(page, `${setup} fx.setTick(10);`, area);
    const g = channel(a, 1);
    expect(Math.abs(mean(g) - 128)).toBeLessThanOrEqual(1);
    const want = 0.04 * 255;
    expect(std(g)).toBeGreaterThan(want * 0.8);
    expect(std(g)).toBeLessThan(want * 1.2);

    const same = await shoot(page, 'fx.setTick(10);', area);
    expect(same).toEqual(a);
    const other = await shoot(page, 'fx.setTick(20);', area);
    expect(other).not.toEqual(a);

    // TC-04: biên độ 0 thì không đổi gì
    const flat = await shoot(page, 'fx.setTuning({grainAmplitude: 0}); fx.setTick(30);', area);
    expect(new Set(channel(flat, 0))).toEqual(new Set([128]));
  });

  test('F2B-TC-05 vignette: tâm không đổi, góc tối đúng vignetteStrength, bán kính đổi chỗ bắt đầu tối', async ({
    page,
  }) => {
    await boot(page);
    const strength = 0.45;
    const setup = `fx.setBackground(${WHITE}); fx.setEnabled('vignette', true); fx.setTuning({vignetteStrength: ${strength}});`;
    const center = await shoot(page, setup, [954, 534, 12, 12]);
    expect(mean(channel(center, 0))).toBeGreaterThanOrEqual(254);
    const corner = await shoot(page, '', [0, 0, 4, 4]);
    const darker = (255 - mean(channel(corner, 0))) / 255;
    expect(Math.abs(darker - strength)).toBeLessThanOrEqual(strength * 0.05);

    const probe: [number, number, number, number] = [1500, 534, 8, 8];
    const wide = await shoot(page, '', probe);
    expect(mean(channel(wide, 0))).toBeGreaterThanOrEqual(254);
    const tight = await shoot(page, 'fx.setTuning({vignetteRadius: 0.2});', probe);
    expect(mean(channel(tight, 0))).toBeLessThan(250);
  });

  test('F2B-TC-06/07 chromatic aberration: lệch đỏ–lam đạt px ở mép, bằng 0 ở tâm', async ({
    page,
  }) => {
    await boot(page);
    const px = 3;
    const edgeX = 1900;
    const x0 = edgeX - 20;
    const setup = `fx.setBackground(0x000000); fx.setTuning({chromaticAberrationPx: ${px}});`;
    // đối chứng: chưa bật filter thì hai kênh trùng nhau
    const off = await shoot(page, `${setup} fx.setLine(${edgeX});`, [x0, 540, 40, 1]);
    expect(Math.abs(centroid(off, 2, x0) - centroid(off, 0, x0))).toBeLessThan(0.05);

    const on = await shoot(page, "fx.setEnabled('chromaticAberration', true);", [x0, 540, 40, 1]);
    const factor = ((edgeX + 1) / SCENE_W - 0.5) * 2;
    const shift = centroid(on, 2, x0) - centroid(on, 0, x0);
    expect(Math.abs(shift - px * factor)).toBeLessThanOrEqual(0.5);

    // TC-07: đường kẻ ở giữa màn hình
    const mid = 960 - 1;
    const mx0 = mid - 20;
    const centerShot = await shoot(page, `fx.setLine(${mid});`, [mx0, 540, 40, 1]);
    expect(Math.abs(centroid(centerShot, 2, mx0) - centroid(centerShot, 0, mx0))).toBeLessThan(0.5);
  });
});
