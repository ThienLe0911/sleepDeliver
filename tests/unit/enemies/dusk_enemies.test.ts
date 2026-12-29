import { describe, expect, it } from 'vitest';
import growthJson from '../../../data/player/growth.json';
import playerJson from '../../../data/player/player_tuning.json';
import trailJson from '../../../data/world/trail_tuning.json';
import { EventBus } from '../../../src/autoload/event_bus';
import { GameState } from '../../../src/autoload/game_state';
import { CombatWorld } from '../../../src/combat/combat_world';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import { loadGrowth } from '../../../src/data_types/growth_data';
import { loadPlayerTuning } from '../../../src/data_types/player_tuning';
import { loadTrailTuning } from '../../../src/data_types/trail_tuning';
import { LeafHatBehavior } from '../../../src/enemies/behaviors/leaf_hat';
import { createEnemy } from '../../../src/enemies/enemy_registry';
import { cloneTunings } from '../../../src/growth/apply_growth';
import { CharmEffects } from '../../../src/growth/charm_effects';
import { Growth } from '../../../src/growth/growth';
import { openBox } from '../../../src/world/ground';
import { COMBAT, DT, FLOOR_Y, rig, settle } from '../player/fixtures';

const GROWTH = loadGrowth(growthJson);
const BASE = {
  combat: COMBAT,
  player: loadPlayerTuning(playerJson),
  trail: loadTrailTuning(trailJson),
};
const MIN_WARN_S = 0.45;

/** Lam ở x = 1000 với `oil` dầu; quái cách `gap`, thấp hơn chân Lam `drop`. */
function scene(kind: string, gap: number, o: { drop?: number; oil?: number } = {}) {
  const r = rig({ combat: true, x: 1000 });
  settle(r);
  r.p.oil!.gain(o.oil ?? 0);
  const foe = createEnemy('e1', kind, 1000 + gap, FLOOR_Y + (o.drop ?? 0));
  const world = new CombatWorld(r.p, [foe], COMBAT, new FeedbackDirector(new EventBus()));
  const until = (cond: () => boolean, max = 1200): number => {
    let n = 0;
    for (; n < max && !cond(); n++) world.step(DT);
    return n < max ? n : -1;
  };
  const phase = (): string => (foe.behavior as unknown as { phaseName: string }).phaseName;
  return { r, foe, world, until, phase };
}

describe('Cá Mặc Cả (F33 FR4)', () => {
  it('F33-TC-04 sủi bọt báo trước; dưới nước thì không đánh được; bay lên thì đánh được', () => {
    const s = scene('haggle_fish', 260, { drop: 60 });
    expect(s.foe.hurtbox).toBeNull();
    expect(s.until(() => s.phase() === 'bubble')).toBeGreaterThanOrEqual(0);
    expect(s.foe.hurtbox).toBeNull();
    const warn = s.until(() => s.phase() === 'leap');
    expect(warn * DT).toBeGreaterThan(MIN_WARN_S);
    s.until(() => s.foe.body.y < FLOOR_Y);
    expect(s.foe.hurtbox).not.toBeNull();
  });

  it('F33-TC-04 còn dầu thì mất dầu, hết dầu mới mất tim', () => {
    const rich = scene('haggle_fish', 260, { drop: 60, oil: 60 });
    let bites = 0;
    rich.r.p.onCue = (id) => (bites += id === 'oilBite' ? 1 : 0);
    const oil = rich.r.p.oil!.current;
    expect(rich.until(() => bites > 0)).toBeGreaterThan(0);
    expect(rich.r.p.oil!.current).toBe(oil - 25);
    expect(rich.r.p.health!.current).toBe(COMBAT.maxHealth);
    const poor = scene('haggle_fish', 260, { drop: 60 });
    poor.r.p.oil!.spend(poor.r.p.oil!.current);
    expect(poor.until(() => poor.r.p.health!.current < COMBAT.maxHealth)).toBeGreaterThan(0);
    expect(poor.r.p.health!.current).toBe(COMBAT.maxHealth - 1);
  });

  it('F33-TC-04 không phóng ra ngoài vũng nước', () => {
    const s = scene('haggle_fish', 300, { drop: 60 });
    s.foe.ground = { min: 1100, max: 1500 };
    s.until(() => s.phase() === 'leap');
    s.until(() => s.phase() === 'swim');
    expect(s.foe.body.x).toBeGreaterThanOrEqual(1100);
  });

  it('F33-TC-05 mang Vảy Mặc Cả thì cá không lấy được dầu lẫn tim', () => {
    const s = scene('haggle_fish', 260, { drop: 60, oil: 60 });
    s.r.p.fishProof = () => true;
    const oil = s.r.p.oil!.current;
    s.until(() => s.phase() === 'leap');
    s.until(() => s.phase() === 'swim');
    expect([s.r.p.oil!.current, s.r.p.health!.current]).toEqual([oil, COMBAT.maxHealth]);
  });
});

describe('Nón Lá Bay (F33 FR5)', () => {
  it('F33-TC-04 nghiêng mình báo trước, nảy trong khoảng trống, rồi chao đảo và về chỗ', () => {
    const s = scene('leaf_hat', 350, { drop: -90 });
    const box = { x0: 700, x1: 1600, y0: FLOOR_Y - 420, y1: FLOOR_Y };
    s.foe.box = box;
    const hat = s.foe.behavior as LeafHatBehavior;
    s.until(() => s.phase() === 'tilt');
    expect(s.until(() => s.phase() === 'fly') * DT).toBeGreaterThan(MIN_WARN_S);
    s.until(() => {
      const b = s.foe.body;
      expect(b.x - b.w / 2).toBeGreaterThanOrEqual(box.x0);
      expect(b.x + b.w / 2).toBeLessThanOrEqual(box.x1);
      expect(b.y).toBeLessThanOrEqual(box.y1);
      expect(b.y - b.h).toBeGreaterThanOrEqual(box.y0);
      return s.phase() === 'dizzy';
    });
    expect(hat.bounces).toBeGreaterThan(0);
    expect(s.foe.attackHitbox).toBeNull();
    expect(s.until(() => s.phase() === 'home')).toBeGreaterThan(0);
    expect(s.until(() => s.phase() === 'hover')).toBeGreaterThan(0);
    expect(s.foe.body.x).toBe(s.foe.home.x);
  });

  it('F33-TC-04 khoảng trống dừng ở tường, sàn, trần; bệ một chiều không chặn', () => {
    const box = openBox(
      [
        { x: 0, y: 500, w: 2000, h: 100 },
        { x: 1300, y: 0, w: 50, h: 600 },
        { x: 900, y: 300, w: 300, h: 20, oneWay: true },
      ],
      1000,
      400,
      600,
      300,
    );
    expect(box).toEqual({ x0: 400, x1: 1300, y0: 100, y1: 500 });
  });
});

describe('Ghe Không Người (F33 FR6)', () => {
  it('F33-TC-04 lùi lấy đà báo trước rồi đâm mất 1 tim; không ra khỏi mặt nước', () => {
    const s = scene('ghost_boat', 420);
    s.foe.ground = { min: 850, max: 1800 };
    s.until(() => s.phase() === 'paw');
    expect(s.until(() => s.phase() === 'charge') * DT).toBeGreaterThan(MIN_WARN_S);
    s.until(() => s.phase() === 'pant');
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth - 1);
    s.until(() => s.foe.body.x < 850 || s.foe.body.x > 1800, 900);
    expect(s.foe.body.x).toBeGreaterThanOrEqual(850);
    expect(s.foe.body.x).toBeLessThanOrEqual(1800);
  });
});

describe('Bùa Khu 3 (F33 FR7)', () => {
  it('F33-TC-05 Túi Bụi Mơ thêm một nửa bụi; Vảy chỉ che nước; Hạc Giấy hồi dầu', () => {
    const state = new GameState();
    const { r } = scene('leaf_hat', 5000);
    const growth = new Growth(GROWTH, state, BASE, cloneTunings(BASE));
    growth.gainDust(10);
    const plain = state.dreamDust;
    growth.acquire('charm_purse');
    expect(growth.wears('charm_purse')).toBe(true);
    growth.gainDust(10);
    expect(state.dreamDust - plain).toBe(15);

    const fx = new CharmEffects(GROWTH.effects, r.p, (id) => id === 'charm_scale');
    expect([fx.ward('water'), fx.ward('pit'), fx.fishProof]).toEqual([true, false, true]);
    const oil = r.p.oil!.current;
    fx.onSlept();
    expect(r.p.oil!.current).toBe(oil);
    r.p.oil!.spend(oil);
    new CharmEffects(GROWTH.effects, r.p, (id) => id === 'charm_crane').onSlept();
    expect(r.p.oil!.current).toBe(GROWTH.effects.craneOil);
  });
});
