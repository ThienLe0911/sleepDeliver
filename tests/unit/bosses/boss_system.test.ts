import { describe, expect, it } from 'vitest';
import bossJson from '../../../data/bosses/ticket_inspector.json';
import { Boss } from '../../../src/bosses/boss';
import { BossClock } from '../../../src/bosses/boss_clock';
import type { AttackExecutor, BossContext } from '../../../src/bosses/boss_context';
import type { BossHazard } from '../../../src/bosses/boss_hazard';
import { BossRunner } from '../../../src/bosses/boss_runner';
import { TicketPunchRingExecutor } from '../../../src/bosses/ticket_punch_ring';
import type { PlayerView } from '../../../src/combat/combat_target';
import {
  loadBossData,
  validateBossData,
  type RingPatternData,
} from '../../../src/data_types/boss_data';

const DT = 1 / 60;
const data = loadBossData(bossJson, 'ticket_inspector.json');
const GROUND = 1270;

describe('BossData (F7A T1)', () => {
  it('F7A-TC-01 dữ liệu thật hợp lệ', () => {
    expect(validateBossData(data)).toEqual([]);
  });
  const clone = () => structuredClone(data);
  it('F7A-TC-01 pattern lạ trong timeline', () => {
    const d = clone();
    d.phases[0]!.timeline.push('khong_co');
    expect(validateBossData(d).join(' ')).toContain('phases[0].timeline');
  });
  it('F7A-TC-01 ngưỡng pha không giảm dần', () => {
    const d = clone();
    d.phases[1]!.enterAtHealthFraction = 1;
    expect(validateBossData(d).join(' ')).toContain('phases[1].enterAtHealthFraction');
  });
  it('F7A-TC-01 timeline rỗng, số âm', () => {
    const d = clone();
    d.phases[0]!.timeline = [];
    d.maxHealth = 0;
    d.secondS = -1;
    const e = validateBossData(d).join(' ');
    expect(e).toContain('timeline');
    expect(e).toContain('maxHealth');
    expect(e).toContain('secondS');
  });
  it('F7A-TC-01 thiếu trường bị từ chối kèm tên', () => {
    const { introShot: _i, ...rest } = bossJson;
    expect(() => loadBossData(rest, 'x.json')).toThrow(/introShot/);
  });
  it('F7A-TC-01 pattern type lạ bị từ chối', () => {
    const raw = structuredClone(bossJson) as unknown as {
      patterns: Record<string, { type: string }>;
    };
    raw.patterns['rest_short']!.type = 'bay';
    expect(() => loadBossData(raw, 'x.json')).toThrow(/type/);
  });
});

describe('BossClock (F7A T2)', () => {
  it('F7A-TC-02 600 tick = 10 nhịp, justTicked đúng tick, không trôi', () => {
    const c = new BossClock(1);
    const ticks: number[] = [];
    for (let i = 1; i <= 600; i++) {
      c.step(DT);
      if (c.justTicked) ticks.push(i);
    }
    expect(c.tickIndex).toBe(10);
    expect(ticks).toEqual([60, 120, 180, 240, 300, 360, 420, 480, 540, 600]);
  });
  it('F7A-TC-02 frozen dừng đếm, reset về 0', () => {
    const c = new BossClock(1);
    for (let i = 0; i < 90; i++) c.step(DT);
    c.frozen = true;
    for (let i = 0; i < 90; i++) c.step(DT);
    expect(c.tickIndex).toBe(1);
    c.reset();
    expect(c.tickIndex).toBe(0);
    expect(c.frozen).toBe(false);
  });
});

const PLAYER: PlayerView = { x: 700, y: GROUND, facing: 1, w: 64, h: 160, onFloor: true };

function harness(secondS = 1) {
  const clock = new BossClock(secondS);
  const hazards: BossHazard[] = [];
  const player = { ...PLAYER };
  const boss = new Boss(data, 2600, GROUND);
  const ctx: BossContext = {
    boss: boss.body,
    player,
    clock,
    groundY: GROUND,
    train: null,
    spawn: (h) => hazards.push(h),
    clearHazards: () => {
      for (const h of hazards) h.expire();
    },
  };
  const tick = (ex: AttackExecutor | BossRunner, n = 1): void => {
    for (let i = 0; i < n; i++) {
      clock.step(DT);
      ex.step(DT, ctx);
    }
  };
  return { clock, hazards, player, boss, ctx, tick };
}

const RING = data.patterns['ring_three'] as RingPatternData;

describe('TicketPunchRingExecutor (F7A T3)', () => {
  it('F7A-TC-03 vòng chỉ báo rồi gây hại đúng nhịp, trong activeS', () => {
    const h = harness();
    const ex = new TicketPunchRingExecutor(RING, 'ticket_inspector');
    ex.start(h.ctx);
    h.tick(ex, 59);
    expect(h.hazards).toHaveLength(0); // chờ nhịp đầu
    h.tick(ex, 1); // nhịp 1: tạo vòng 0
    expect(h.hazards).toHaveLength(1);
    expect(h.hazards[0]!.telegraphing).toBe(true);
    expect(h.hazards[0]!.hitbox).toBeNull();
    h.tick(ex, 59);
    expect(h.hazards[0]!.hitbox).toBeNull();
    h.tick(ex, 1); // nhịp 2: vòng 0 gây hại, tạo vòng 1
    expect(h.hazards[0]!.hitbox).not.toBeNull();
    expect(h.hazards).toHaveLength(2);
    expect(h.hazards[1]!.hitbox).toBeNull();
    h.tick(ex, Math.round(RING.activeS / DT) + 2);
    expect(h.hazards[0]!.expired).toBe(true);
    expect(h.hazards[0]!.hitbox).toBeNull();
  });

  it('F7A-TC-03 đủ ringCount vòng rồi finished, không sinh thêm', () => {
    const h = harness();
    const ex = new TicketPunchRingExecutor(RING, 'ticket_inspector');
    ex.start(h.ctx);
    h.tick(ex, 60 * (RING.ringCount + RING.telegraphTicks + 1));
    expect(h.hazards).toHaveLength(RING.ringCount);
    expect(ex.finished).toBe(true);
  });

  it('F7A-TC-04 vòng khóa x của Lam lúc tạo, không đuổi theo', () => {
    const h = harness();
    const ex = new TicketPunchRingExecutor(RING, 'ticket_inspector');
    ex.start(h.ctx);
    h.tick(ex, 60);
    const x0 = h.hazards[0]!.body.x;
    expect(x0).toBe(700);
    h.player.x = 1500;
    h.tick(ex, 60);
    expect(h.hazards[0]!.body.x).toBe(x0);
    expect(h.hazards[1]!.body.x).toBe(1500);
  });

  it('F7A-TC-03 abort dọn vòng và kết thúc', () => {
    const h = harness();
    const ex = new TicketPunchRingExecutor(RING, 'ticket_inspector');
    ex.start(h.ctx);
    h.tick(ex, 120);
    ex.abort(h.ctx);
    expect(h.hazards.every((x) => x.expired)).toBe(true);
    expect(ex.finished).toBe(true);
  });
});

class InstantExecutor implements AttackExecutor {
  finished = false;
  start(): void {}
  step(): void {
    this.finished = true;
  }
  abort(): void {}
}

describe('BossRunner (F7A T4)', () => {
  it('F7A-TC-05 timeline tuần tự và lặp', () => {
    const h = harness();
    const started: string[] = [];
    const runner = new BossRunner(data, h.boss, (p) => {
      started.push(
        p.type === 'rest' ? 'rest' : p.type === 'ticketPunchRing' ? `ring${p.ringCount}` : 'wave',
      );
      return new InstantExecutor();
    });
    h.tick(runner, 6);
    expect(started).toEqual(['ring3', 'rest', 'ring5', 'rest', 'ring3', 'rest']);
  });

  it('F7A-TC-06 qua ngưỡng pha 2: abort, dọn hazard, onPhaseChanged đúng một lần', () => {
    const h = harness();
    const runner = new BossRunner(data, h.boss);
    const phases: string[] = [];
    runner.onPhaseChanged = (id) => phases.push(id);
    h.tick(runner, 130); // đang trong đòn vòng
    expect(h.hazards.length).toBeGreaterThan(0);
    h.boss.health.damage(h.boss.health.max / 2, 1, 0);
    h.tick(runner, 5);
    expect(phases).toEqual(['phase2']);
    expect(h.hazards.every((x) => x.expired)).toBe(true);
    expect(runner.phaseId).toBe('phase2');
    h.tick(runner, 300);
    expect(phases).toEqual(['phase2']);
  });

  it('F7A-TC-06 hết máu: onDefeated một lần, dọn hazard, dừng', () => {
    const h = harness();
    const runner = new BossRunner(data, h.boss);
    let defeated = 0;
    runner.onDefeated = () => (defeated += 1);
    h.tick(runner, 130);
    h.boss.health.damage(999, 1, 0);
    h.tick(runner, 10);
    expect(defeated).toBe(1);
    expect(runner.defeated).toBe(true);
    expect(h.hazards.every((x) => x.expired)).toBe(true);
  });
});

describe('Boss (F7A T4)', () => {
  it('F7A-TC-07 chỉ nhận đòn khi vulnerable; không bị đẩy lùi', () => {
    const b = new Boss(data, 2600, GROUND);
    const info = {
      damage: 1,
      knockbackPxS: 999,
      hitStopS: 0,
      shakeStrength: 0,
      parryable: false,
      grantsOil: true,
      ownerId: 'lam',
      faction: 'player' as const,
      swingId: 1,
    };
    expect(b.hurtbox).toBeNull();
    expect(b.takeHit(info, 1)).toBe(0);
    b.vulnerable = true;
    expect(b.hurtbox).not.toBeNull();
    expect(b.takeHit(info, 1)).toBe(1);
    expect(b.body.x).toBe(2600);
    expect(b.health.current).toBe(data.maxHealth - 1);
  });

  it('F7A-TC-07 restore hồi đầy máu, trừ khi đã thua', () => {
    const b = new Boss(data, 2600, GROUND);
    b.vulnerable = true;
    b.health.damage(5, 1, 0);
    b.restore();
    expect(b.health.current).toBe(data.maxHealth);
    expect(b.vulnerable).toBe(false);
    b.defeated = true;
    b.health.damage(5, 1, 0);
    b.restore();
    expect(b.health.current).toBe(data.maxHealth - 5);
  });
});
