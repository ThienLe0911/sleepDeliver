import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../../../data/visuals/sprite_actors.json';
import { loadSpriteActors } from '../../../src/data_types/sprite_actor_data';

const set = loadSpriteActors(raw, 'sprite_actors.json');
const clips = set.actors['lam']!.clips;
const ONCE: Record<string, number> = {
  jump: 0.4,
  fall: 0.35,
  attack_1: 0.38,
  attack_2: 0.37,
  attack_3: 0.6,
  guard: 0.12,
  cast: 0.57,
  dash: 0.2,
  hurt: 0.3,
  death: 1.2,
};

const LINKS = [
  'turn',
  'brake',
  'land',
  'spin',
  'vine',
  'surf',
  'sit',
  'look',
  'wonder',
  'joy',
  'fear',
];

describe('Lam là Cáo Rêu (F27, F36)', () => {
  it('F27-TC-01 F36-TC-01 đủ động tác cũ và động tác nối, trỏ tới sheet Cáo Rêu', () => {
    expect(Object.keys(clips).sort()).toEqual(
      [...Object.keys(ONCE), 'idle', 'rest', 'run', ...LINKS].sort(),
    );
    for (const [id, c] of Object.entries(clips)) {
      expect(c.sheet, id).toBe(`fox_${id}`);
      expect(c.from + c.count, id).toBeLessThanOrEqual(set.sheets[c.sheet]!.frames);
    }
    expect(clips['idle']!.count).toBeGreaterThanOrEqual(32);
    expect(clips['run']!.count).toBeGreaterThanOrEqual(16);
  });

  it('F27-TC-02 F36-TC-02 thời lượng clip một lần giữ như trước', () => {
    for (const [id, s] of Object.entries(ONCE)) expect(clips[id]!.durationS, id).toBe(s);
  });

  it('F36-TC-03 ảnh của Lam và Ma Trơi có thật, bộ cũ đã gỡ', () => {
    for (const id of ['lam', 'wisp'])
      for (const c of Object.values(set.actors[id]!.clips)) {
        const sheet = set.sheets[c.sheet]!;
        expect(existsSync(`public/${sheet.albedo}`), sheet.albedo).toBe(true);
        expect(existsSync(`public/${sheet.normal}`), sheet.normal).toBe(true);
      }
    expect(existsSync('public/assets/sprites/woodspirit')).toBe(false);
  });

  it('F36-TC-04 Ma Trơi có ít nhất 8 khung mỗi động tác', () => {
    const wisp = set.actors['wisp']!.clips;
    expect(Object.keys(wisp).sort()).toEqual(['burst', 'dive', 'fly', 'sleep', 'warn']);
    for (const [id, c] of Object.entries(wisp)) {
      expect(c.count, id).toBeGreaterThanOrEqual(8);
      expect(c.from + c.count, id).toBeLessThanOrEqual(set.sheets[c.sheet]!.frames);
    }
  });

  it('F27-TC-04 lời dẫn đầu và dòng tiêu đề gọi Lam là Mộc Linh', () => {
    const rows = readFileSync('localization/text.csv', 'utf8').split('\n');
    const at = (key: string): string => rows.find((r) => r.startsWith(`${key},`)) ?? '';
    expect(at('ui.title.tagline')).toContain('Mộc Linh');
    expect(rows.some((r) => r.startsWith('story.r1_sanh_ve.') && r.includes('Mộc Linh'))).toBe(
      true,
    );
  });
});
