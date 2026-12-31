import { expect, test, type Page } from '@playwright/test';

interface Probe {
  __player: {
    body: { x: number; y: number };
    combat: { attacks: { reachPx: number; damage: number }[] };
    health: { max: number; grantInvulnerable(s: number): void };
    isSitting: boolean;
    sittingAt: { id: string; x: number; y: number } | null;
    input: { setKey(code: string, on: boolean): void };
    machine: { transitionTo(state: string): void };
  };
  __game: {
    growth: { growth: { gainDust(n: number): void } };
    save: {
      state: {
        charms: Set<string>;
        equipped: Set<string>;
        forge: { blade: number };
        dreamDust: number;
      };
    };
  };
}

/** Hậu kỳ và ánh sáng có ca riêng; tắt ở đây vì CI vẽ bằng CPU, khung chậm làm mô phỏng chậm theo. */
const QUIET = 'audio=0&autofx=0&fx=-lut,-grain,-vignette,-chromaticAberration,-bloom,-lighting';
const TIMEOUT_MS = 90000;
const CAMP = { id: 'bench_1', x: 6900, y: 2370 };

async function start(page: Page, query: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`/?intro=0&${QUIET}${query}`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { growth?: unknown } }).__game?.growth !== undefined,
    undefined,
    { timeout: TIMEOUT_MS },
  );
  return errors;
}

const reach = (page: Page): Promise<number> =>
  page.evaluate(() => (window as unknown as Probe).__player.combat.attacks[0]!.reachPx);

test('F26-TC-08 nhặt bùa trong hốc lá, tháo rồi gắn lại từ menu tạm dừng', async ({ page }) => {
  test.setTimeout(240000);
  const errors = await start(page, '&newgame=1&room=r1_sanh_ve');
  const plain = await reach(page);
  await page.evaluate(() => {
    const p = (window as unknown as Probe).__player;
    p.health.grantInvulnerable(99);
    p.body.x = 300;
    p.body.y = 1930;
  });
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.save.state.equipped.has('charm_reach'),
    undefined,
    { timeout: TIMEOUT_MS },
  );
  const worn = await reach(page);
  expect(worn).toBeGreaterThan(plain);

  await page.keyboard.down('Escape');
  await expect(page.locator('#pause-menu')).toBeVisible({ timeout: TIMEOUT_MS });
  await page.keyboard.up('Escape');
  await page.locator('.pause-journal').click();
  await expect(page.locator('#journal')).toBeVisible();
  await expect(page.locator('#pause-menu')).toBeHidden();
  // Không ngồi trại thì không rèn được.
  await expect(page.locator('[data-key=forge_blade]')).toBeDisabled();
  await expect(page.locator('[data-key=charm_moon]')).toBeDisabled();
  await page.locator('[data-key=charm_reach]').click();
  expect(await reach(page)).toBe(plain);
  await page.locator('[data-key=charm_reach]').click();
  expect(await reach(page)).toBe(worn);
  await page.locator('[data-key=close]').click();
  await expect(page.locator('#journal')).toBeHidden();
  expect(errors).toEqual([]);
});

test('F26-TC-08 ngồi trại: được tặng Mèo Ngủ, rèn kiếm, tải lại vẫn còn', async ({ page }) => {
  test.setTimeout(300000);
  const errors = await start(page, '&newgame=1&room=r3_hanh_lang_cho');
  await page.evaluate((camp) => {
    const w = window as unknown as Probe;
    w.__game.growth.growth.gainDust(40);
    w.__player.body.x = camp.x;
    w.__player.body.y = camp.y;
    w.__player.sittingAt = camp;
    w.__player.machine.transitionTo('sit_bench');
  }, CAMP);
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.save.state.charms.has('charm_nap'),
    undefined,
    { timeout: TIMEOUT_MS },
  );
  await page.keyboard.down('KeyJ');
  await expect(page.locator('#journal')).toBeVisible({ timeout: TIMEOUT_MS });
  await page.keyboard.up('KeyJ');
  await page.locator('[data-key=forge_blade]').click();
  await expect(page.locator('.journal-purse')).toHaveText('5');
  const after = await page.evaluate(
    () => (window as unknown as Probe).__player.combat.attacks[2]!.damage,
  );
  expect(after).toBe(3);

  await page.goto('about:blank');
  errors.push(...(await start(page, '')));
  const kept = await page.evaluate(() => {
    const w = window as unknown as Probe;
    const s = w.__game.save.state;
    return [s.forge.blade, s.dreamDust, [...s.equipped], w.__player.combat.attacks[2]!.damage];
  });
  expect(kept).toEqual([1, 5, ['charm_nap'], 3]);
  expect(errors).toEqual([]);
});
