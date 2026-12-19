import { expect, test, type Page } from '@playwright/test';

interface Probe {
  __player: { stateName: string };
  __game: {
    pause: {
      controller: { paused: boolean };
      settings: { data: { keyBindings: Record<string, string> } };
    };
  };
}

async function boot(page: Page): Promise<void> {
  await page.goto('/?room=plain&newgame=1');
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { pause?: unknown } }).__game?.pause !== undefined,
  );
}

const paused = (page: Page): Promise<boolean> =>
  page.evaluate(() => (window as unknown as Probe).__game.pause.controller.paused);

async function openMenu(page: Page): Promise<void> {
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.pause.controller.paused,
    undefined,
    { timeout: 30000 },
  );
}

const isAttack = (page: Page): Promise<boolean> =>
  page.evaluate(() => (window as unknown as Probe).__player.stateName.startsWith('attack'));

/** Giữ phím một lúc và báo có vào trạng thái đánh hay không (máy CI chậm nên chờ rộng). */
async function pressAndSeeAttack(page: Page, code: string, expectAttack: boolean): Promise<void> {
  await page.keyboard.down(code);
  if (expectAttack) {
    await page.waitForFunction(
      () => (window as unknown as Probe).__player.stateName.startsWith('attack'),
      undefined,
      { timeout: 30000 },
    );
  } else {
    await page.waitForTimeout(2000);
    expect(await isAttack(page)).toBe(false);
  }
  await page.keyboard.up(code);
  await page.waitForFunction(
    () => !(window as unknown as Probe).__player.stateName.startsWith('attack'),
    undefined,
    { timeout: 60000 },
  );
}

test('F13-TC-08 đổi Đánh sang N: áp dụng tức thì, lưu qua tải lại, đặt lại về J; Esc chỉ hủy', async ({
  page,
}) => {
  test.setTimeout(240000);
  await boot(page);
  await openMenu(page);
  await expect(page.locator('#pause-menu button.pause-key')).toHaveCount(10);

  // Esc khi đang bắt phím: chỉ hủy, menu vẫn mở và game vẫn tạm dừng (AC9).
  await page.locator('#pause-menu button[data-action=attack]').click();
  await expect(page.locator('#pause-menu button[data-action=attack]')).toHaveText(/…/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#pause-menu button[data-action=attack]')).toHaveText('J');
  await expect(page.locator('#pause-menu')).toBeVisible();
  expect(await paused(page)).toBe(true);

  // Phím cấm bị từ chối (F5 không làm tải lại trang).
  await page.locator('#pause-menu button[data-action=attack]').click();
  await page.keyboard.press('F5');
  await expect(page.locator('#pause-menu .pause-key-message')).toBeVisible();
  await expect(page.locator('#pause-menu button[data-action=attack]')).toHaveText('J');

  // Đổi sang N.
  await page.locator('#pause-menu button[data-action=attack]').click();
  await page.keyboard.press('KeyN');
  await expect(page.locator('#pause-menu button[data-action=attack]')).toHaveText('N');
  expect(
    await page.evaluate(
      () => (window as unknown as Probe).__game.pause.settings.data.keyBindings['attack'],
    ),
  ).toBe('KeyN');

  // Đóng menu: N vung đòn, J thì không.
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => !(window as unknown as Probe).__game.pause.controller.paused,
    undefined,
    { timeout: 30000 },
  );
  await pressAndSeeAttack(page, 'KeyN', true);
  await pressAndSeeAttack(page, 'KeyJ', false);

  // Tải lại: vẫn giữ N; đặt lại về J.
  await page.goto('/?room=plain');
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { pause?: unknown } }).__game?.pause !== undefined,
  );
  await openMenu(page);
  await expect(page.locator('#pause-menu button[data-action=attack]')).toHaveText('N');
  await page.locator('#pause-menu button.pause-keys-reset').click();
  await expect(page.locator('#pause-menu button[data-action=attack]')).toHaveText('J');
});
