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

describe('Mộc Linh (F27)', () => {
  it('F27-TC-01 đủ 13 clip trỏ tới sheet Mộc Linh, đủ khung', () => {
    expect(Object.keys(clips).sort()).toEqual([...Object.keys(ONCE), 'idle', 'rest', 'run'].sort());
    for (const [id, c] of Object.entries(clips)) {
      expect(c.sheet, id).toBe(`spirit_${id}`);
      expect(c.from + c.count, id).toBeLessThanOrEqual(set.sheets[c.sheet]!.frames);
    }
    expect(clips['idle']!.count).toBeGreaterThanOrEqual(32);
    expect(clips['run']!.count).toBeGreaterThanOrEqual(16);
  });

  it('F27-TC-02 thời lượng clip một lần giữ như trước', () => {
    for (const [id, s] of Object.entries(ONCE)) expect(clips[id]!.durationS, id).toBe(s);
  });

  it('F27-TC-03 có ảnh, giấy phép và dòng ghi công', () => {
    for (const c of Object.values(clips)) {
      const sheet = set.sheets[c.sheet]!;
      expect(existsSync(`public/${sheet.albedo}`), sheet.albedo).toBe(true);
      expect(existsSync(`public/${sheet.normal}`), sheet.normal).toBe(true);
    }
    const dir = 'public/assets/sprites/woodspirit/LICENSE.txt';
    for (const f of [dir, 'README.md']) {
      const text = readFileSync(f, 'utf8');
      expect(text, f).toContain('PepperRacoon');
      expect(text, f).toContain('CC-BY 3.0');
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
