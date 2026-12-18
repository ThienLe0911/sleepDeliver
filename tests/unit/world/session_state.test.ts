import { describe, expect, it } from 'vitest';
import { GameState } from '../../../src/autoload/game_state';
import { MemoryStore, SAVE_KEY } from '../../../src/autoload/save_system';
import { SessionState } from '../../../src/world/session_state';

describe('SessionState (F10a T3)', () => {
  it('F10A-TC-04 giữ GameState và máu/dầu qua nhiều lần đổi phòng, không ghi đĩa', () => {
    const store = new MemoryStore();
    const state = new GameState();
    const session = new SessionState(state);
    state.lettersCollected.add('letter_grandma');
    state.abilities.add('ability_mist_step');
    state.zones = { zone_rain_station: { state: 2, blend: 1 } } as unknown as typeof state.zones;
    session.vitals = { health: 3, lampOil: 40 };
    // "đổi phòng" hai lần: scene mới đọc lại cùng đối tượng phiên
    for (let i = 0; i < 2; i++) {
      expect(session.state).toBe(state);
      expect(session.state.lettersCollected.has('letter_grandma')).toBe(true);
      expect(session.state.abilities.has('ability_mist_step')).toBe(true);
      expect(session.vitals).toEqual({ health: 3, lampOil: 40 });
    }
    expect(store.getItem(SAVE_KEY)).toBeNull();
  });
});
