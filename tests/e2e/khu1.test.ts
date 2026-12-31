import { expect, test, type Page } from '@playwright/test';

interface Probe {
  __player: {
    body: { x: number; y: number };
    stateName: string;
    machine: { transitionTo(name: string): void };
  };
  __game: {
    world: {
      roomId: string;
      session: {
        state: {
          lettersCollected: Set<string>;
          abilities: Set<string>;
          lastBenchId: string | null;
        };
      };
      traveling(): boolean;
    };
    audio?: { originS: number; now(): number };
    boss?: { fight: { state: string } };
    letters?: { reading: { letterId: string } | null };
  };
}

const FLOOR = 1270;

async function boot(page: Page, query: string, art = false): Promise<void> {
  // Phòng hình khối (`plain=1`) chạy nhanh trên CI render phần mềm; `art` thử đường vẽ đầy đủ.
  await page.goto(`/?intro=0&${query}${art ? '' : '&plain=1'}`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as { __game?: { world?: unknown } }).__game?.world !== undefined,
    undefined,
    { timeout: 60000 },
  );
}

const room = (page: Page): Promise<string> =>
  page.evaluate(() => (window as unknown as Probe).__game.world.roomId);

const teleport = (page: Page, x: number, y = FLOOR): Promise<void> =>
  page.evaluate(
    ([px, py]) => {
      const p = (window as unknown as Probe).__player;
      p.body.x = px as number;
      p.body.y = py as number;
    },
    [x, y],
  );

async function waitRoom(page: Page, id: string): Promise<void> {
  await page.waitForFunction(
    (want) => {
      const w = (window as unknown as Probe).__game?.world;
      return w !== undefined && w.roomId === want && !w.traveling();
    },
    id,
    { timeout: 90000 },
  );
}

test('F10A-TC-07 ?room=<id>, ?entry=<id> và vào game không tham số', async ({ page }) => {
  test.setTimeout(120000);
  await boot(page, 'newgame=1&audio=0');
  expect(await room(page)).toBe('r1_sanh_ve');
  await boot(page, 'room=r3_hanh_lang_cho&entry=from_next&audio=0');
  expect(await room(page)).toBe('r3_hanh_lang_cho');
  expect(await page.evaluate(() => (window as unknown as Probe).__player.body.x)).toBeGreaterThan(
    6000,
  );
});

test('F10A-TC-08 qua cửa sang phòng kề và quay lại; trạng thái phiên giữ, không ghi đĩa', async ({
  page,
}) => {
  test.setTimeout(240000);
  await boot(page, 'newgame=1&audio=0');
  await page.evaluate(() => {
    const s = (window as unknown as Probe).__game.world.session.state;
    s.lettersCollected.add('letter_grandma');
    s.abilities.add('ability_mist_step');
  });
  await teleport(page, 6310, 2370); // cửa phải của R1 (x 6260..6360)
  await waitRoom(page, 'r2_san_ga_mot');
  expect(await page.evaluate(() => (window as unknown as Probe).__player.body.x)).toBeLessThan(400);
  await teleport(page, 90, 2370); // cửa trái của R2
  await waitRoom(page, 'r1_sanh_ve');
  expect(await page.evaluate(() => (window as unknown as Probe).__player.body.x)).toBeGreaterThan(
    4000,
  );
  const kept = await page.evaluate(() => {
    const s = (window as unknown as Probe).__game.world.session.state;
    return [s.lettersCollected.has('letter_grandma'), s.abilities.has('ability_mist_step')];
  });
  expect(kept).toEqual([true, true]);
  expect(await page.evaluate(() => window.localStorage.getItem('sleepdeliver.save.0'))).toBeNull();
});

test('F10A-TC-06 nhạc liền: cùng AudioContext, đồng hồ nhịp không đặt lại sau khi đổi phòng', async ({
  page,
}) => {
  test.setTimeout(240000);
  await boot(page, 'newgame=1');
  const before = await page.evaluate(() => {
    const a = (window as unknown as Probe).__game.audio;
    return a ? { origin: a.originS, now: a.now() } : null;
  });
  expect(before).not.toBeNull();
  await teleport(page, 6310, 2370);
  await waitRoom(page, 'r2_san_ga_mot');
  const after = await page.evaluate(() => {
    const a = (window as unknown as Probe).__game.audio!;
    return { origin: a.originS, now: a.now() };
  });
  expect(after.origin).toBe(before!.origin);
  expect(after.now).toBeGreaterThan(before!.now);
});

test('F10A-TC-05 ngồi ghế phòng R3 rồi tải lại vào R3; chết ở R2 hồi sinh ở ghế R3', async ({
  page,
}) => {
  test.setTimeout(300000);
  await boot(page, 'room=r3_hanh_lang_cho&newgame=1&audio=0');
  await teleport(page, 6960, 2370);
  await page.waitForTimeout(500);
  await page.keyboard.press('KeyE');
  await page.waitForFunction(
    () => (window as unknown as Probe).__player.stateName === 'sit_bench',
    undefined,
    { timeout: 60000 },
  );
  expect(
    JSON.parse((await page.evaluate(() => window.localStorage.getItem('sleepdeliver.save.0')))!)
      .lastBenchId,
  ).toBe('bench_1');
  await page.goto('/?audio=0&plain=1');
  await page.locator('#start-overlay').click();
  await waitRoom(page, 'r3_hanh_lang_cho');
  await page.keyboard.press('KeyD'); // đứng dậy
  await teleport(page, 90, 2370); // cửa trái R3 → R2
  await waitRoom(page, 'r2_san_ga_mot');
  await page.evaluate(() => (window as unknown as Probe).__player.machine.transitionTo('dead'));
  await waitRoom(page, 'r3_hanh_lang_cho');
  expect(
    Math.abs((await page.evaluate(() => (window as unknown as Probe).__player.body.x)) - 6900),
  ).toBeLessThan(80);
});

test('F10B-TC-05 không đổi phòng khi boss đang diễn ra; thư bí mật nhặt được ở R4', async ({
  page,
}) => {
  test.setTimeout(300000);
  await boot(page, 'room=f07_boss_arena&newgame=1&audio=0');
  await teleport(page, 1800);
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.boss?.fight.state !== 'waiting',
    undefined,
    { timeout: 60000 },
  );
  await teleport(page, 90);
  await page.waitForTimeout(2500);
  expect(await room(page)).toBe('f07_boss_arena');

  await boot(page, 'room=r4_ham_nuoc&entry=from_prev&newgame=1&audio=0');
  await teleport(page, 2770, 1660);
  await page.waitForFunction(
    () => (window as unknown as Probe).__game.letters?.reading?.letterId === 'letter_umbrella',
    undefined,
    { timeout: 60000 },
  );
});

test('F10B-TC-03 mọi phòng Khu 1 dựng được với hình ảnh đầy đủ (không lỗi)', async ({ page }) => {
  test.setTimeout(300000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const id of [
    'r1_sanh_ve',
    'r2_san_ga_mot',
    'r3_hanh_lang_cho',
    'r4_ham_nuoc',
    'r5_cau_vuot',
    'r6_tien_sanh_soat_ve',
    'f07_boss_arena',
  ]) {
    await boot(page, `room=${id}&newgame=1&audio=0`, true);
    await page.waitForFunction(
      () => (window as unknown as { __game?: { visuals?: unknown } }).__game?.visuals !== undefined,
      undefined,
      { timeout: 120000 },
    );
    expect(await room(page)).toBe(id);
  }
  expect(errors).toEqual([]);
});

test('F19-TC-08 qua cửa ở phòng nghệ thuật (hậu kỳ bật) không lỗi và dựng được phòng kề', async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await boot(page, 'newgame=1&audio=0&autofx=0', true);
  await teleport(page, 6310, 2370);
  await waitRoom(page, 'r2_san_ga_mot');
  await teleport(page, 90, 2370);
  await waitRoom(page, 'r1_sanh_ve');
  expect(errors).toEqual([]);
});

test('F20-TC-06 Lam, quái và Bơ vẽ bằng hình mới; hình chữ nhật cũ ẩn; trúng đòn đổi màu', async ({
  page,
}) => {
  test.setTimeout(240000);
  await boot(page, 'newgame=1&audio=0&autofx=0&room=r2_san_ga_mot');
  const probe = (): Promise<{ lam: number; bo: number; enemies: number[]; hidden: boolean }> =>
    page.evaluate(() => {
      const f = (
        window as unknown as {
          __game: {
            figures: {
              lam: { polyCount: number };
              bo: { polyCount: number };
              enemies: { polyCount: number }[];
              legacyHidden(): boolean;
            };
          };
        }
      ).__game.figures;
      return {
        lam: f.lam.polyCount,
        bo: f.bo.polyCount,
        enemies: f.enemies.map((e) => e.polyCount),
        hidden: f.legacyHidden(),
      };
    });
  await page.waitForFunction(
    () =>
      (window as unknown as { __game: { figures?: { lam: { polyCount: number } } } }).__game
        .figures!.lam.polyCount > 0,
    undefined,
    { timeout: 90000 },
  );
  const s = await probe();
  expect(s.lam).toBeGreaterThan(5);
  expect(s.bo).toBeGreaterThan(3);
  expect(s.enemies.length).toBeGreaterThan(0);
  expect(s.enemies.every((n) => n > 3)).toBe(true);
  expect(s.hidden).toBe(true);
  // nháy khi trúng đòn: màu hình Lam đổi (lớp phủ đỏ "hurt_wash" xuất hiện)
  const colorsBefore = await page.evaluate(
    () =>
      (window as unknown as { __game: { figures: { lam: { lastColors: number[] } } } }).__game
        .figures.lam.lastColors.length,
  );
  await page.evaluate(() => {
    (window as unknown as Probe).__player.machine.transitionTo('hurt');
  });
  await page.waitForFunction(
    (n) =>
      (window as unknown as { __game: { figures: { lam: { lastColors: number[] } } } }).__game
        .figures.lam.lastColors.length > (n as number),
    colorsBefore,
    { timeout: 60000 },
  );
});
