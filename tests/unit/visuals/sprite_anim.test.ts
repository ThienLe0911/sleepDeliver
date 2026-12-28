import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import actorsJson from '../../../data/visuals/sprite_actors.json';
import { loadSpriteActors } from '../../../src/data_types/sprite_actor_data';
import { frameAt, lamClip } from '../../../src/visuals/sprite_anim';

const base = { sheet: 'a', from: 3, count: 4, loop: true, fps: 10 };

describe('F21 sprite', () => {
  it('F21-TC-01 frameAt: clip lặp quay vòng, clip một lần giữ khung cuối', () => {
    expect(frameAt(base, 0)).toBe(3);
    expect(frameAt(base, 0.25)).toBe(5);
    expect(frameAt(base, 0.4)).toBe(3);
    const once = { sheet: 'a', from: 10, count: 5, loop: false, durationS: 1 };
    expect(frameAt(once, 0.5)).toBe(12);
    expect(frameAt(once, 9)).toBe(14);
    expect(frameAt(once, -1)).toBe(10);
  });

  it('F21-TC-02 validator báo tên trường sai và mọi sheet đủ cặp albedo/normal', () => {
    const set = loadSpriteActors(actorsJson, 'sprite_actors.json');
    for (const sheet of Object.values(set.sheets)) {
      expect(existsSync(`public/${sheet.albedo}`), sheet.albedo).toBe(true);
      expect(existsSync(`public/${sheet.normal}`), sheet.normal).toBe(true);
    }
    const bad = structuredClone(actorsJson) as { actors: { lam: { scale: number } } };
    bad.actors.lam.scale = 0;
    expect(() => loadSpriteActors(bad, 'x.json')).toThrow(/scale/);
  });

  it('F21-TC-03 trạng thái của Lam ánh xạ đúng clip', () => {
    expect(lamClip('idle', 0)).toBe('idle');
    expect(lamClip('run', 0)).toBe('run');
    expect(lamClip('jump', -10)).toBe('jump');
    expect(lamClip('fall', 10)).toBe('fall');
    expect(lamClip('attack_2', 0)).toBe('attack_2');
    expect(lamClip('guard', 0)).toBe('guard');
    expect(lamClip('parry_success', 0)).toBe('guard');
    expect(lamClip('lantern_cast', 0)).toBe('cast');
    expect(lamClip('dead', 0)).toBe('death');
    expect(lamClip('mist_step', 0)).toBe('dash');
    expect(lamClip('dozing_bench', 0)).toBe('rest');
  });
});
