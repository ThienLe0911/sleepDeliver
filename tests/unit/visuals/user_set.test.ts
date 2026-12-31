import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import manifest from '../../../data/visuals/sprite_manifest.json';
import raw from '../../../data/visuals/sprite_actors.json';
import { loadSpriteActors } from '../../../src/data_types/sprite_actor_data';
import { bossClip, ENEMY_ACTOR } from '../../../src/visuals/actor_clips';

const set = loadSpriteActors(raw, 'sprite_actors.json');
const USER = 'assets/sprites/user/';
/** Bộ hình của người chơi không có: thú chồi xanh và hai hiệu ứng lửa. */
const KEPT = ['slime', 'blast', 'flame'];
const fight = { defeated: false, fighting: true, attacking: false, elapsedS: 0, secondS: 1 };

describe('Bộ hình của người chơi (F40)', () => {
  it('F40-TC-01 mọi nhân vật dùng bộ mới, trừ ba mục bộ mới không có', () => {
    for (const [id, actor] of Object.entries(set.actors)) {
      if (KEPT.includes(id)) continue;
      for (const [name, clip] of Object.entries(actor.clips)) {
        const sheet = set.sheets[clip.sheet]!;
        expect(sheet.albedo.startsWith(USER), `${id}.${name}`).toBe(true);
        expect(existsSync(`public/${sheet.albedo}`), sheet.albedo).toBe(true);
        expect(existsSync(`public/${sheet.normal}`), sheet.normal).toBe(true);
        expect(clip.from + clip.count, `${id}.${name}`).toBeLessThanOrEqual(sheet.frames);
      }
    }
    for (const actor of Object.values(ENEMY_ACTOR)) expect(set.actors[actor]).toBeDefined();
    expect(set.actors['bo']).toBeDefined();
  });

  it('F40-TC-02 hai trùm lớn dùng tranh của bộ, ảnh cũ đã gỡ', () => {
    const { sprites } = manifest as unknown as { sprites: Record<string, { albedo: string }> };
    for (const key of [
      'mr_tree',
      'mr_eyes',
      'mr_lamp',
      'root_spike',
      'dw_back',
      'dw_ink',
      'dw_lid',
    ])
      expect(sprites[key]!.albedo.startsWith(USER), key).toBe(true);
    expect(sprites['mr_trunk']).toBeUndefined();
    expect(existsSync('public/assets/sprites/mossfox')).toBe(false);
  });

  it('F40-TC-03 Thạch Vệ nổi giận ở nửa sau, nện và ngủ vẫn như trước', () => {
    const pick = (o: object): string => bossClip({ ...fight, impact: 0.5, ...o }).clip;
    expect(pick({})).toBe('idle');
    expect(pick({ raging: true })).toBe('rage');
    expect(pick({ raging: true, attacking: true })).toBe('slam');
    expect(pick({ raging: true, defeated: true })).toBe('death');
  });
});
