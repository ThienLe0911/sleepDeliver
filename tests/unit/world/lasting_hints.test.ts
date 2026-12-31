import { describe, expect, it } from 'vitest';
import captionsJson from '../../../data/story/captions.json';
import { hasKey } from '../../../src/core/i18n/text';
import { loadCaptions } from '../../../src/data_types/caption_data';
import { HeldNote } from '../../../src/world/held_note';
import { StoryDirector } from '../../../src/world/story_director';

const TICK = 1 / 60;
const set = loadCaptions(captionsJson, hasKey);
const MINUTE = 60;

/** Lam đứng ở `x` trong `s` giây. */
function stay(d: StoryDirector, s: number, x: number, y = 1900, asleep = false, quiet = false) {
  for (let i = 0; i < Math.round(s / TICK); i++) d.step(TICK, x, quiet, { y, asleep });
}
const pressE = (d: StoryDirector, x: number, y = 1900): void =>
  d.step(TICK, x, false, { y, asleep: false }, true);
const key = (d: StoryDirector): string | undefined => d.current?.key;

describe('Gợi ý ở lại tới khi đọc xong', () => {
  it('F39-TC-01 đứng gần thì còn mãi; E tắt và cả phiên không hiện lại', () => {
    const read = new Set<string>();
    const d = new StoryDirector(set, 'r1_sanh_ve', read);
    stay(d, MINUTE, 200);
    expect(key(d)).toBe('story.r1_sanh_ve.1');
    expect(d.opacity()).toBe(1);
    pressE(d, 200);
    stay(d, 1, 200);
    expect(d.current).toBeNull();
    stay(d, 1, 60);
    stay(d, 1, 200);
    expect(d.current).toBeNull();
    const back = new StoryDirector(set, 'r1_sanh_ve', read);
    stay(back, 2, 200);
    expect(back.current).toBeNull();
  });

  it('F39-TC-02 rời xa thì tắt, không sớm hơn thời gian cũ; quay lại thì hiện lại', () => {
    const d = new StoryDirector(set, 'r2_san_ga_mot', new Set());
    stay(d, 1, 300);
    stay(d, set.showS - 1.7, 3000);
    expect(key(d)).toBe('story.r2_san_ga_mot.1');
    expect(d.opacity()).toBe(1);
    stay(d, 1, 3000);
    expect(d.current).toBeNull();
    stay(d, 2, 300);
    expect(key(d)).toBe('story.r2_san_ga_mot.1');
    // Nhảy hay lùi vài bước chưa phải là rời xa.
    stay(d, MINUTE, 260 - set.leavePx + 10);
    expect(key(d)).toBe('story.r2_san_ga_mot.1');
  });

  it('F39-TC-03 gợi ý sát nhau: mỗi quãng đường giữ gợi ý của nó', () => {
    const d = new StoryDirector(set, 'r2_san_ga_mot', new Set());
    stay(d, 2, 5000);
    expect(key(d)).toBe('story.r2_san_ga_mot.2');
    stay(d, set.showS + 1, 5200);
    expect(key(d)).toBe('story.r2_san_ga_mot.3');
    stay(d, MINUTE, 5200);
    expect(key(d)).toBe('story.r2_san_ga_mot.3');
    stay(d, 2, 5000);
    expect(key(d)).toBe('story.r2_san_ga_mot.2');
  });

  it('F39-TC-05 nhường chỗ rồi trở lại; câu tả trùm thức không hiện khi khu đã ngủ', () => {
    const d = new StoryDirector(set, 'f07_boss_arena', new Set());
    stay(d, 2, 400);
    expect(key(d)).toBe('story.f07_boss_arena.1');
    stay(d, 5, 400, 1900, false, true);
    expect(d.current).toBeNull();
    stay(d, 2, 400);
    expect(key(d)).toBe('story.f07_boss_arena.1');
    const asleep = new StoryDirector(set, 'f07_boss_arena', new Set());
    stay(asleep, 5, 400, 1900, true);
    expect(asleep.current).toBeNull();
  });

  it('F39-TC-06 đoạn kết: đứng yên thì còn, E hoặc đi xa thì tan', () => {
    const timing = { delayS: 1, minShowS: 10, fadeS: 1, leavePx: 500 };
    const run = (n: HeldNote, s: number, x: number): void => {
      for (let i = 0; i < Math.round(s / TICK); i++) n.step(TICK, { x, y: 0 }, false);
    };
    const a = new HeldNote({ x: 0, y: 0 }, timing);
    run(a, 0.5, 0);
    a.step(TICK, { x: 0, y: 0 }, true);
    expect(a.alpha).toBe(0);
    run(a, MINUTE, 100);
    expect(a.alpha).toBe(1);
    a.step(TICK, { x: 0, y: 0 }, true);
    run(a, 1.1, 0);
    expect(a.done).toBe(true);
    const b = new HeldNote({ x: 0, y: 0 }, timing);
    run(b, 10, 900);
    expect(b.alpha).toBe(1);
    run(b, 2.2, 900);
    expect(b.done).toBe(true);
  });
});
