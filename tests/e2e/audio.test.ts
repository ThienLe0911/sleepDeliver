import { expect, test, type Page } from '@playwright/test';

interface Backend {
  state: string;
  originS: number;
  notesScheduled: number;
  now(): number;
  log: { kind: string; atS: number; name: string; gain: number }[];
}
type G = { __game: { audio?: Backend; save?: unknown } };

async function boot(page: Page, query: string): Promise<void> {
  await page.goto(`/?room=plain&newgame=1${query}`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(() => (window as unknown as G).__game?.save !== undefined);
}

test('F6B-TC-08 spike: AudioContext chạy, có nốt, mọi lệnh đúng mốc phách', async ({ page }) => {
  test.setTimeout(90000);
  await page.addInitScript(() => {
    (window as unknown as { __ctxCount: number }).__ctxCount = 0;
    const Orig = window.AudioContext;
    window.AudioContext = class extends Orig {
      constructor(o?: AudioContextOptions) {
        super(o);
        (window as unknown as { __ctxCount: number }).__ctxCount += 1;
      }
    };
  });
  await boot(page, '');
  await page.waitForFunction(() => (window as unknown as G).__game.audio !== undefined);
  await page.waitForFunction(
    () => {
      const a = (window as unknown as G).__game.audio!;
      return a.state === 'running' && a.notesScheduled > 0;
    },
    undefined,
    { timeout: 20000 },
  );
  // Ngồi ghế: lớp đổi, mọi lệnh phải rơi đúng lưới phách.
  await page.evaluate(() => {
    const p = (window as unknown as { __player: { body: { x: number; y: number } } }).__player;
    p.body.x = 460;
    p.body.y = 1270;
  });
  await page.waitForTimeout(500);
  await page.keyboard.press('KeyE');
  await page.waitForFunction(
    () =>
      (window as unknown as G).__game.audio!.log.some(
        (c) => c.kind === 'master' && c.gain < 0.25 && c.atS > 0,
      ),
    undefined,
    { timeout: 20000 },
  );
  const res = await page.evaluate(() => {
    const a = (window as unknown as G).__game.audio!;
    return {
      origin: a.originS,
      log: a.log.filter((c) => c.atS > a.originS + 0.01),
      n: a.notesScheduled,
    };
  });
  const beat = 60 / 76;
  expect(res.n).toBeGreaterThan(0);
  expect(res.log.length).toBeGreaterThan(0);
  for (const c of res.log) {
    const k = (c.atS - res.origin) / beat;
    expect(Math.abs(k - Math.round(k)) * beat).toBeLessThan(0.001);
  }
});

test('F6B-TC-09 ?audio=0 không có nhạc (không tạo bộ phát nốt)', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { __ctxCount: number }).__ctxCount = 0;
    const Orig = window.AudioContext;
    window.AudioContext = class extends Orig {
      constructor(o?: AudioContextOptions) {
        super(o);
        (window as unknown as { __ctxCount: number }).__ctxCount += 1;
      }
    };
    // Phaser tự tạo một AudioContext riêng; chỉ đếm nốt do nhạc của game lên lịch.
    const proto = AudioContext.prototype;
    const orig = proto.createOscillator;
    (window as unknown as { __osc: number }).__osc = 0;
    proto.createOscillator = function (this: AudioContext) {
      (window as unknown as { __osc: number }).__osc += 1;
      return orig.call(this);
    };
  });
  await boot(page, '&audio=0');
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as unknown as { __osc: number }).__osc)).toBe(0);
  expect(await page.evaluate(() => (window as unknown as G).__game.audio)).toBeUndefined();
});
