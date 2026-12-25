import { EFFECT_NAMES, type EffectName } from '../data_types/effect_names';

export interface EffectFlags {
  parallaxBlur: boolean;
  lighting: boolean;
  rain: boolean;
  /** Hậu kỳ (F2b): mỗi cờ tương ứng một filter trên camera thế giới. */
  lut: boolean;
  grain: boolean;
  vignette: boolean;
  chromaticAberration: boolean;
  bloom: boolean;
}

/**
 * Cờ hiệu ứng hình ảnh (FR8): lấy từ `Settings.data.effects` (vắng mặt = bật), rồi URL ghi đè
 * qua `?fx=-rain,-lighting,+parallaxBlur`. Tên lạ bị bỏ qua. Dấu `+` bị trình duyệt đổi thành
 * khoảng trắng nên cũng được hiểu là bật.
 */
export function resolveEffectFlags(stored: Record<string, boolean>, search: string): EffectFlags {
  const flags: EffectFlags = {
    parallaxBlur: true,
    lighting: true,
    rain: true,
    lut: true,
    grain: true,
    vignette: true,
    chromaticAberration: true,
    bloom: true,
  };
  for (const name of EFFECT_NAMES) if (stored[name] === false) flags[name] = false;
  const raw = new URLSearchParams(search).get('fx');
  if (raw === null) return flags;
  for (const item of raw.split(',')) {
    const token = item.replace(/^\s+/, '+');
    const on = !token.startsWith('-');
    const name = token.replace(/^[-+]/, '').trim();
    if ((EFFECT_NAMES as readonly string[]).includes(name)) flags[name as keyof EffectFlags] = on;
  }
  return flags;
}

/** Tên các hiệu ứng đổi giá trị giữa hai bộ cờ (F14 FR1). */
export function changedEffects(prev: EffectFlags, next: EffectFlags): EffectName[] {
  return EFFECT_NAMES.filter((n) => prev[n] !== next[n]);
}

/** Tên hiệu ứng có trong `?fx=` (bật hay tắt); không bao giờ bị tự tắt (F16 Q4). */
export function urlForcedEffects(search: string): Set<EffectName> {
  const raw = new URLSearchParams(search).get('fx');
  const out = new Set<EffectName>();
  if (raw === null) return out;
  for (const item of raw.split(',')) {
    const name = item.replace(/^\s+/, '+').replace(/^[-+]/, '').trim();
    if ((EFFECT_NAMES as readonly string[]).includes(name)) out.add(name as EffectName);
  }
  return out;
}

/** Bản sao cờ với các hiệu ứng trong `off` đặt `false` (F16 FR3). */
export function withoutEffects(flags: EffectFlags, off: readonly string[]): EffectFlags {
  const next: EffectFlags = { ...flags };
  for (const name of EFFECT_NAMES) if (off.includes(name)) next[name] = false;
  return next;
}
