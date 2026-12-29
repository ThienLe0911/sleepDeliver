import { describe, expect, it } from 'vitest';
import { EventBus } from '../../../src/autoload/event_bus';
import { GameState } from '../../../src/autoload/game_state';
import { MemoryStore, SaveSystem } from '../../../src/autoload/save_system';
import { attachBossAftermath } from '../../../src/bosses/boss_aftermath';
import { ZoneState, ZoneStateMachine } from '../../../src/zones/zone_state_machine';

const ZONE = 'zone_rain_station';

function make() {
  const bus = new EventBus();
  const zones = new ZoneStateMachine(bus);
  zones.register(ZONE, 1);
  const state = new GameState();
  attachBossAftermath(bus, zones, state, { zoneId: ZONE, ability: 'ability_mist_step' });
  return { bus, zones, state };
}

describe('Hệ quả khi boss thua (F7C T4)', () => {
  it('F7C-TC-08 bossDefeated: khu TRANSITIONING rồi ASLEEP, có Bước Sương', () => {
    const s = make();
    s.bus.emit('bossDefeated', 'ticket_inspector');
    expect(s.zones.getState(ZONE)).toBe(ZoneState.TRANSITIONING);
    expect(s.state.abilities.has('ability_mist_step')).toBe(true);
    for (let i = 0; i < 70; i++) s.zones.step(1 / 60);
    expect(s.zones.getState(ZONE)).toBe(ZoneState.ASLEEP);
  });

  it('F7C-TC-08 lưu rồi nạp lại: còn khu ngủ và Bước Sương', () => {
    const s = make();
    s.bus.emit('bossDefeated', 'ticket_inspector');
    for (let i = 0; i < 70; i++) s.zones.step(1 / 60);
    s.state.zones = s.zones.export();
    const saves = new SaveSystem(new MemoryStore());
    saves.save(s.state.export());
    const loaded = saves.load()!;
    const state2 = new GameState();
    state2.import(loaded);
    const bus2 = new EventBus();
    const zones2 = new ZoneStateMachine(bus2);
    zones2.register(ZONE, 1);
    zones2.import(state2.zones);
    expect(zones2.getState(ZONE)).toBe(ZoneState.ASLEEP);
    expect(state2.abilities.has('ability_mist_step')).toBe(true);
  });

  it('F7C-TC-08 chưa thua thì không có kỹ năng, khu vẫn RESTLESS', () => {
    const s = make();
    expect(s.state.abilities.size).toBe(0);
    expect(s.zones.getState(ZONE)).toBe(ZoneState.RESTLESS);
  });
});
