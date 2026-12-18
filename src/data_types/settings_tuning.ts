import { asNumber, asObject, field } from '../core/data/validate';

export interface SettingsTuning {
  /** Bước của thanh trượt âm lượng trong menu. */
  volumeStep: number;
  /** Thời gian mờ khi đổi âm lượng nhạc (giây). */
  volumeFadeS: number;
  defaultMusicVolume: number;
  defaultSfxVolume: number;
}

const FIELDS: (keyof SettingsTuning)[] = [
  'volumeStep',
  'volumeFadeS',
  'defaultMusicVolume',
  'defaultSfxVolume',
];

export function validateSettingsTuning(t: SettingsTuning): string[] {
  const e: string[] = [];
  if (!(t.volumeStep > 0 && t.volumeStep <= 1)) e.push('volumeStep phải thuộc (0, 1]');
  if (!(t.volumeFadeS >= 0)) e.push('volumeFadeS phải >= 0');
  for (const k of ['defaultMusicVolume', 'defaultSfxVolume'] as const) {
    if (!(t[k] >= 0 && t[k] <= 1)) e.push(`${k} phải thuộc [0, 1]`);
  }
  return e;
}

export function loadSettingsTuning(raw: unknown, file = 'settings_tuning.json'): SettingsTuning {
  const o = asObject(raw, file, '$');
  const out = {} as Record<string, number>;
  for (const k of FIELDS) out[k] = asNumber(field(o, k, file, '$'), file, `$.${k}`);
  const t = out as unknown as SettingsTuning;
  const errors = validateSettingsTuning(t);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return t;
}
