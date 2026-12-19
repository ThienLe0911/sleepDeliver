import { describe, expect, it } from 'vitest';
import { ActionInput } from '../../../../src/core/input/actions';
import {
  applyKeyBindings,
  rebind,
  sanitizeKeyBindings,
} from '../../../../src/core/input/key_bindings';
import { KeyCapture, type CaptureResult } from '../../../../src/core/input/key_capture';
import { keyLabel } from '../../../../src/core/input/key_label';
import { validateInputMap } from '../../../../src/data_types/input_map';
import { loadRemapTuning, validateRemapTuning } from '../../../../src/data_types/remap_tuning';
import { Settings, type KeyValueStorage } from '../../../../src/autoload/settings';
import inputJson from '../../../../data/input_map.json';
import remapJson from '../../../../data/input/remap_tuning.json';

const MAP = validateInputMap(inputJson);
const TUNING = loadRemapTuning(remapJson);

describe('RemapTuning (F13 FR1)', () => {
  it('F13-TC-01 file thật hợp lệ; validate() bắt từng lỗi', () => {
    expect(validateRemapTuning(TUNING)).toEqual([]);
    const bad = (f: (d: typeof TUNING) => void): string => {
      const d = structuredClone(TUNING);
      f(d);
      return validateRemapTuning(d).join(';');
    };
    expect(bad((d) => d.remappable.push('pause'))).toContain('cố định');
    expect(bad((d) => d.remappable.push('hint'))).toContain('cố định');
    expect(bad((d) => d.remappable.push('jump'))).toContain('trùng');
    expect(bad((d) => d.remappable.push('xyz' as never))).toContain('action lạ');
    expect(bad((d) => d.reservedKeys.push(''))).toContain('rỗng');
    expect(bad((d) => (d.remappable = []))).toContain('rỗng');
  });
});

describe('applyKeyBindings (F13 FR2)', () => {
  it('F13-TC-02 không override giống bản gốc; không sửa đối tượng gốc', () => {
    const before = JSON.stringify(MAP);
    expect(applyKeyBindings(MAP, {}, TUNING)).toEqual(MAP);
    applyKeyBindings(MAP, { attack: 'KeyN' }, TUNING);
    expect(JSON.stringify(MAP)).toBe(before);
  });

  it('F13-TC-02 override đổi phím chính; phím phụ mũi tên giữ, trừ khi bị lấy', () => {
    const m = applyKeyBindings(MAP, { attack: 'KeyN', move_left: 'KeyQ' }, TUNING);
    expect(m.actions.attack.keys).toEqual(['KeyN']);
    expect(m.actions.move_left.keys).toEqual(['KeyQ', 'ArrowLeft']);
    const taken = applyKeyBindings(MAP, { jump: 'ArrowLeft' }, TUNING);
    expect(taken.actions.jump.keys).toEqual(['ArrowLeft']);
    expect(taken.actions.move_left.keys).toEqual(['KeyA']);
  });

  it('F13-TC-02 mục không hợp lệ bị bỏ qua', () => {
    const m = applyKeyBindings(
      MAP,
      { pause: 'KeyP', hint: 'KeyG', jump: 'Escape', guard: 'KeyJ', lantern: 'KeyX' } as never,
      TUNING,
    );
    expect(m.actions.pause.keys).toEqual(['Escape']);
    expect(m.actions.hint.keys).toEqual(['KeyH']);
    expect(m.actions.jump.keys).toEqual(['Space']);
    expect(m.actions.guard.keys).toEqual(['KeyK']); // KeyJ là phím chính của attack: bị loại
    expect(m.actions.lantern.keys).toEqual(['KeyX']);
  });

  it('F13-TC-02 không action nào có phím chính trùng sau khi lọc', () => {
    const clean = sanitizeKeyBindings({ jump: 'KeyN', attack: 'KeyN' }, MAP, TUNING);
    expect(clean).toEqual({ jump: 'KeyN' });
  });
});

describe('rebind (F13 FR3)', () => {
  it('F13-TC-03 gán phím trống', () => {
    expect(rebind({}, 'attack', 'KeyN', MAP, TUNING)).toEqual({ attack: 'KeyN' });
  });

  it('F13-TC-03 xung đột thì hoán đổi, không action nào mất phím', () => {
    const next = rebind({}, 'attack', 'KeyK', MAP, TUNING)!;
    expect(next).toEqual({ attack: 'KeyK', guard: 'KeyJ' });
    const m = applyKeyBindings(MAP, next, TUNING);
    expect(m.actions.attack.keys).toEqual(['KeyK']);
    expect(m.actions.guard.keys).toEqual(['KeyJ']);
  });

  it('F13-TC-03 từ chối phím cấm, action cố định, phím của action cố định', () => {
    expect(rebind({}, 'attack', 'Escape', MAP, TUNING)).toBeNull();
    expect(rebind({}, 'attack', 'F5', MAP, TUNING)).toBeNull();
    expect(rebind({}, 'pause', 'KeyN', MAP, TUNING)).toBeNull();
    expect(rebind({}, 'hint', 'KeyN', MAP, TUNING)).toBeNull();
    expect(rebind({}, 'attack', 'KeyH', MAP, TUNING)).toBeNull();
  });

  it('F13-TC-03 gán lại đúng phím hiện tại là không đổi', () => {
    expect(rebind({ attack: 'KeyN' }, 'attack', 'KeyN', MAP, TUNING)).toEqual({ attack: 'KeyN' });
    expect(rebind({}, 'attack', 'KeyJ', MAP, TUNING)).toEqual({});
  });
});

describe('Settings.keyBindings (F13 FR4)', () => {
  const store = (initial: string | null): { s: KeyValueStorage; saved: () => string | null } => {
    let v = initial;
    return {
      s: {
        getItem: () => v,
        setItem: (_k, val) => {
          v = val;
        },
      },
      saved: () => v,
    };
  };
  const make = (raw: string | null): Settings => {
    const { s } = store(raw);
    const st = new Settings(s, undefined, { map: MAP, tuning: TUNING });
    st.load();
    return st;
  };

  it('F13-TC-04 lưu và nạp lại; save cũ không có trường vẫn nạp được', () => {
    const { s, saved } = store(null);
    const a = new Settings(s, undefined, { map: MAP, tuning: TUNING });
    a.load();
    expect(a.data.keyBindings).toEqual({});
    a.data.keyBindings = { attack: 'KeyN' };
    a.save();
    const b = new Settings({ getItem: () => saved(), setItem: () => {} }, undefined, {
      map: MAP,
      tuning: TUNING,
    });
    b.load();
    expect(b.data.keyBindings).toEqual({ attack: 'KeyN' });
    expect(make(JSON.stringify({ musicVolume: 0.5 })).data.keyBindings).toEqual({});
  });

  it('F13-TC-04 JSON hỏng, action lạ, phím cấm, sai kiểu, trùng phím đều bị lọc', () => {
    expect(make('{không phải json').data.keyBindings).toEqual({});
    expect(make(JSON.stringify({ keyBindings: 'x' })).data.keyBindings).toEqual({});
    expect(make(JSON.stringify({ keyBindings: [1] })).data.keyBindings).toEqual({});
    const d = make(
      JSON.stringify({
        keyBindings: {
          xyz: 'KeyN',
          pause: 'KeyP',
          jump: 'Escape',
          guard: 7,
          attack: 'KeyN',
          lantern: 'KeyN',
          dash: 'KeyV',
        },
      }),
    ).data.keyBindings;
    expect(d).toEqual({ attack: 'KeyN', dash: 'KeyV' });
  });
});

describe('ActionInput.setMap (F13 FR5)', () => {
  it('F13-TC-05 hiệu lực ngay: phím cũ hết tác dụng, phím mới có tác dụng, không kẹt phím', () => {
    const input = new ActionInput(MAP);
    input.setKey('KeyJ', true);
    input.tick();
    expect(input.isDown('attack')).toBe(true);
    input.setMap(applyKeyBindings(MAP, { attack: 'KeyN' }, TUNING));
    input.tick();
    expect(input.isDown('attack')).toBe(false); // KeyJ vẫn giữ nhưng không còn là Đánh
    input.setKey('KeyJ', false);
    input.setKey('KeyN', true);
    input.tick();
    expect(input.isDown('attack')).toBe(true);
    input.setKey('KeyN', false);
    input.tick();
    expect(input.isDown('attack')).toBe(false);
  });
});

class FakeTarget {
  private fns: ((e: unknown) => void)[] = [];
  addEventListener(_t: string, f: (e: unknown) => void): void {
    this.fns.push(f);
  }
  removeEventListener(_t: string, f: (e: unknown) => void): void {
    this.fns = this.fns.filter((x) => x !== f);
  }
  get count(): number {
    return this.fns.length;
  }
  press(code: string, repeat = false): { stopped: boolean; prevented: boolean } {
    const r = { stopped: false, prevented: false };
    const e = {
      code,
      repeat,
      preventDefault: () => (r.prevented = true),
      stopImmediatePropagation: () => (r.stopped = true),
    };
    for (const f of [...this.fns]) f(e);
    return r;
  }
}

describe('KeyCapture (F13 FR6)', () => {
  const make = (): { t: FakeTarget; c: KeyCapture; got: CaptureResult[] } => {
    const t = new FakeTarget();
    return {
      t,
      c: new KeyCapture(new Set(TUNING.reservedKeys), t as unknown as Window),
      got: [],
    };
  };

  it('F13-TC-06 bắt đúng một phím rồi gỡ người nghe; chặn phím lan tới input', () => {
    const { t, c, got } = make();
    c.begin((r) => got.push(r));
    expect(c.isActive).toBe(true);
    expect(t.count).toBe(1);
    const r = t.press('KeyN');
    expect(r).toEqual({ stopped: true, prevented: true });
    expect(got).toEqual([{ kind: 'key', code: 'KeyN' }]);
    expect(c.isActive).toBe(false);
    expect(t.count).toBe(0);
    t.press('KeyM');
    expect(got).toHaveLength(1);
  });

  it('F13-TC-06 Esc hủy (và bị chặn, không tới tạm dừng); phím cấm bị từ chối', () => {
    const a = make();
    a.c.begin((r) => a.got.push(r));
    expect(a.t.press('Escape').stopped).toBe(true);
    expect(a.got).toEqual([{ kind: 'cancelled' }]);
    const b = make();
    b.c.begin((r) => b.got.push(r));
    b.t.press('F5');
    expect(b.got).toEqual([{ kind: 'rejected', code: 'F5' }]);
    expect(b.t.count).toBe(0);
  });

  it('F13-TC-06 phím lặp bị bỏ qua; cancel() gỡ người nghe; begin() mới thay cái cũ', () => {
    const { t, c, got } = make();
    c.begin((r) => got.push(r));
    t.press('KeyN', true);
    expect(got).toEqual([]);
    expect(c.isActive).toBe(true);
    c.cancel();
    expect(t.count).toBe(0);
    c.begin((r) => got.push(r));
    c.begin((r) => got.push(r));
    expect(t.count).toBe(1);
  });
});

describe('keyLabel (F13 FR7)', () => {
  it('F13-TC-07 nhãn ngắn gọn', () => {
    expect(keyLabel('KeyJ')).toBe('J');
    expect(keyLabel('Digit1')).toBe('1');
    expect(keyLabel('Space')).toBe('Space');
    expect(keyLabel('ArrowLeft')).toBe('←');
    expect(keyLabel('ArrowUp')).toBe('↑');
    expect(keyLabel('ArrowRight')).toBe('→');
    expect(keyLabel('ArrowDown')).toBe('↓');
    expect(keyLabel('Numpad5')).toBe('Num 5');
    expect(keyLabel('ShiftLeft')).toBe('ShiftLeft');
  });
});
