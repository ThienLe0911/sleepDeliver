import { describe, expect, it } from 'vitest';
import { COMBAT, DT, FLOOR_Y, rig, settle, type Rig } from './fixtures';

const KEY = 'KeyJ';
const STARTUP_TICKS = Math.round(COMBAT.attacks[0].startupS / DT);
const ACTIVE_TICKS = Math.round(COMBAT.attacks[0].activeS / DT);
const RECOVERY_TICKS = Math.round(COMBAT.attacks[0].recoveryS / DT);

const MAX_WAIT_TICKS = 300;

/** Bước tới khi `cond` đúng; quá `MAX_WAIT_TICKS` thì ném lỗi (tránh treo test khi hành vi sai). */
function stepUntil(r: Rig, cond: () => boolean): void {
  for (let i = 0; i < MAX_WAIT_TICKS && !cond(); i++) r.step();
  if (!cond()) throw new Error('hết thời gian chờ điều kiện');
}

/** Bấm `attack` đúng một tick. */
function tap(r: Rig): void {
  r.input.setKey(KEY, true);
  r.step();
  r.input.setKey(KEY, false);
}

function start(opts: Parameters<typeof rig>[0] = {}): Rig {
  const r = rig({ combat: true, ...opts });
  settle(r);
  return r;
}

describe('combo ô giấy (F3a T3)', () => {
  it('F3A-TC-09 vào attack_1; hitbox chỉ sống đúng trong pha active, tick đầu active trúng ngay', () => {
    const r = start();
    tap(r);
    expect(r.p.stateName).toBe('attack_1');
    const seen: boolean[] = [r.p.activeHitbox !== null];
    for (let i = 1; i < STARTUP_TICKS + ACTIVE_TICKS + RECOVERY_TICKS; i++) {
      r.step();
      seen.push(r.p.activeHitbox !== null);
    }
    const expected = [
      ...Array<boolean>(STARTUP_TICKS).fill(false),
      ...Array<boolean>(ACTIVE_TICKS).fill(true),
      ...Array<boolean>(RECOVERY_TICKS).fill(false),
    ];
    expect(seen).toEqual(expected);
  });

  it('F3A-TC-09 hitbox mang thông tin đòn: phe player, damage và knockback theo bảng', () => {
    const r = start();
    tap(r);
    r.step(STARTUP_TICKS);
    const hb = r.p.activeHitbox;
    expect(hb).not.toBeNull();
    expect(hb!.info.faction).toBe('player');
    expect(hb!.info.damage).toBe(COMBAT.attacks[0].damage);
    expect(hb!.info.knockbackPxS).toBe(COMBAT.attacks[0].knockbackPxS);
    expect(hb!.rect.w).toBe(COMBAT.attacks[0].reachPx);
  });

  it('F3A-TC-10 bấm đúng nhịp trong recovery: 1 → 2 → 3, sát thương theo bảng', () => {
    const r = start();
    tap(r);
    const names: string[] = [];
    const swings = new Map<number, number>();
    for (let combo = 0; combo < COMBAT.attacks.length; combo++) {
      names.push(r.p.stateName);
      // chờ hết pha active của đòn hiện tại, ghi sát thương của lần vung
      stepUntil(r, () => r.p.activeHitbox !== null);
      while (r.p.activeHitbox !== null) {
        swings.set(r.p.activeHitbox.info.swingId, r.p.activeHitbox.info.damage);
        r.step();
      }
      if (combo < COMBAT.attacks.length - 1) tap(r); // đang ở recovery
    }
    expect(names).toEqual(['attack_1', 'attack_2', 'attack_3']);
    expect([...swings.values()]).toEqual(COMBAT.attacks.map((a) => a.damage));
  });

  it('F3A-TC-11 bấm trong active được giữ trong buffer, nối đòn 2 ngay khi vào recovery', () => {
    const r = start();
    tap(r);
    r.step(STARTUP_TICKS + 1);
    expect(r.p.activeHitbox).not.toBeNull();
    tap(r);
    expect(r.p.stateName).toBe('attack_1');
    stepUntil(r, () => r.p.activeHitbox === null);
    r.step();
    expect(r.p.stateName).toBe('attack_2');
  });

  it('F3A-TC-12 bấm muộn sau khi recovery hết: về idle rồi mới bắt đầu lại từ đòn 1', () => {
    const r = start();
    tap(r);
    r.step(STARTUP_TICKS + ACTIVE_TICKS + RECOVERY_TICKS + 3);
    expect(r.p.stateName).toBe('idle');
    tap(r);
    expect(r.p.stateName).toBe('attack_1');
  });

  it('F3A-TC-13 đòn 3 xong thì về idle, không có đòn 4 dù bấm liên tục', () => {
    const r = start();
    tap(r);
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) {
      // bấm lặp mỗi 5 tick trong khi combo
      if (i % 5 === 0) tap(r);
      else r.step();
      seen.add(r.p.stateName);
    }
    expect([...seen].filter((s) => s.startsWith('attack_')).sort()).toEqual([
      'attack_1',
      'attack_2',
      'attack_3',
    ]);
    // thả phím, chờ hết: về idle và không tự vào đòn mới
    r.step(120);
    expect(r.p.stateName).toBe('idle');
  });

  it('F3A-TC-13 bấm trong recovery đòn 3 không để lại lệnh: xong đòn 3 vẫn idle', () => {
    const r = start();
    tap(r);
    r.step(STARTUP_TICKS + ACTIVE_TICKS + 2);
    tap(r); // → đòn 2
    r.step(STARTUP_TICKS + ACTIVE_TICKS + 2);
    tap(r); // → đòn 3
    expect(r.p.stateName).toBe('attack_3');
    r.step(STARTUP_TICKS + ACTIVE_TICKS + 2);
    tap(r); // bấm trong recovery đòn 3
    r.step(RECOVERY_TICKS + 5);
    expect(r.p.stateName).toBe('idle');
  });

  it('F3A-TC-15 vào đòn khi đang nhảy/rơi; lao tới theo hướng mặt, hướng không đổi giữa đòn', () => {
    const r = rig({ combat: true, y: 700 });
    r.step(2);
    expect(r.p.onFloor).toBe(false);
    tap(r);
    expect(r.p.stateName).toBe('attack_1');
    const x0 = r.p.body.x;
    r.hold('KeyA'); // bấm ngược hướng giữa đòn
    r.step(STARTUP_TICKS + ACTIVE_TICKS - 1);
    expect(r.p.facing).toBe(1);
    const moved = r.p.body.x - x0;
    expect(moved).toBeGreaterThan(COMBAT.attacks[0].stepPxS * 0.15);
    expect(moved).toBeLessThanOrEqual(COMBAT.attacks[0].stepPxS * 0.2 + 0.001);
    expect(r.p.body.y).toBeGreaterThan(700); // trọng lực vẫn chạy
  });

  it('F3A-TC-15 đứng yên cũng lao tới; hết active thì dừng, Lam vẫn đứng trên sàn', () => {
    const r = start();
    tap(r);
    r.step(STARTUP_TICKS + ACTIVE_TICKS + RECOVERY_TICKS + 2);
    expect(r.p.body.x).toBeGreaterThan(10);
    expect(r.p.vx).toBe(0);
    expect(r.p.body.y).toBe(FLOOR_Y);
  });

  it('F3D-TC-05 lungeStopped dừng lao ngay; đòn sau lao lại', () => {
    const r = start();
    tap(r);
    r.step(STARTUP_TICKS);
    const x1 = r.p.body.x;
    r.step(1);
    expect(r.p.body.x).toBeGreaterThan(x1);
    r.p.lungeStopped = true;
    const x2 = r.p.body.x;
    r.step(ACTIVE_TICKS);
    expect(r.p.body.x).toBe(x2);
    r.step(RECOVERY_TICKS + 5);
    tap(r);
    const x3 = r.p.body.x;
    r.step(STARTUP_TICKS);
    expect(r.p.body.x).toBeGreaterThan(x3);
  });

  it('không có combat thì bấm attack không có tác dụng (F1a giữ nguyên)', () => {
    const r = rig();
    settle(r);
    tap(r);
    expect(r.p.stateName).toBe('idle');
    expect(r.p.activeHitbox).toBeNull();
  });
});
