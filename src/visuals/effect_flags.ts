export interface EffectFlags {
  parallaxBlur: boolean;
  lighting: boolean;
  rain: boolean;
}

const NAMES: readonly (keyof EffectFlags)[] = ['parallaxBlur', 'lighting', 'rain'];

/**
 * Cờ hiệu ứng hình ảnh (FR8): lấy từ `Settings.data.effects` (vắng mặt = bật), rồi URL ghi đè
 * qua `?fx=-rain,-lighting,+parallaxBlur`. Tên lạ bị bỏ qua. Dấu `+` bị trình duyệt đổi thành
 * khoảng trắng nên cũng được hiểu là bật.
 */
export function resolveEffectFlags(stored: Record<string, boolean>, search: string): EffectFlags {
  const flags: EffectFlags = { parallaxBlur: true, lighting: true, rain: true };
  for (const name of NAMES) if (stored[name] === false) flags[name] = false;
  const raw = new URLSearchParams(search).get('fx');
  if (raw === null) return flags;
  for (const item of raw.split(',')) {
    const token = item.replace(/^\s+/, '+');
    const on = !token.startsWith('-');
    const name = token.replace(/^[-+]/, '').trim();
    if ((NAMES as readonly string[]).includes(name)) flags[name as keyof EffectFlags] = on;
  }
  return flags;
}
