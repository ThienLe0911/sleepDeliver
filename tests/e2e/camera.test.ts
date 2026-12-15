import { expect, test } from '@playwright/test';

interface Probe {
  zoom: number;
  ratio: number;
  bar: number;
  view: { x: number; y: number; w: number; h: number };
  bo: { x: number; y: number };
  zone: string | null;
}

const ZOOM_TOLERANCE = 0.01;
const ROOM_W = 5760;
const ROOM_H = 1350;

test('F1B-TC-28/29 camera, zoom, letterbox và Bơ ở từng vùng của phòng thử', async ({ page }) => {
  // Runner CI vẽ bằng phần mềm nên chậm hơn máy thường: mỗi lần dịch chuyển chờ camera hội tụ.
  test.setTimeout(120000);
  await page.goto('/?room=plain');
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: unknown }).__game !== undefined,
  );

  const teleport = async (x: number, zoom: number, ratio: number): Promise<Probe> => {
    await page.evaluate((px) => {
      const p = (window as unknown as { __player: { body: { x: number; y: number }; vx: number } })
        .__player;
      p.body.x = px;
      p.vx = 0;
    }, x);
    await page.waitForFunction(
      ([z, r]) => {
        const g = (
          window as unknown as { __game: { rig: { zoom: number }; letterbox: { ratio: number } } }
        ).__game;
        return (
          Math.abs(g.rig.zoom - (z as number)) < 0.01 &&
          Math.abs(g.letterbox.ratio - (r as number)) < 0.01
        );
      },
      [zoom, ratio],
      { timeout: 20000 },
    );
    return page.evaluate(() => {
      const g = (
        window as unknown as {
          __game: {
            rig: { zoom: number; view(): Probe['view']; activeZone: { id: string } | null };
            letterbox: { ratio: number; barHeightPx(): number };
            bo: { x: number; y: number };
          };
        }
      ).__game;
      return {
        zoom: g.rig.zoom,
        ratio: g.letterbox.ratio,
        bar: g.letterbox.barHeightPx(),
        view: g.rig.view(),
        bo: { x: g.bo.x, y: g.bo.y },
        zone: g.rig.activeZone?.id ?? null,
      };
    });
  };

  const inRoom = (p: Probe): void => {
    expect(p.view.x).toBeGreaterThanOrEqual(-1);
    expect(p.view.y).toBeGreaterThanOrEqual(-1);
    expect(p.view.x + p.view.w).toBeLessThanOrEqual(ROOM_W + 1);
    expect(p.view.y + p.view.h).toBeLessThanOrEqual(ROOM_H + 1);
  };

  const wide = await teleport(1000, 0.8, 0);
  expect(wide.zone).toBe('wide');
  inRoom(wide);
  await page.screenshot({ path: 'test-results/f1b-wide.png' });

  const clearing = await teleport(1400, 1.0, 0);
  expect(clearing.zone).toBe('clearing');
  inRoom(clearing);

  const cave = await teleport(2800, 1.25, 0);
  expect(cave.zone).toBe('cave');
  expect(Math.abs(cave.zoom - 1.25)).toBeLessThan(ZOOM_TOLERANCE);
  inRoom(cave);
  await page.screenshot({ path: 'test-results/f1b-cave.png' });

  const cinema = await teleport(5000, 1.0, 1);
  expect(cinema.zone).toBe('cinema');
  expect(Math.abs(cinema.bar - 128.57)).toBeLessThan(0.5);
  inRoom(cinema);
  await page.screenshot({ path: 'test-results/f1b-cinema.png' });
  expect(Number.isFinite(cinema.bo.x)).toBe(true);

  const back = await teleport(1000, 0.8, 0);
  expect(back.ratio).toBe(0);
});
