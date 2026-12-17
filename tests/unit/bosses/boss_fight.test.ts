import { describe, expect, it } from 'vitest';
import bossJson from '../../../data/bosses/ticket_inspector.json';
import shotsJson from '../../../data/camera/cinematic_shots.json';
import { EventBus } from '../../../src/autoload/event_bus';
import { Boss } from '../../../src/bosses/boss';
import { BossFight } from '../../../src/bosses/boss_fight';
import { CinematicDirector } from '../../../src/camera/cinematic_director';
import { CombatWorld } from '../../../src/combat/combat_world';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import type { CombatTarget } from '../../../src/combat/combat_target';
import { loadBossData } from '../../../src/data_types/boss_data';
import { loadShots } from '../../../src/data_types/cinematic_shots';
import { COMBAT, DT, FLOOR_Y, rig, settle } from '../player/fixtures';

const data = loadBossData(bossJson, 'ticket_inspector.json');
const shot = loadShots(shotsJson)['ticket_inspector_intro']!;

function scene(playerX = 300) {
  const r = rig({ combat: true, x: playerX });
  settle(r);
  const bus = new EventBus();
  const log: string[] = [];
  bus.on('letterboxRequested', (on) => log.push(`letterbox:${on}`));
  bus.on('cinematicRequested', (id) => log.push(`cinematic:${id}`));
  const boss = new Boss(data, 1100, FLOOR_Y);
  const world = new CombatWorld(r.p, [boss], COMBAT, new FeedbackDirector(bus));
  let locked = false;
  const fight = new BossFight({
    data,
    boss,
    shot,
    director: new CinematicDirector(),
    bus,
    world,
    lockInput: (on) => {
      locked = on;
      r.input.setLocked(on);
    },
    trigger: { x: 600, y: 0, w: 400, h: 2000 },
    groundY: FLOOR_Y,
  });
  const fightingLog: boolean[] = [];
  fight.onFightingChanged = (on) => fightingLog.push(on);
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
  return { r, bus, log, boss, world, fight, tick, fightingLog, isLocked: () => locked };
}

describe('BossFight (F7A T6)', () => {
  it('F7A-TC-10 chờ tới khi Lam vào vùng; intro khóa input, letterbox, rồi đánh', () => {
    const s = scene();
    s.tick(60);
    expect(s.fight.state).toBe('waiting');
    expect(s.boss.hurtbox).toBeNull();
    s.r.p.body.x = 700;
    s.tick(1);
    expect(s.fight.state).toBe('intro');
    expect(s.log).toEqual(['letterbox:true', 'cinematic:ticket_inspector_intro']);
    expect(s.isLocked()).toBe(true);
    expect(s.fight.cameraPose()).not.toBeNull();
    s.tick(60 * 5 + 5);
    expect(s.fight.state).toBe('fighting');
    expect(s.log.at(-1)).toBe('letterbox:false');
    expect(s.isLocked()).toBe(false);
    expect(s.fight.cameraPose()).toBeNull();
    expect(s.boss.hurtbox).not.toBeNull();
    expect(s.fightingLog).toEqual([true]);
  });

  it('F7A-TC-10 chết giữa trận: boss đầy máu, hazard dọn, về chờ; intro không phát lại', () => {
    const s = scene();
    s.r.p.body.x = 700;
    s.tick(60 * 6);
    expect(s.fight.state).toBe('fighting');
    s.boss.health.damage(7, 1, 0);
    s.tick(60 * 3);
    expect(s.fight.hazards.length).toBeGreaterThan(0);
    s.r.p.respawn();
    expect(s.fight.state).toBe('waiting');
    expect(s.boss.health.current).toBe(data.maxHealth);
    expect(s.fight.hazards).toHaveLength(0);
    expect(s.boss.hurtbox).toBeNull();
    expect(s.fightingLog).toEqual([true, false]);
    s.r.p.body.x = 700;
    s.tick(2);
    expect(s.fight.state).toBe('fighting'); // bỏ qua intro
    expect(s.log.filter((l) => l === 'cinematic:ticket_inspector_intro')).toHaveLength(1);
  });

  it('F7A-TC-10 chết trong lúc intro: nhả khóa, tắt letterbox, intro phát lại lần sau', () => {
    const s = scene();
    s.r.p.body.x = 700;
    s.tick(60);
    expect(s.fight.state).toBe('intro');
    s.r.p.respawn();
    expect(s.fight.state).toBe('waiting');
    expect(s.isLocked()).toBe(false);
    expect(s.log.at(-1)).toBe('letterbox:false');
    s.r.p.body.x = 700;
    s.tick(2);
    expect(s.fight.state).toBe('intro');
  });

  it('F7A-TC-07 vòng trúng Lam làm Lam mất máu; hazard là mục tiêu của CombatWorld', () => {
    const s = scene();
    s.r.p.body.x = 700;
    s.tick(60 * 5 + 5);
    const hp = s.r.p.health!.current;
    // đứng yên: nhịp 1 tạo vòng, nhịp 2 vòng gây hại ngay chỗ Lam
    s.tick(60 * 3);
    expect(s.r.p.health!.current).toBeLessThan(hp);
  });

  it('F7A-TC-07 Lam đánh trúng boss thì boss mất máu qua CombatWorld', () => {
    const s = scene();
    s.r.p.body.x = 700;
    s.tick(60 * 5 + 5);
    s.r.p.body.x = s.boss.body.x - s.boss.body.w / 2 - s.r.p.body.w / 2 - 20;
    s.r.p.facing = 1;
    s.r.p.body.y = FLOOR_Y;
    s.r.hold('KeyJ');
    s.tick(2);
    s.r.release('KeyJ');
    s.tick(40);
    expect(s.boss.health.current).toBeLessThan(data.maxHealth);
  });

  it('F7A-TC-10 boss hết máu: defeated, dọn hazard, clock dừng, onDefeated một lần', () => {
    const s = scene();
    let n = 0;
    s.fight.onDefeated = () => (n += 1);
    s.r.p.body.x = 700;
    s.tick(60 * 8);
    s.boss.health.damage(999, 1, 0);
    s.tick(5);
    expect(s.fight.state).toBe('defeated');
    expect(n).toBe(1);
    expect(s.fight.clock.frozen).toBe(true);
    expect(s.fight.hazards).toHaveLength(0);
    expect(s.boss.hurtbox).toBeNull();
    s.r.p.respawn();
    expect(s.fight.state).toBe('defeated');
    expect(s.boss.health.isDead).toBe(true);
  });
});
