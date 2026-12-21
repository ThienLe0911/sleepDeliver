import { describe, expect, it } from 'vitest';
import { changedEffects, resolveEffectFlags } from '../../../src/visuals/effect_flags';

const ALL_ON = {
  parallaxBlur: true,
  lighting: true,
  rain: true,
  lut: true,
  grain: true,
  vignette: true,
  chromaticAberration: true,
  bloom: true,
};

describe('F2A-TC-25 cờ hiệu ứng', () => {
  it('mặc định bật hết', () => {
    expect(resolveEffectFlags({}, '')).toEqual(ALL_ON);
  });
  it('Settings tắt một hiệu ứng', () => {
    expect(resolveEffectFlags({ rain: false }, '').rain).toBe(false);
    expect(resolveEffectFlags({ rain: false }, '').lighting).toBe(true);
  });
  it('?fx=-rain,-lighting tắt đúng hai cái', () => {
    expect(resolveEffectFlags({}, '?fx=-rain,-lighting')).toEqual({
      ...ALL_ON,
      lighting: false,
      rain: false,
    });
  });
  it('URL ghi đè Settings: +rain bật lại, dấu cộng bị trình duyệt đổi thành khoảng trắng', () => {
    expect(resolveEffectFlags({ rain: false }, '?fx=+rain').rain).toBe(true);
    expect(resolveEffectFlags({ rain: false }, '?fx= rain').rain).toBe(true);
    expect(resolveEffectFlags({ rain: false }, '?fx=rain').rain).toBe(true);
  });
  it('tên lạ và tham số khác bị bỏ qua', () => {
    expect(resolveEffectFlags({}, '?fx=-nonsense&scene=x')).toEqual(ALL_ON);
  });
  it('F2B-TC-01 cờ hậu kỳ: tắt cả năm bằng ?fx=', () => {
    const f = resolveEffectFlags({}, '?fx=-lut,-grain,-vignette,-chromaticAberration,-bloom');
    expect([f.lut, f.grain, f.vignette, f.chromaticAberration, f.bloom]).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
    expect(f.rain).toBe(true);
  });
});

describe('F14 đổi cờ lúc chạy', () => {
  it('F14-TC-01 changedEffects trả đúng tập cờ đổi, theo thứ tự EFFECT_NAMES', () => {
    expect(changedEffects(ALL_ON, ALL_ON)).toEqual([]);
    expect(changedEffects(ALL_ON, { ...ALL_ON, rain: false, bloom: false })).toEqual([
      'rain',
      'bloom',
    ]);
    expect(
      changedEffects({ ...ALL_ON, lighting: false }, { ...ALL_ON, parallaxBlur: false }),
    ).toEqual(['parallaxBlur', 'lighting']);
  });

  it('F14-TC-02 ?fx= thắng Settings sau khi đổi ô trong menu; bỏ ép thì theo Settings', () => {
    const stored = { rain: true };
    expect(resolveEffectFlags(stored, '?fx=-rain').rain).toBe(false);
    expect(resolveEffectFlags({ rain: false }, '?fx=+rain').rain).toBe(true);
    expect(resolveEffectFlags({ rain: false }, '').rain).toBe(false);
    expect(resolveEffectFlags({ rain: true }, '').rain).toBe(true);
  });
});
