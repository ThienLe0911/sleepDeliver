import { ACTIONS, type Action, type InputMapData } from '../../data_types/input_map';
import type { RemapTuning } from '../../data_types/remap_tuning';

/** Phím chính người chơi đã chọn cho từng action (F13); thiếu = dùng mặc định. */
export type KeyBindings = Partial<Record<Action, string>>;

function primaries(map: InputMapData, overrides: KeyBindings): Map<Action, string> {
  const out = new Map<Action, string>();
  for (const a of ACTIONS) {
    const k = overrides[a] ?? map.actions[a].keys[0];
    if (k !== undefined) out.set(a, k);
  }
  return out;
}

/**
 * Lọc dữ liệu phím người chơi (F13 FR2, FR4): bỏ action không đổi được, giá trị không phải chuỗi,
 * phím cấm, và mục làm hai action cùng một phím chính (mục sau theo thứ tự `ACTIONS` bị bỏ).
 * Chịu mọi đầu vào xấu, không văng lỗi.
 */
export function sanitizeKeyBindings(
  raw: unknown,
  map: InputMapData,
  tuning: RemapTuning,
): KeyBindings {
  const out: KeyBindings = {};
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return out;
  const o = raw as Record<string, unknown>;
  const reserved = new Set(tuning.reservedKeys);
  for (const a of ACTIONS) {
    const v = o[a];
    if (!tuning.remappable.includes(a)) continue;
    if (typeof v !== 'string' || v.length === 0 || reserved.has(v)) continue;
    out[a] = v;
  }
  // Mỗi vòng bỏ một mục gây trùng phím chính; dừng khi không còn trùng.
  for (;;) {
    const owner = new Map<string, Action>();
    let dropped = false;
    for (const [a, k] of primaries(map, out)) {
      const other = owner.get(k);
      if (other === undefined) {
        owner.set(k, a);
        continue;
      }
      const victim = out[a] !== undefined ? a : other;
      if (out[victim] === undefined) continue;
      delete out[victim];
      dropped = true;
      break;
    }
    if (!dropped) return out;
  }
}

/** Bản đồ input mới theo tùy chỉnh người chơi; không sửa `map` gốc (F13 FR2, Q2). */
export function applyKeyBindings(
  map: InputMapData,
  overrides: KeyBindings,
  tuning: RemapTuning,
): InputMapData {
  const clean = sanitizeKeyBindings(overrides, map, tuning);
  const taken = new Set(primaries(map, clean).values());
  const actions = {} as InputMapData['actions'];
  for (const a of ACTIONS) {
    const b = map.actions[a];
    const mine = clean[a];
    const keys =
      mine !== undefined
        ? [mine, ...b.keys.slice(1).filter((k) => !taken.has(k))]
        : b.keys.filter((k, i) => i === 0 || !taken.has(k));
    actions[a] = { keys, buttons: [...b.buttons], axes: b.axes.map((x) => ({ ...x })) };
  }
  return { deadzone: map.deadzone, actions };
}

/**
 * Gán `code` cho `action` (F13 FR3, Q3). Phím đang là phím chính của action khác thì hai bên hoán
 * đổi. `null` nếu action không đổi được, phím bị cấm, hoặc phím thuộc action cố định.
 */
export function rebind(
  overrides: KeyBindings,
  action: Action,
  code: string,
  map: InputMapData,
  tuning: RemapTuning,
): KeyBindings | null {
  if (!tuning.remappable.includes(action) || tuning.reservedKeys.includes(code)) return null;
  const current = primaries(map, sanitizeKeyBindings(overrides, map, tuning));
  const mine = current.get(action);
  if (mine === code) return sanitizeKeyBindings(overrides, map, tuning);
  const next: KeyBindings = { ...overrides, [action]: code };
  for (const [other, k] of current) {
    if (other === action || k !== code) continue;
    if (!tuning.remappable.includes(other) || mine === undefined) return null;
    next[other] = mine;
  }
  return sanitizeKeyBindings(next, map, tuning);
}

/** Phím chính đang hiệu lực của action (để hiển thị trong menu). */
export function primaryKey(map: InputMapData, action: Action): string | undefined {
  return map.actions[action].keys[0];
}
