import { describe, expect, it } from 'vitest';
import trailJson from '../../../data/world/trail_tuning.json';
import doubleJumpJson from '../../../data/player/double_jump_tuning.json';
import plainJson from '../../../data/rooms/f01b_test_room.json';
import { GameState } from '../../../src/autoload/game_state';
import { Health } from '../../../src/combat/health';
import type { Solid } from '../../../src/core/physics/solid_world';
import { loadDoubleJumpTuning } from '../../../src/data_types/double_jump_tuning';
import { loadRoom } from '../../../src/data_types/room';
import { emptyTrail, type RoomTrailData } from '../../../src/data_types/room_trail';
import { migrate, SAVE_VERSION } from '../../../src/data_types/save_data';
import { loadTrailTuning } from '../../../src/data_types/trail_tuning';
import { createEnemy } from '../../../src/enemies/enemy_registry';
import { DreamSeeds, heartsFor } from '../../../src/world/dream_seeds';
import { groundAt } from '../../../src/world/ground';
import { TrailWorld } from '../../../src/world/trail_world';
import { DT, FLOOR_Y, rig, type Rig } from '../player/fixtures';

const T = loadTrailTuning(trailJson);
const ROOM_H = 2000;
const LEFT: Solid = { x: -1000, y: FLOOR_Y, w: 1500, h: 1000 };
const RIGHT: Solid = { x: 900, y: FLOOR_Y, w: 2000, h: 1000 };

function setup(
  trail: Partial<RoomTrailData>,
  opts: { x?: number; y?: number; solids?: Solid[]; wings?: boolean } = {},
): { r: Rig; t: TrailWorld; step(n?: number): void } {
  const r = rig({
    combat: true,
    solids: [...(opts.solids ?? [LEFT, RIGHT])],
    x: opts.x ?? 0,
    y: opts.y ?? FLOOR_Y,
    ...(opts.wings ? { wings: true, abilities: ['ability_firefly_wings'] } : {}),
  });
  const t = new TrailWorld({ ...emptyTrail(), ...trail }, r.p.world, T, ROOM_H, r.p);
  return {
    r,
    t,
    step(n = 1) {
      for (let i = 0; i < n; i++) {
        t.before(DT);
        r.p.step(DT);
        t.after();
      }
    },
  };
}

describe('Vật cản dọc đường (F23 AC1)', () => {
  it('F23-TC-01 bệ một chiều: nhảy xuyên từ dưới, đứng được bên trên, không chặn ngang', () => {
    const ledge: Solid = { x: -100, y: FLOOR_Y - 180, w: 200, h: 20, oneWay: true };
    const { r, step } = setup({}, { solids: [LEFT, ledge] });
    step(3);
    r.press('Space');
    step(120);
    expect(r.p.onFloor).toBe(true);
    expect(r.p.body.y).toBe(ledge.y);
    const side: Solid = { x: 100, y: FLOOR_Y - 100, w: 50, h: 20, oneWay: true };
    const walk = setup({}, { solids: [LEFT, side] });
    walk.r.hold('KeyD');
    walk.step(60);
    expect(walk.r.p.body.x).toBeGreaterThan(200);
  });

  it('F23-TC-02 đảo trôi chở Lam theo cả ngang lẫn dọc và quay lại sau một chu kỳ', () => {
    const mover = {
      id: 'm',
      w: 300,
      from: { x: 550, y: FLOOR_Y },
      to: { x: 1200, y: FLOOR_Y - 300 },
      periodS: 4,
      phase: 0,
    };
    const { r, step } = setup({ movers: [mover] }, { x: 700, solids: [LEFT] });
    step(120);
    expect(r.p.onFloor).toBe(true);
    expect(r.p.body.x).toBeCloseTo(700 + 650, 0);
    expect(r.p.body.y).toBeCloseTo(FLOOR_Y - 300, 0);
    step(120);
    expect(r.p.body.x).toBeCloseTo(700, 0);
    expect(r.p.health!.current).toBe(5);
  });

  it('F23-TC-03 bệ mục: chưa giẫm thì yên, giẫm thì sụp đúng hạn rồi mọc lại', () => {
    const c = { id: 'c', x: 550, y: FLOOR_Y, w: 220 };
    const { r, t, step } = setup({ crumbles: [c] }, { x: 0 });
    let cues = 0;
    t.onCrumble = () => (cues += 1);
    step(200);
    expect(t.crumbles[0]!.state).toBe('idle');
    r.p.body.x = 650;
    step(2);
    expect(t.crumbles[0]!.state).toBe('shaking');
    step(Math.ceil(T.crumbleShakeS / DT) + 1);
    expect(t.crumbles[0]!.state).toBe('gone');
    expect(r.p.onFloor).toBe(false);
    r.p.body.x = 0;
    r.p.body.y = FLOOR_Y;
    step(Math.ceil(T.crumbleGoneS / DT) + 1);
    expect(t.crumbles[0]!.state).toBe('idle');
    expect(cues).toBe(1);
  });

  it('F23-TC-04 nấm nảy: hất lên đúng độ cao dù không giữ phím', () => {
    const { r, t, step } = setup({ springs: [{ id: 's', x: 0, y: FLOOR_Y }] });
    let hits = 0;
    t.onSpring = () => (hits += 1);
    let top = FLOOR_Y;
    for (let i = 0; i < 60; i++) {
      step();
      top = Math.min(top, r.p.body.y);
    }
    expect(hits).toBe(1);
    expect(FLOOR_Y - top).toBeGreaterThan(T.springApexPx * 0.95);
    expect(FLOOR_Y - top).toBeLessThan(T.springApexPx * 1.02);
  });

  it('F23-TC-05 rơi hố hoặc chạm gai: mất đúng một tim, về chỗ an toàn gần nhất, không về trại', () => {
    const { r, t, step } = setup({
      thorns: [{ id: 't', rect: { x: 1500, y: FLOOR_Y - 54, w: 100, h: 54 } }],
    });
    const kinds: string[] = [];
    t.onHazard = (k) => kinds.push(k);
    r.p.body.x = 480;
    step(3);
    r.p.body.x = 700;
    step(140);
    expect(kinds).toEqual(['pit']);
    expect(r.p.health!.current).toBe(4);
    expect(r.p.body.y).toBe(FLOOR_Y);
    expect(r.p.body.x).toBeCloseTo(500 - T.safeEdgePx, 0);
    r.p.body.x = 1200;
    step(80);
    r.p.body.x = 1550;
    step(1);
    expect(kinds).toEqual(['pit', 'thorn']);
    expect(r.p.health!.current).toBe(3);
    expect(r.p.body.x).toBeCloseTo(1200, 0);
  });

  it('F23-TC-05 rơi quá sâu trong phòng leo dọc cũng tính là hố; hết tim thì chết như thường', () => {
    const deep: Solid = { x: -1000, y: FLOOR_Y + 950, w: 4000, h: 200 };
    const { r, t, step } = setup({}, { solids: [LEFT, deep] });
    let pits = 0;
    t.onHazard = () => (pits += 1);
    step(3);
    r.p.health!.current = 1;
    r.p.body.x = 700;
    for (let i = 0; i < 200 && pits === 0; i++) step();
    expect(pits).toBe(1);
    expect(r.p.stateName).toBe('dead');
  });
});

describe('Cánh Đom Đóm (F23 AC2)', () => {
  const apex = (wings: boolean, presses: number): number => {
    const { r, step } = setup({}, { wings });
    step(3);
    let top = FLOOR_Y;
    r.press('Space');
    for (let i = 0; i < 90; i++) {
      for (let k = 1; k < presses; k++) {
        if (i === 22 * k) r.release('Space');
        if (i === 22 * k + 2) r.press('Space');
      }
      step();
      top = Math.min(top, r.p.body.y);
    }
    return FLOOR_Y - top;
  };

  it('F23-TC-06 có kỹ năng thì nhảy thêm được một lần, không có thì không', () => {
    const once = apex(true, 1);
    expect(apex(false, 2)).toBeCloseTo(once, -1);
    const twice = apex(true, 2);
    expect(twice).toBeGreaterThan(once + 150);
    expect(apex(true, 3)).toBeCloseTo(twice, -1);
  });

  it('F23-TC-06 bước hụt trong coyote vẫn là nhảy thường, lượt trên không còn nguyên; chạm đất thì đầy lại', () => {
    const { r, step } = setup({}, { x: 520, wings: true });
    step(3);
    r.p.body.x = 540;
    step(2);
    r.press('Space');
    step(1);
    expect(r.p.airJumpsLeft).toBe(1);
    r.release('Space');
    step(20);
    r.press('Space');
    step(1);
    expect(r.p.airJumpsLeft).toBe(0);
    r.p.body.x = 0;
    step(120);
    expect(r.p.onFloor).toBe(true);
    expect(r.p.airJumpsLeft).toBe(1);
  });

  it('F23-TC-06 dữ liệu sai thì lỗi nêu tên trường', () => {
    expect(() => loadDoubleJumpTuning({ ...doubleJumpJson, apexHeightPx: 0 })).toThrow(
      /apexHeightPx/,
    );
    expect(() => loadTrailTuning({ ...trailJson, crumbleGoneS: 0 })).toThrow(/crumbleGoneS/);
  });
});

describe('Hạt mơ và bản lưu (F23 AC3)', () => {
  const seedsAt = (n: number): { id: string; x: number; y: number; mist: boolean }[] =>
    Array.from({ length: n }, (_, i) => ({
      id: `s${i}`,
      x: i * 1000,
      y: FLOOR_Y - 80,
      mist: false,
    }));

  it('F23-TC-07 chạm là nhặt đúng một lần; đủ mốc thì thêm một tim đầy', () => {
    const state = new GameState();
    const health = new Health(5);
    const d = new DreamSeeds(seedsAt(T.seedsPerHeart), T, state, 5, health);
    const got: boolean[] = [];
    d.onCollected = (_s, heart) => got.push(heart);
    for (let i = 0; i < T.seedsPerHeart; i++) {
      d.step({ x: i * 1000, y: FLOOR_Y, h: 160 });
      d.step({ x: i * 1000, y: FLOOR_Y, h: 160 });
    }
    expect(got).toHaveLength(T.seedsPerHeart);
    expect(got.filter((h) => h)).toHaveLength(1);
    expect(got.at(-1)).toBe(true);
    expect([health.max, health.current]).toEqual([6, 6]);
    expect(heartsFor(5, 36, 12)).toBe(8);
  });

  it('F23-TC-07 vào lại phòng: hạt đã nhặt không hiện, số tim giữ nguyên', () => {
    const state = new GameState();
    for (let i = 0; i < 12; i++) state.dreamSeeds.add(`s${i}`);
    const health = new Health(5);
    const d = new DreamSeeds(seedsAt(13), T, state, 5, health);
    expect(d.seeds.filter((s) => !s.collected)).toHaveLength(1);
    expect(health.max).toBe(6);
  });

  it('F23-TC-08 bản lưu version 1 lên version 2; đã ngồi trại thì có Cánh Đom Đóm', () => {
    const v1 = {
      version: 1,
      lastBenchId: 'bench_1',
      zones: {},
      lettersCollected: ['letter_grandma'],
      abilities: ['ability_mist_step'],
      player: { health: 5, lampOil: 10 },
    };
    const up = migrate(v1)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(up.dreamSeeds).toEqual([]);
    expect(up.abilities).toEqual(['ability_mist_step', 'ability_firefly_wings']);
    expect(migrate({ ...v1, lastBenchId: null, abilities: [] })!.abilities).toEqual([]);
    const s = new GameState();
    s.import({ ...up, dreamSeeds: ['r1_1'] });
    expect(s.export().dreamSeeds).toEqual(['r1_1']);
  });
});

describe('Dữ liệu phòng và Yêu Tinh (F23 AC6)', () => {
  it('F23-TC-11 trường sai thì lỗi nêu tên; phòng cũ không có trường mới vẫn đọc được', () => {
    expect(loadRoom(plainJson, 'r').trail).toEqual(emptyTrail());
    const bad =
      (extra: object): (() => unknown) =>
      () =>
        loadRoom({ ...plainJson, ...extra }, 'r');
    const m = { id: 'm', w: 200, from: { x: 0, y: 0 }, to: { x: 1, y: 1 }, periodS: 0 };
    expect(bad({ movers: [m] })).toThrow(/movers\[0\]\.periodS/);
    expect(bad({ crumbles: [{ id: 'c', x: 0, y: 0, w: 0 }] })).toThrow(/crumbles\[0\]\.w/);
    expect(bad({ thorns: [{ id: 't', rect: { x: 0, y: 0, w: 1 } }] })).toThrow(
      /thorns\[0\]\.rect\.h/,
    );
    const s = { id: 's', x: 0, y: 0 };
    expect(bad({ seeds: [s, s] })).toThrow(/seeds\[1\]\.id trùng/);
  });

  it('F23-TC-11 Yêu Tinh đuổi theo nhưng không bước khỏi mặt đất của nó', () => {
    const e = createEnemy('p', 'passenger', 300, FLOOR_Y);
    const g = groundAt([LEFT, RIGHT], 300, FLOOR_Y)!;
    expect(g).toBe(LEFT);
    e.ground = { min: g.x + 30, max: g.x + g.w - 30 };
    for (let i = 0; i < 900; i++) {
      e.step(DT, 1000, { x: 1000, y: FLOOR_Y, w: 64, h: 160, facing: 1 } as never);
      expect(e.body.x).toBeLessThanOrEqual(470);
    }
    expect(e.body.x).toBeGreaterThan(400);
  });
});
