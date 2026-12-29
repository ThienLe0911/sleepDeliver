import type { Page } from '@playwright/test';

type View = { x: number; y: number; facing: 1 | -1; w: number; h: number; onFloor: boolean };
type G = {
  __game: {
    boss?: {
      fight: { state: string; step(deltaS: number, player: View): void };
      boss: { depth: string };
    };
  };
  __player: { body: { x: number; y: number; w: number; h: number } };
};

/** Trần an toàn: hơn mọi cú máy cộng lượt lặn đầu tiên. */
const MAX_TICKS = 60 * 60;

/**
 * Chờ game tự mở trận, rồi chạy nhanh mô phỏng trận qua cú máy giới thiệu.
 * CI vẽ bằng CPU chỉ vài hình mỗi giây, mỗi hình một tick: chờ hết 300 tick của cú máy
 * mất từ 100 giây tới hơn 180 giây tùy máy. Cú máy có ca kiểm riêng trong Vitest.
 * `surfaced`: chạy tiếp tới khi trùm lặn đã nổi hẳn.
 */
export async function skipToFight(page: Page, surfaced = false): Promise<void> {
  await page.waitForFunction(
    () => ((window as unknown as G).__game.boss?.fight.state ?? 'waiting') !== 'waiting',
    undefined,
    { timeout: 90000 },
  );
  const state = await page.evaluate(
    ([max, up]) => {
      const w = window as unknown as G;
      const { fight, boss } = w.__game.boss!;
      const { x, y, w: width, h } = w.__player.body;
      const ready = (): boolean => fight.state === 'fighting' && (!up || boss.depth === 'up');
      for (let i = 0; i < max && !ready(); i++)
        fight.step(1 / 60, { x, y, facing: 1, w: width, h, onFloor: true });
      return [fight.state, boss.depth];
    },
    [MAX_TICKS, surfaced] as const,
  );
  if (state[0] !== 'fighting' || (surfaced && state[1] !== 'up'))
    throw new Error(`trận chưa sẵn sàng: ${state.join(', ')}`);
}
