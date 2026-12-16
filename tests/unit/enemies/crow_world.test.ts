import { describe, expect, it } from 'vitest';
import plainJson from '../../../data/rooms/f01b_test_room.json';
import { EventBus } from '../../../src/autoload/event_bus';
import { CombatWorld } from '../../../src/combat/combat_world';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import { loadRoom } from '../../../src/data_types/room';
import type { CrowBehavior } from '../../../src/enemies/behaviors/crow';
import { createEnemy } from '../../../src/enemies/enemy_registry';
import { Flock } from '../../../src/enemies/flock';
import { COMBAT, DT, rig, settle } from '../player/fixtures';

const MAX_TICKS = 2400;
const GUARD_DISTANCE_PX = 260;

function scene() {
  const r = rig({ combat: true, x: 1000 });
  settle(r);
  const crow = createEnemy('c1', 'crow', 1000, 600, new Flock());
  const world = new CombatWorld(r.p, [crow], COMBAT, new FeedbackDirector(new EventBus()));
  const parried: string[] = [];
  world.onParried = (t) => parried.push(t.id);
  return { r, crow, world, parried };
}

describe('Quạ trong CombatWorld (F4b T3)', () => {
  it('F4B-TC-09 cú lao trúng Lam đang đứng yên: mất máu', () => {
    const s = scene();
    for (let i = 0; i < MAX_TICKS && s.r.p.health!.current === COMBAT.maxHealth; i++) {
      s.world.step(DT);
    }
    expect(s.r.p.health!.current).toBeLessThan(COMBAT.maxHealth);
    expect(s.r.p.stateName).toBe('hurt');
  });

  it('F4B-TC-09 Lam guard đúng lúc: parry, quạ choáng, không mất máu', () => {
    const s = scene();
    const b = s.crow.behavior as CrowBehavior;
    for (let i = 0; i < MAX_TICKS && s.parried.length === 0; i++) {
      // Lam phản xạ: giơ ô khi quạ đang lao và còn cách chừng một phần mười giây.
      const near = Math.hypot(s.crow.body.x - s.r.p.body.x, s.crow.body.y - s.r.p.body.y);
      if (b.phaseName === 'dive' && near <= GUARD_DISTANCE_PX) s.r.input.setKey('KeyK', true);
      s.world.step(DT);
    }
    expect(s.parried).toEqual(['c1']);
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth);
    expect(s.crow.staggerLeftS).toBeGreaterThan(0);
  });

  it('F4B-TC-10 phòng thử có đàn crows_1 gồm 3 quạ tạo được', () => {
    const room = loadRoom(plainJson, 'f01b_test_room.json');
    const flock = room.enemies.filter((e) => e.flock === 'crows_1');
    expect(flock).toHaveLength(3);
    const f = new Flock();
    for (const e of flock) expect(createEnemy(e.id, e.kind, e.x, e.y, f).data.id).toBe('crow');
  });
});
