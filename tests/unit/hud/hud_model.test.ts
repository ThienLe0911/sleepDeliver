import { describe, expect, it } from 'vitest';
import { hudModel } from '../../../src/hud/hud_model';

describe('hudModel (F3c T4)', () => {
  it('F3C-TC-11 ô máu đầy/rỗng theo máu hiện tại; thanh dầu theo tỉ lệ', () => {
    const m = hudModel({ health: 3, maxHealth: 5, oil: 25, maxOil: 100 });
    expect(m.hearts).toEqual([true, true, true, false, false]);
    expect(m.oilRatio).toBe(0.25);
  });

  it('F3C-TC-11 kẹp giá trị ngoài miền: âm về 0, vượt max về đầy, max dầu 0 không chia 0', () => {
    expect(hudModel({ health: -2, maxHealth: 3, oil: -5, maxOil: 100 })).toEqual({
      hearts: [false, false, false],
      oilRatio: 0,
      dustText: null,
      seedText: null,
    });
    expect(hudModel({ health: 9, maxHealth: 2, oil: 500, maxOil: 100 })).toEqual({
      hearts: [true, true],
      oilRatio: 1,
      dustText: null,
      seedText: null,
    });
    expect(hudModel({ health: 1, maxHealth: 1, oil: 0, maxOil: 0 }).oilRatio).toBe(0);
  });
});
