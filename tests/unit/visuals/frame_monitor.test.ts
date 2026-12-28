import { describe, expect, it } from 'vitest';
import autoJson from '../../../data/visuals/auto_quality.json';
import { loadAutoQuality, validateAutoQuality } from '../../../src/data_types/auto_quality';
import { SETTINGS_KEY, Settings } from '../../../src/autoload/settings';
import { pauseMenuModel } from '../../../src/hud/pause_menu_model';
import {
  resolveEffectFlags,
  urlForcedEffects,
  withoutEffects,
} from '../../../src/visuals/effect_flags';
import { FrameMonitor } from '../../../src/visuals/frame_monitor';

const Q = loadAutoQuality(autoJson);
const FAST = 1000 / 60;
const SLOW = Q.slowFrameMs * 2;

/** Đẩy khung đến khi hết `seconds` giây (tính theo tổng thời gian khung); trả các tên được báo. */
function feed(m: FrameMonitor, frameMs: number, seconds: number): string[] {
  const out: string[] = [];
  for (let t = 0; t < seconds; t += frameMs / 1000) {
    const n = m.push(frameMs);
    if (n) out.push(n);
  }
  return out;
}

describe('auto_quality.json (F16 FR1)', () => {
  it('F16-TC-01 dữ liệu thật hợp lệ; validate() bắt từng lỗi', () => {
    expect(validateAutoQuality(Q)).toEqual([]);
    expect(validateAutoQuality({ ...Q, windowS: 0 }).join()).toContain('windowS');
    expect(validateAutoQuality({ ...Q, slowFrameMs: -1 }).join()).toContain('slowFrameMs');
    expect(validateAutoQuality({ ...Q, ignoreFrameMs: Q.slowFrameMs }).join()).toContain(
      'ignoreFrameMs',
    );
    expect(validateAutoQuality({ ...Q, order: ['bloom', 'bloom'] }).join()).toContain('trùng');
    expect(() => loadAutoQuality({ ...autoJson, order: ['laLam'] })).toThrow(/tên lạ/);
  });
});

describe('FrameMonitor (F16 FR2)', () => {
  it('F16-TC-02 khung nhanh không bao giờ kích hoạt', () => {
    expect(feed(new FrameMonitor(Q), FAST, 120)).toEqual([]);
  });

  it('F16-TC-02 chậm đủ cửa sổ: tắt đúng một tên theo thứ tự, rồi nghỉ cooldown mới tắt tiếp', () => {
    const m = new FrameMonitor(Q);
    expect(feed(m, SLOW, Q.graceS)).toEqual([]); // ân hạn
    const first = feed(m, SLOW, Q.windowS + 1);
    expect(first).toEqual([Q.order[0]]);
    // Trong cooldown không tắt thêm.
    expect(feed(m, SLOW, Q.cooldownS - 1)).toEqual([]);
    const rest = feed(m, SLOW, 200);
    expect(rest).toEqual(Q.order.slice(1));
    expect(m.disabled()).toEqual(Q.order);
    // Hết danh sách thì ngừng.
    expect(feed(m, SLOW, 60)).toEqual([]);
  });

  it('F16-TC-02 ân hạn: reset() lùi thời điểm bắt đầu đo', () => {
    const m = new FrameMonitor(Q);
    feed(m, SLOW, 2);
    m.reset();
    expect(feed(m, SLOW, Q.graceS - 1)).toEqual([]);
  });

  it('F16-TC-02 khung lạc dài hơn ignoreFrameMs bị bỏ, không kéo trung bình', () => {
    const m = new FrameMonitor(Q);
    feed(m, FAST, Q.graceS + 0.5);
    let hit: string[] = [];
    for (let i = 0; i < 400; i++) {
      const n = m.push(i % 20 === 0 ? Q.ignoreFrameMs + 1 : FAST);
      if (n) hit.push(n);
    }
    expect(hit).toEqual([]);
    hit = feed(m, FAST, 60);
    expect(hit).toEqual([]);
  });

  it('F24-TC-07 máy yếu tới mức khung nào cũng quá dài thì vẫn được giảm hiệu ứng', () => {
    const m = new FrameMonitor(Q);
    const hit: string[] = [];
    for (let i = 0; i < 30; i++) {
      const n = m.push(Q.ignoreFrameMs * 1.5);
      if (n) hit.push(n);
    }
    expect(hit[0]).toBe(Q.order[0]);
    expect(hit.length).toBeGreaterThan(1);
  });

  it('F16-TC-02 skip và pin: hiệu ứng bị bỏ qua / được ghim thì không bị tắt', () => {
    const m = new FrameMonitor(Q, [Q.order[0]!]);
    feed(m, SLOW, Q.graceS);
    expect(feed(m, SLOW, Q.windowS + 1)).toEqual([Q.order[1]]);
    m.pin(Q.order[2]!);
    expect(feed(m, SLOW, 200)).toEqual(Q.order.slice(3));
  });

  it('F16-TC-02 hiệu ứng đã tắt từ lần trước được nhớ, không tắt lại', () => {
    const m = new FrameMonitor(Q, [], [Q.order[0]!]);
    feed(m, SLOW, Q.graceS);
    expect(feed(m, SLOW, Q.windowS + 1)).toEqual([Q.order[1]]);
  });

  it('F16-TC-02 clearAll() khôi phục toàn bộ', () => {
    const m = new FrameMonitor(Q);
    feed(m, SLOW, Q.graceS + Q.windowS + 1);
    expect(m.disabled().length).toBe(1);
    m.clearAll();
    expect(m.disabled()).toEqual([]);
  });
});

describe('withoutEffects và ?fx= (F16 FR3)', () => {
  it('F16-TC-03 tắt đúng tập, không đổi cờ khác', () => {
    const all = resolveEffectFlags({}, '');
    const f = withoutEffects(all, ['bloom', 'lighting']);
    expect(f.bloom).toBe(false);
    expect(f.lighting).toBe(false);
    expect(f.rain && f.grain && f.lut).toBe(true);
    expect(all.bloom).toBe(true);
  });

  it('F16-TC-03 urlForcedEffects gồm cả +name và -name; tên lạ bị bỏ', () => {
    expect([...urlForcedEffects('?fx=-rain,+bloom,laLam')].sort()).toEqual(['bloom', 'rain']);
    expect(urlForcedEffects('').size).toBe(0);
  });
});

class Store {
  m = new Map<string, string>();
  getItem(k: string): string | null {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.m.set(k, v);
  }
}

describe('Settings.autoEffects/autoOff (F16 FR4)', () => {
  it('F16-TC-04 mặc định bật, autoOff rỗng; lưu rồi nạp lại giữ nguyên', () => {
    const store = new Store();
    const a = new Settings(store);
    a.load();
    expect(a.data.autoEffects).toBe(true);
    expect(a.data.autoOff).toEqual([]);
    a.data.autoEffects = false;
    a.data.autoOff = ['bloom', 'grain'];
    a.save();
    const b = new Settings(store);
    b.load();
    expect(b.data.autoEffects).toBe(false);
    expect([...b.data.autoOff].sort()).toEqual(['bloom', 'grain']);
  });

  it('F16-TC-04 JSON sai kiểu dùng mặc định; tên lạ bị bỏ', () => {
    const store = new Store();
    store.setItem(
      SETTINGS_KEY,
      JSON.stringify({ autoEffects: 'có', autoOff: ['laLam', 'bloom', 5] }),
    );
    const s = new Settings(store);
    s.load();
    expect(s.data.autoEffects).toBe(true);
    expect(s.data.autoOff).toEqual(['bloom']);
    store.setItem(SETTINGS_KEY, JSON.stringify({ autoOff: 'bloom' }));
    s.load();
    expect(s.data.autoOff).toEqual([]);
  });
});

describe('Mô hình menu (F16 FR6)', () => {
  it('F16-TC-05 ô tự giảm theo Settings; dòng "đã tự tắt" đúng; ô hiệu ứng đã tự tắt là chưa chọn', () => {
    const s = new Settings(new Store());
    s.load();
    const empty = pauseMenuModel(s.data, false, 0.1);
    expect(empty.auto.checked).toBe(true);
    expect(empty.auto.offLabelKeys).toEqual([]);
    s.data.autoOff = ['bloom', 'grain'];
    const m = pauseMenuModel(s.data, false, 0.1);
    expect(m.auto.offLabelKeys).toEqual(['ui.pause.effect.bloom', 'ui.pause.effect.grain']);
    expect(m.effects.find((e) => e.id === 'bloom')?.checked).toBe(false);
    expect(m.effects.find((e) => e.id === 'rain')?.checked).toBe(true);
  });
});
