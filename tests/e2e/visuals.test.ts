import { expect, test, type Page } from '@playwright/test';

interface LayerDebug {
  id: string;
  depth: number;
  blurLevel: number;
  blurred: boolean;
  objectDepth: number;
  tilePositionX: number;
}
interface VisualsDebug {
  flags: { parallaxBlur: boolean; lighting: boolean; rain: boolean };
  layers: LayerDebug[];
  lightingOn: boolean;
  rainVisible: boolean;
  rainDrops: number;
  visibleLights: number;
}
type Rgb = [number, number, number];
const POST_FX_OFF = ['-lut', '-grain', '-vignette', '-chromaticAberration', '-bloom'];

const boot = async (page: Page, fx = ''): Promise<void> => {
  test.setTimeout(TEST_TIMEOUT_MS);
  // Hậu kỳ (F2b) tắt hết: các ca F2a đo ánh sáng và lớp nền thô, không qua LUT/grain/vignette.
  const fxList = [fx, ...POST_FX_OFF].filter((t) => t !== '').join(',');
  await page.goto(`/?room=f02a&fx=${fxList}&autofx=0`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { visuals?: unknown } }).__game?.visuals !== undefined,
  );
  await page.waitForFunction(
    () =>
      Math.abs((window as unknown as { __game: { rig: { zoom: number } } }).__game.rig.zoom - 0.8) <
      0.01,
    undefined,
    { timeout: 100000 },
  );
  await page.waitForTimeout(500); // chờ vài frame để đèn và mưa vẽ xong
};

const debug = (page: Page): Promise<VisualsDebug> =>
  page.evaluate(() =>
    (
      window as unknown as { __game: { visuals: { debug(): VisualsDebug } } }
    ).__game.visuals.debug(),
  );

/** Trung bình RGB của một ô chữ nhật cho trước theo tọa độ thế giới. */
const avg = (page: Page, wx: number, wy: number, w: number, h: number): Promise<Rgb> =>
  page.evaluate(
    async ([x, y, bw, bh]) => {
      const v = (
        window as unknown as {
          __game: {
            visuals: {
              toCanvas(x: number, y: number): { x: number; y: number };
              avg(x: number, y: number, w: number, h: number): Promise<Rgb>;
            };
          };
        }
      ).__game.visuals;
      const c = v.toCanvas(x as number, y as number);
      return v.avg(Math.round(c.x), Math.round(c.y), bw as number, bh as number);
    },
    [wx, wy, w, h],
  );
const sum = (c: Rgb): number => c[0] + c[1] + c[2];

const TEST_TIMEOUT_MS = 240000; // render phần mềm chậm: khoảng 3–5 khung/giây, có ca khởi động hai lần
const NEAR_X = 270; // gần đèn lồng của Lam (Lam ở x = 200, đèn lệch +40)
const FAR_X = 1100; // xa mọi đèn
const FLOOR_FLAT_Y = 1335; // dưới dải dây điện tiền cảnh để không bị nhiễu
const FLOOR_BEVEL_Y = 1271;

test('F2A-TC-19 bảy lớp đúng thứ tự, blur đúng lớp', async ({ page }) => {
  await boot(page);
  const d = await debug(page);
  expect(d.layers.map((l) => l.depth)).toEqual([-5, -4, -3, -2, -1, 0, 1]);
  const depths = d.layers.map((l) => l.objectDepth);
  expect([...depths].sort((a, b) => a - b)).toEqual(depths);
  for (const l of d.layers) {
    expect(l.blurred, l.id).toBe(l.blurLevel > 0);
  }
  expect(
    d.layers.filter((l) => l.depth === 0 || l.depth === -1).every((l) => l.blurLevel === 0),
  ).toBe(true);
  await page.screenshot({ path: 'test-results/f2a-room.png' });
});

test('F2A-TC-20 ?fx=-parallaxBlur bỏ mọi blur, vị trí lớp không đổi', async ({ page }) => {
  await boot(page);
  const on = await debug(page);
  await boot(page, '-parallaxBlur');
  const off = await debug(page);
  expect(off.flags.parallaxBlur).toBe(false);
  expect(off.layers.every((l) => !l.blurred)).toBe(true);
  const a = on.layers.find((l) => l.id === 'near_trees')!;
  const b = off.layers.find((l) => l.id === 'near_trees')!;
  expect(Math.abs(a.tilePositionX - b.tilePositionX)).toBeLessThan(1);
});

test('F2A-TC-21 đèn lồng sáng sàn gần hơn sàn xa, mép vát khác mặt phẳng', async ({ page }) => {
  await boot(page);
  const d = await debug(page);
  expect(d.lightingOn).toBe(true);
  const near = sum(await avg(page, NEAR_X, FLOOR_FLAT_Y, 60, 10));
  const far = sum(await avg(page, FAR_X, FLOOR_FLAT_Y, 60, 10));
  expect(near).toBeGreaterThan(far * 1.15);
  const bevel = sum(await avg(page, NEAR_X, FLOOR_BEVEL_Y, 60, 3));
  expect(Math.abs(bevel - near)).toBeGreaterThan(8); // normal map làm mép vát sáng khác
  await page.screenshot({ path: 'test-results/f2a-lit.png' });
});

test('F2A-TC-22 ?fx=-lighting tắt đèn, sàn gần và xa như nhau', async ({ page }) => {
  await boot(page, '-lighting');
  const d = await debug(page);
  expect(d.lightingOn).toBe(false);
  expect(d.visibleLights).toBe(0);
  const near = sum(await avg(page, NEAR_X, FLOOR_FLAT_Y, 60, 10));
  const far = sum(await avg(page, FAR_X, FLOOR_FLAT_Y, 60, 10));
  expect(Math.abs(near - far)).toBeLessThan(25);
});

test('F2A-TC-23 ?fx=-rain ẩn mưa, mô phỏng Lam và camera không đổi', async ({ page }) => {
  const probe = (): { x: number; y: number; zoom: number } => {
    const w = window as unknown as {
      __player: { body: { x: number; y: number } };
      __game: { rig: { zoom: number } };
    };
    return { x: w.__player.body.x, y: w.__player.body.y, zoom: w.__game.rig.zoom };
  };
  await boot(page);
  const on = await debug(page);
  const simOn = await page.evaluate(probe);
  expect(on.rainVisible).toBe(true);
  expect(on.rainDrops).toBeGreaterThan(0);
  await boot(page, '-rain');
  const off = await debug(page);
  const simOff = await page.evaluate(probe);
  expect(off.rainVisible).toBe(false);
  expect(simOff.x).toBeCloseTo(simOn.x, 3);
  expect(simOff.y).toBeCloseTo(simOn.y, 3);
  expect(simOff.zoom).toBeCloseTo(simOn.zoom, 2);
});
