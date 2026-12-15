import { describe, expect, it } from 'vitest';
import { resolveEffectFlags } from '../../../src/visuals/effect_flags';

describe('F2A-TC-25 cờ hiệu ứng', () => {
  it('mặc định bật hết', () => {
    expect(resolveEffectFlags({}, '')).toEqual({ parallaxBlur: true, lighting: true, rain: true });
  });
  it('Settings tắt một hiệu ứng', () => {
    expect(resolveEffectFlags({ rain: false }, '').rain).toBe(false);
    expect(resolveEffectFlags({ rain: false }, '').lighting).toBe(true);
  });
  it('?fx=-rain,-lighting tắt đúng hai cái', () => {
    expect(resolveEffectFlags({}, '?fx=-rain,-lighting')).toEqual({
      parallaxBlur: true,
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
    expect(resolveEffectFlags({}, '?fx=-bloom,-nonsense&scene=x')).toEqual({
      parallaxBlur: true,
      lighting: true,
      rain: true,
    });
  });
});
