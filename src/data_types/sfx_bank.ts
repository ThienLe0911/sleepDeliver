import { asArray, asNumber, asObject, asString, field } from '../core/data/validate';

/** Mọi tiếng hiệu ứng của slice (F12 FR2). Thêm cue mới thì thêm vào đây và vào `sfx_bank.json`. */
export const SFX_CUE_IDS = [
  'swing',
  'hitLanded',
  'lanternSkill',
  'parry',
  'lamHurt',
  'lamDied',
  'enemySleep',
  'letterPickup',
  'benchSit',
  'bossDefeated',
  'boGlow',
  'uiConfirm',
  'footstepFloor',
  'footstepPuddle',
  'seedPickup',
  'heartGained',
  'relicPickup',
  'springBounce',
  'crumbleShake',
  'wingJump',
  'lampLit',
  'yawn',
  'rootRise',
  'vineShot',
  'splash',
  'spout',
  'fishSnap',
  'whaleCall',
  'pageFall',
  'oilBite',
  'boatBump',
  'hatSpin',
] as const;
export type SfxCueId = (typeof SFX_CUE_IDS)[number];

export const SFX_WAVES = ['sine', 'triangle', 'square', 'sawtooth', 'noise'] as const;
export type SfxWave = (typeof SFX_WAVES)[number];

/** Một tiếng tổng hợp: dao động (hoặc nhiễu qua bộ lọc) quét tần số `start → end` trong `durationS`. */
export interface SfxCue {
  id: SfxCueId;
  wave: SfxWave;
  freqStartHz: number;
  freqEndHz: number;
  durationS: number;
  attackS: number;
  /** Độ to của cue, [0, 1]; nhân với âm lượng người chơi chọn. */
  gain: number;
  /** Cùng cue không phát lại trong khoảng này. */
  minIntervalS: number;
}

export interface SfxBankData {
  /** Số tiếng đang ngân tối đa cùng lúc. */
  maxVoices: number;
  cues: SfxCue[];
}

export function validateSfxBank(d: SfxBankData): string[] {
  const e: string[] = [];
  if (!Number.isInteger(d.maxVoices) || d.maxVoices < 1) e.push('maxVoices phải là số nguyên >= 1');
  const seen = new Set<string>();
  d.cues.forEach((c, i) => {
    const p = `cues[${i}]`;
    if (!(SFX_CUE_IDS as readonly string[]).includes(c.id)) e.push(`${p}.id không hợp lệ`);
    if (seen.has(c.id)) e.push(`${p}.id trùng (${c.id})`);
    seen.add(c.id);
    if (!(SFX_WAVES as readonly string[]).includes(c.wave)) e.push(`${p}.wave không hợp lệ`);
    if (!(c.freqStartHz > 0)) e.push(`${p}.freqStartHz phải > 0`);
    if (!(c.freqEndHz > 0)) e.push(`${p}.freqEndHz phải > 0`);
    if (!(c.durationS > 0)) e.push(`${p}.durationS phải > 0`);
    if (!(c.attackS >= 0 && c.attackS < c.durationS))
      e.push(`${p}.attackS phải thuộc [0, durationS)`);
    if (!(c.gain >= 0 && c.gain <= 1)) e.push(`${p}.gain phải thuộc [0, 1]`);
    if (!(c.minIntervalS >= 0)) e.push(`${p}.minIntervalS phải >= 0`);
  });
  for (const id of SFX_CUE_IDS) if (!seen.has(id)) e.push(`thiếu cue ${id}`);
  return e;
}

export function loadSfxBank(raw: unknown, file = 'sfx_bank.json'): SfxBankData {
  const o = asObject(raw, file, '$');
  const cuesRaw = asArray(field(o, 'cues', file, '$'), file, '$.cues');
  const cues = cuesRaw.map((c, i): SfxCue => {
    const p = `$.cues[${i}]`;
    const co = asObject(c, file, p);
    const num = (k: string): number => asNumber(field(co, k, file, p), file, `${p}.${k}`);
    return {
      id: asString(field(co, 'id', file, p), file, `${p}.id`) as SfxCueId,
      wave: asString(field(co, 'wave', file, p), file, `${p}.wave`) as SfxWave,
      freqStartHz: num('freqStartHz'),
      freqEndHz: num('freqEndHz'),
      durationS: num('durationS'),
      attackS: num('attackS'),
      gain: num('gain'),
      minIntervalS: num('minIntervalS'),
    };
  });
  const data: SfxBankData = {
    maxVoices: asNumber(field(o, 'maxVoices', file, '$'), file, '$.maxVoices'),
    cues,
  };
  const errors = validateSfxBank(data);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return data;
}
