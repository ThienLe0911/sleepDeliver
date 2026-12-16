import { describe, expect, it } from 'vitest';
import plainJson from '../../../data/rooms/f01b_test_room.json';
import combatJson from '../../../data/combat/combat_tuning.json';
import swarmJson from '../../../data/enemies/ticket_swarm.json';
import { EventBus } from '../../../src/autoload/event_bus';
import { CombatWorld } from '../../../src/combat/combat_world';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import { loadCombatTuning } from '../../../src/data_types/combat_tuning';
import { loadRoom } from '../../../src/data_types/room';
import type { SwarmBehavior } from '../../../src/enemies/behaviors/ticket_swarm';
import { createEnemy } from '../../../src/enemies/enemy_registry';
import { COMBAT, DT, rig, settle } from '../player/fixtures';

const MAX_TICKS = 1800;

function scene() {
  const r = rig({ combat: true, x: 1000 });
  settle(r);
  const swarm = createEnemy('s1', 'ticket_swarm', 1300, 1000);
  const world = new CombatWorld(r.p, [swarm], COMBAT, new FeedbackDirector(new EventBus()));
  const parried: string[] = [];
  world.onParried = (t) => parried.push(t.id);
  return { r, swarm, world, parried };
}

describe('Bầy vé trong CombatWorld (F4c T3)', () => {
  it('F4C-TC-07 mỗi đợt cắt trừ 1 máu; dữ liệu thật có pulseIntervalS > invulnerableAfterHitS', () => {
    const real = loadCombatTuning(combatJson);
    expect(swarmJson.params.pulseIntervalS).toBeGreaterThan(real.invulnerableAfterHitS);
    const s = scene();
    for (let i = 0; i < MAX_TICKS && s.r.p.health!.current === COMBAT.maxHealth; i++) {
      s.world.step(DT);
    }
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth - 1);
  });

  it('F4C-TC-07 guard đúng lúc ở đợt cắt ⇒ parry, bầy choáng', () => {
    const s = scene();
    const b = s.swarm.behavior as SwarmBehavior;
    const warnTicks = Math.round(s.swarm.data.params['pulseWarnS']! / DT);
    let inWarn = 0;
    for (let i = 0; i < MAX_TICKS && s.parried.length === 0; i++) {
      if (b.phaseName === 'warn') {
        inWarn += 1;
        if (inWarn >= warnTicks - 3) s.r.input.setKey('KeyK', true);
      }
      s.world.step(DT);
    }
    expect(s.parried).toEqual(['s1']);
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth);
    expect(s.swarm.staggerLeftS).toBeGreaterThan(0);
  });

  it('F4C-TC-08 phòng thử có swarm_1 tạo được', () => {
    const room = loadRoom(plainJson, 'f01b_test_room.json');
    const sw = room.enemies.find((e) => e.id === 'swarm_1');
    expect(sw?.kind).toBe('ticket_swarm');
    expect(createEnemy(sw!.id, sw!.kind, sw!.x, sw!.y).data.id).toBe('ticket_swarm');
  });
});
