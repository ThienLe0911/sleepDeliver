import { describe, expect, it } from 'vitest';
import plainJson from '../../../data/rooms/f01b_test_room.json';
import { EventBus } from '../../../src/autoload/event_bus';
import { CombatWorld } from '../../../src/combat/combat_world';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import { loadRoom } from '../../../src/data_types/room';
import { createEnemy } from '../../../src/enemies/enemy_registry';
import { COMBAT, DT, rig, settle } from '../player/fixtures';

const MAX_TICKS = 1800;
const GAP_PX = 400;

/** Lam ở trái hành khách; mặc định Lam quay lưng (nhìn sang trái, facing = −1). */
function scene(facing: 1 | -1) {
  const r = rig({ combat: true, x: 1000 });
  settle(r);
  r.p.facing = facing;
  const pass = createEnemy('p1', 'passenger', 1000 + GAP_PX, 1000);
  const world = new CombatWorld(r.p, [pass], COMBAT, new FeedbackDirector(new EventBus()));
  return { r, pass, world };
}

describe('Hành khách trong CombatWorld (F4d T3)', () => {
  it('F4D-TC-08 Lam quay lưng: hành khách tiến sát và đánh trúng, mất 2 máu', () => {
    const s = scene(-1);
    // Giữ Lam quay lưng: nhấn trái rất nhẹ không dịch chuyển, nên chỉ giữ facing mỗi tick.
    for (let i = 0; i < MAX_TICKS && s.r.p.health!.current === COMBAT.maxHealth; i++) {
      s.r.p.facing = -1;
      s.world.step(DT);
    }
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth - 2);
  });

  it('F4D-TC-08 Lam nhìn nó: không bao giờ bị đánh', () => {
    const s = scene(1);
    for (let i = 0; i < MAX_TICKS; i++) {
      s.r.p.facing = 1;
      s.world.step(DT);
    }
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth);
    expect(s.pass.body.x).toBe(1000 + GAP_PX);
  });

  it('F4D-TC-09 phòng thử có passenger_1 tạo được', () => {
    const room = loadRoom(plainJson, 'f01b_test_room.json');
    const p = room.enemies.find((e) => e.id === 'passenger_1');
    expect(p?.kind).toBe('passenger');
    expect(createEnemy(p!.id, p!.kind, p!.x, p!.y).data.id).toBe('passenger');
  });
});
