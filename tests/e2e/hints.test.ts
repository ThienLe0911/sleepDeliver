import { expect, test, type Page } from '@playwright/test';

const TIMEOUT_MS = 60000;
const URL =
  '/?room=r1_sanh_ve&newgame=1&audio=0&autofx=0&fx=-bloom,-vignette,-lut,-chromatic,-grain,-lighting';

interface Probe {
  __game?: {
    story: { current: { key: string } | null; step: (...a: unknown[]) => void } | null;
    sprites: {
      effects: { scene: { registry: { get(k: string): { hint: string; alpha: number } | null } } };
    };
  };
}

async function boot(page: Page): Promise<void> {
  await page.goto(URL);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as Probe).__game?.story?.current != null,
    undefined,
    { timeout: TIMEOUT_MS },
  );
}

const current = (page: Page): Promise<string | null> =>
  page.evaluate(() => (window as unknown as Probe).__game!.story!.current?.key ?? null);
const hint = (page: Page): Promise<string | undefined> =>
  page.evaluate(
    () => (window as unknown as Probe).__game!.sprites.effects.scene.registry.get('hudStory')?.hint,
  );

/** Tua lời dẫn một phút tại chỗ Lam đứng, vì render phần mềm chạy chậm. */
const waitAMinute = (page: Page): Promise<void> =>
  page.evaluate(() => {
    const story = (window as unknown as Probe).__game!.story!;
    const b = (window as unknown as { __player: { body: { x: number; y: number } } }).__player.body;
    for (let i = 0; i < 3600; i++) story.step(1 / 60, b.x, false, { y: b.y, asleep: false });
  });

test('F39-TC-07 lời dẫn ở lại khi đứng yên, có dòng nhắc, bấm E thì tắt', async ({ page }) => {
  test.setTimeout(120000);
  await boot(page);
  await waitAMinute(page);
  expect(await current(page)).toBe('story.r1_sanh_ve.1');
  await expect.poll(() => hint(page)).toBe('E: đã đọc');
  await page.keyboard.down('KeyE');
  await expect.poll(() => current(page), { timeout: TIMEOUT_MS }).toBeNull();
  await page.keyboard.up('KeyE');
});

test.describe('cảm ứng', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } });
  test('F39-TC-08 dòng nhắc theo nút cảm ứng', async ({ page }) => {
    test.setTimeout(120000);
    await boot(page);
    await expect.poll(() => hint(page)).toBe('✋ Đã đọc');
  });
});
