import { describe, expect, it } from 'vitest';
import bossJson from '../../../data/bosses/ticket_inspector.json';
import roomJson from '../../../data/rooms/f07_boss_arena.json';
import trainJson from '../../../data/bosses/train_set.json';
import shotsJson from '../../../data/camera/cinematic_shots.json';
import { EventBus } from '../../../src/autoload/event_bus';
import { Boss } from '../../../src/bosses/boss';
import { BossClock } from '../../../src/bosses/boss_clock';
import type { BossContext } from '../../../src/bosses/boss_context';
import { BossFight } from '../../../src/bosses/boss_fight';
import type { BossHazard } from '../../../src/bosses/boss_hazard';
import { ObstacleWaveExecutor } from '../../../src/bosses/obstacle_wave';
import { TrainSet } from '../../../src/bosses/train_set';
import { CinematicDirector } from '../../../src/camera/cinematic_director';
import { CombatWorld } from '../../../src/combat/combat_world';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import { bodyRect } from '../../../src/combat/hit_resolver';
import {
  loadBossData,
  validateBossData,
  type ObstacleWavePatternData,
} from '../../../src/data_types/boss_data';
import { loadShots } from '../../../src/data_types/cinematic_shots';
import { loadRoom } from '../../../src/data_types/room';
import { loadTrainSetData, validateTrainSetData } from '../../../src/data_types/train_set_data';
import { COMBAT, DT, rig, settle } from '../player/fixtures';

const trainData = loadTrainSetData(trainJson);
const data = loadBossData(bossJson, 'ticket_inspector.json');
const FLOOR = trainData.floorY;

describe('TrainSetData (F7B T1)', () => {
  it('F7B-TC-01 dữ liệu thật hợp lệ; trường sai/thiếu báo đúng tên', () => {
    expect(validateTrainSetData(trainData)).toEqual([]);
    const bad = (patch: object): string =>
      validateTrainSetData({ ...trainData, ...patch }).join(' ');
    expect(bad({ carCount: 9 })).toContain('carCount');
    expect(bad({ gapPx: 0 })).toContain('gapPx');
    expect(bad({ bossOffsetFromEndPx: 5000 })).toContain('bossOffsetFromEndPx');
    const { gapPx: _g, ...rest } = trainJson;
    expect(() => loadTrainSetData(rest)).toThrow(/gapPx/);
  });
  it('F7B-TC-01 BossData: obstacleWave sai bị báo', () => {
    const d = structuredClone(data);
    const w = d.patterns['waves_a'] as ObstacleWavePatternData;
    w.waves = [];
    w.speedPxS = 0;
    const e = validateBossData(d).join(' ');
    expect(e).toContain('waves_a.waves');
    expect(e).toContain('waves_a.speedPxS');
  });
});

describe('TrainSet (F7B T2)', () => {
  const train = new TrainSet(trainData);
  const view = (x: number, y: number, onFloor = true) => ({
    x,
    y,
    facing: 1 as const,
    w: 64,
    h: 160,
    onFloor,
  });

  it('F7B-TC-02 toa, điểm hồi, boss, khớp khối đặc của phòng', () => {
    expect(train.cars).toHaveLength(trainData.carCount);
    expect(train.respawnPoint(1)).toEqual({
      x: trainData.startX + (trainData.carWidthPx + trainData.gapPx) + trainData.carWidthPx / 2,
      y: FLOOR,
    });
    expect(train.carIndexAt(train.cars[2]!.x + 10)).toBe(2);
    expect(train.carIndexAt(train.cars[0]!.x + trainData.carWidthPx + 10)).toBe(-1);
    expect(train.bossPoint().x).toBe(train.rightX - trainData.bossOffsetFromEndPx);
    const room = loadRoom(roomJson, 'f07_boss_arena.json');
    for (const s of train.solids(80)) {
      expect(room.solids).toContainEqual(s);
    }
  });

  it('F7B-TC-03 rơi khỏi toa 2: về giữa toa 2', () => {
    const t = new TrainSet(trainData);
    const c2 = t.cars[2]!;
    expect(t.update(view(c2.x + 100, FLOOR))).toBeNull();
    expect(t.lastCarIndex).toBe(2);
    expect(t.update(view(c2.x + c2.w + 100, FLOOR + 100, false))).toBeNull(); // trong khe, chưa quá ngưỡng
    expect(t.lastCarIndex).toBe(2);
    expect(t.update(view(c2.x + c2.w + 100, FLOOR + trainData.fallBelowPx + 1, false))).toEqual(
      t.respawnPoint(2),
    );
  });
});

function fightScene(playerX: number, withTrain = true) {
  const r = rig({
    combat: true,
    x: playerX,
    y: FLOOR,
    solids: [{ x: -100000, y: FLOOR, w: 200000, h: 500 }],
  });
  settle(r);
  const bus = new EventBus();
  const log: string[] = [];
  bus.on('letterboxRequested', (on) => log.push(`letterbox:${on}`));
  const train = new TrainSet(trainData);
  const boss = new Boss(data, 2900, FLOOR);
  const world = new CombatWorld(r.p, [boss], COMBAT, new FeedbackDirector(bus));
  let locked = false;
  const falls: number[] = [];
  const fight = new BossFight({
    data,
    boss,
    shot: loadShots(shotsJson)['ticket_inspector_intro']!,
    director: new CinematicDirector(),
    bus,
    world,
    lockInput: (on) => {
      locked = on;
      r.input.setLocked(on);
    },
    trigger: { x: 1500, y: 0, w: 600, h: 2000 },
    groundY: FLOOR,
    ...(withTrain
      ? {
          train,
          placePlayer: (p: { x: number; y: number }) => {
            r.p.body.x = p.x;
            r.p.body.y = p.y;
            r.p.vx = 0;
            r.p.vy = 0;
          },
          fallPlayer: (dmg: number) => {
            falls.push(dmg);
            r.p.health!.damage(dmg, 1, 0);
          },
        }
      : {}),
  });
  const view = () => ({
    x: r.p.body.x,
    y: r.p.body.y,
    facing: r.p.facing,
    w: r.p.body.w,
    h: r.p.body.h,
    onFloor: r.p.onFloor,
  });
  const tick = (n = 1): void => {
    for (let i = 0; i < n; i++) {
      world.step(DT);
      fight.step(DT, view());
    }
  };
  return { r, log, boss, fight, train, tick, falls, isLocked: () => locked };
}

describe('Chuyển pha 2 (F7B T4)', () => {
  it('F7B-TC-07 máu ≤ 50%: letterbox, khóa, dời Lam và boss lên tàu, rồi nhả khóa', () => {
    const s = fightScene(1600);
    s.tick(60 * 6);
    expect(s.fight.state).toBe('fighting');
    s.boss.health.damage(data.maxHealth / 2, 1, 0);
    s.tick(2);
    expect(s.fight.state).toBe('transition');
    expect(s.isLocked()).toBe(true);
    expect(s.log.at(-1)).toBe('letterbox:true');
    expect(s.boss.vulnerable).toBe(false);
    expect(s.r.p.body.x).toBe(s.train.entryPoint().x);
    expect(s.boss.body.x).toBe(s.train.bossPoint().x);
    expect(s.fight.hazards).toHaveLength(0);
    s.tick(Math.ceil(trainData.transitionLockS / DT) + 2);
    expect(s.fight.state).toBe('fighting');
    expect(s.isLocked()).toBe(false);
    expect(s.log.at(-1)).toBe('letterbox:false');
    expect(s.boss.vulnerable).toBe(true);
    expect(s.fight.runner.phaseId).toBe('phase2');
  });

  it('F7B-TC-03 trên tàu: rơi xuống khe mất đúng 1 máu một lần, về toa cuối đứng', () => {
    const s = fightScene(1600);
    s.tick(60 * 6);
    s.boss.health.damage(data.maxHealth / 2, 1, 0);
    s.tick(60 * 3);
    expect(s.fight.state).toBe('fighting');
    const c1 = s.train.cars[1]!;
    s.r.p.body.x = c1.x + 200;
    s.r.p.body.y = FLOOR;
    s.tick(3);
    const hp = s.r.p.health!.current;
    s.r.p.body.x = c1.x + c1.w + 130; // giữa khe
    s.r.p.body.y = FLOOR + trainData.fallBelowPx + 50;
    s.tick(1);
    expect(s.falls).toEqual([trainData.fallDamage]);
    expect(s.r.p.health!.current).toBe(hp - 1);
    expect(s.r.p.body.x).toBe(s.train.respawnPoint(1).x);
    s.tick(5);
    expect(s.falls).toHaveLength(1);
  });

  it('F7B-TC-07 chết giữa pha 2: về chờ, boss đầy máu và về chỗ cũ, khóa nhả', () => {
    const s = fightScene(1600);
    s.tick(60 * 6);
    s.boss.health.damage(data.maxHealth / 2, 1, 0);
    s.tick(5);
    expect(s.fight.state).toBe('transition');
    s.r.p.respawn();
    expect(s.fight.state).toBe('waiting');
    expect(s.isLocked()).toBe(false);
    expect(s.boss.body.x).toBe(2900);
    expect(s.boss.health.current).toBe(data.maxHealth);
    expect(s.fight.runner.phaseId).toBe('phase1');
  });
});

describe('ObstacleWaveExecutor (F7B T3)', () => {
  const wave = data.patterns['waves_a'] as ObstacleWavePatternData;

  function waveHarness() {
    const clock = new BossClock(1);
    const hazards: BossHazard[] = [];
    const train = new TrainSet(trainData);
    const boss = { x: train.bossPoint().x, y: FLOOR, w: 120, h: 220 };
    const ctx: BossContext = {
      boss,
      player: { x: 0, y: FLOOR, facing: 1, w: 64, h: 160, onFloor: true },
      clock,
      groundY: FLOOR,
      train,
      spawn: (h) => hazards.push(h),
      clearHazards: () => hazards.forEach((h) => h.expire()),
    };
    const ex = new ObstacleWaveExecutor(wave, 'ticket_inspector');
    ex.start(ctx);
    return { ctx, ex, hazards, train };
  }

  it('F7B-TC-06 lịch sinh đúng thời điểm và thứ tự, finished khi hết', () => {
    const h = waveHarness();
    const kinds: string[] = [];
    let t = 0;
    const spawnTimes: number[] = [];
    while (!h.ex.finished && t < 60 * 60) {
      const before = h.hazards.length;
      h.ex.step(DT, h.ctx);
      t += 1;
      if (h.hazards.length > before) {
        spawnTimes.push(t * DT);
        kinds.push(h.hazards[h.hazards.length - 1]!.id.split('_')[2]!);
      }
    }
    expect(kinds).toEqual(['pole', 'pole', 'bridge']);
    expect(spawnTimes[0]!).toBeCloseTo(1.0, 1);
    expect(spawnTimes[1]!).toBeCloseTo(2.4, 1);
    expect(spawnTimes[2]!).toBeCloseTo(3.8, 1);
    expect(h.ex.finished).toBe(true);
    expect(h.hazards.every((x) => x.expired)).toBe(true);
  });

  it('F7B-TC-05 cột: nhảy qua được, đứng yên trúng; gầm cầu: đứng yên qua được, nhảy trúng', () => {
    const h = waveHarness();
    const overlaps = (kind: 'pole' | 'bridge', feetAboveFloor: number): boolean => {
      const h2 = waveHarness();
      const shape = trainData.obstacles[kind];
      const lam = bodyRect({ x: 0, y: FLOOR - feetAboveFloor, w: 64, h: 160 });
      const ob = bodyRect({
        x: 0,
        y: FLOOR - shape.bottomAboveFloorPx,
        w: shape.widthPx,
        h: shape.heightPx,
      });
      void h2;
      return (
        lam.x < ob.x + ob.w && lam.x + lam.w > ob.x && lam.y < ob.y + ob.h && lam.y + lam.h > ob.y
      );
    };
    void h;
    expect(overlaps('pole', 0)).toBe(true); // đứng yên trúng cột
    expect(overlaps('pole', 260)).toBe(false); // nhảy tới đỉnh thì qua cột
    expect(overlaps('bridge', 0)).toBe(false); // đứng yên qua gầm
    expect(overlaps('bridge', 150)).toBe(true); // nhảy thì trúng gầm cầu
  });

  it('F7B-TC-06 abort dọn chướng ngại', () => {
    const h = waveHarness();
    for (let i = 0; i < 200; i++) h.ex.step(DT, h.ctx);
    expect(h.hazards.length).toBeGreaterThan(0);
    h.ex.abort(h.ctx);
    expect(h.hazards.every((x) => x.expired)).toBe(true);
    expect(h.ex.finished).toBe(true);
  });
});
