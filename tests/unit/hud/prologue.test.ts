import { describe, expect, it, vi } from 'vitest';
import prologueJson from '../../../data/story/prologue.json';
import { hasKey, t } from '../../../src/core/i18n/text';
import { loadPrologue } from '../../../src/data_types/prologue_data';
import {
  markPrologueSeen,
  prologueAllowed,
  PrologueModel,
  prologueSeen,
  shouldAutoPlay,
} from '../../../src/hud/prologue_model';

const q = (s: string): URLSearchParams => new URLSearchParams(s);

describe('Chuyện mở đầu', () => {
  it('F38-TC-01 chỉ tự chiếu ở đường vào thường, khi chưa xem hoặc chơi lại từ đầu', () => {
    expect(shouldAutoPlay(q(''), false)).toBe(true);
    expect(shouldAutoPlay(q(''), true)).toBe(false);
    expect(shouldAutoPlay(q('newgame=1'), true)).toBe(true);
    for (const off of ['intro=0', 'room=r1_sanh_ve', 'plain=1', 'scene=postfx_test']) {
      expect(shouldAutoPlay(q(off), false), off).toBe(false);
      expect(shouldAutoPlay(q(`newgame=1&${off}`), false), off).toBe(false);
      expect(prologueAllowed(q(off)), off).toBe(false);
    }
  });

  it('F38-TC-02 nhớ là đã xem; trình duyệt không cho lưu thì không vỡ', () => {
    const map = new Map<string, string>();
    const store = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => void map.set(k, v),
      removeItem: (k: string) => void map.delete(k),
    };
    expect(prologueSeen(() => store)).toBe(false);
    markPrologueSeen(() => store);
    expect(prologueSeen(() => store)).toBe(true);
    const blocked = vi.fn(() => {
      throw new Error('SecurityError');
    });
    expect(prologueSeen(blocked)).toBe(false);
    expect(() => markPrologueSeen(blocked)).not.toThrow();
  });

  it('F38-TC-03 bấm khi chữ đang hiện thì hiện hết, bấm nữa mới lật; cảnh cuối thì khép', () => {
    const m = new PrologueModel([1, 1]);
    m.step(0.4);
    expect(m.press()).toBe('revealed');
    expect(m.index).toBe(0);
    expect(m.press()).toBe('next');
    expect([m.index, m.revealed]).toEqual([1, false]);
    m.step(1);
    expect(m.revealed).toBe(true);
    expect(m.press()).toBe('ended');
  });

  it('F38-TC-04 dữ liệu hợp lệ: sáu cảnh có chữ; dữ liệu sai thì báo rõ chỗ', () => {
    const data = loadPrologue(prologueJson, hasKey);
    expect(data.scenes).toHaveLength(6);
    const all = data.scenes.map((s) => t(s.key)).join(' ');
    for (const name of ['Lam', 'Thầy An', 'Thạch Vệ', 'Bơ', 'nhật ký', 'Đền Nguyệt'])
      expect(all).toContain(name);
    expect(() => loadPrologue({ ...prologueJson, charsPerS: 0 }, hasKey)).toThrow(/charsPerS/);
    expect(() => loadPrologue({ ...prologueJson, scenes: [] }, hasKey)).toThrow(/scenes/);
    expect(() => loadPrologue(prologueJson, () => false)).toThrow(/story\.prologue\.1/);
  });
});
