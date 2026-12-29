import { OBSTACLE_KINDS, type ObstacleKind } from './train_set_data';
import { asArray, asNumber, asObject, asString, field } from '../core/data/validate';

export interface RingPatternData {
  type: 'ticketPunchRing';
  ringCount: number;
  ringRadiusPx: number;
  ringHeightPx: number;
  /** Số nhịp từ lúc vòng hiện báo tới lúc gây sát thương. */
  telegraphTicks: number;
  activeS: number;
  damage: number;
  knockbackPxS: number;
  hitStopS: number;
  shakeStrength: number;
}

export interface RestPatternData {
  type: 'rest';
  durationS: number;
}

export interface ObstacleWavePatternData {
  type: 'obstacleWave';
  /** Chướng ngại lần lượt: `delayS` là khoảng chờ sau chướng ngại trước. */
  waves: { kind: ObstacleKind; delayS: number }[];
  /** Tốc độ chướng ngại lao về phía Lam (px/s). */
  speedPxS: number;
  damage: number;
  knockbackPxS: number;
  hitStopS: number;
  shakeStrength: number;
}

/** Sóng Rễ (F31 FR4): cột rễ nối nhau từ gốc trùm lan ra hai bên. */
export interface RootWavePatternData extends RootStrikeData {
  type: 'rootWave';
  /** Cột đầu cách tâm trùm bao xa và mỗi cột cách nhau bao nhiêu. */
  startPx: number;
  pitchPx: number;
  count: number;
  /** Cột sau trồi muộn hơn cột trước chừng này. */
  staggerS: number;
}

/** Răng Lược (F31 FR4): cột chẵn rồi cột lẻ, chừa khe an toàn. */
export interface RootCombPatternData extends RootStrikeData {
  type: 'rootComb';
  /** Nửa bề rộng vùng đánh, tính từ tâm trùm. */
  halfSpanPx: number;
  pitchPx: number;
  rounds: number;
}

interface RootStrikeData {
  widthPx: number;
  heightPx: number;
  telegraphTicks: number;
  activeS: number;
  damage: number;
  knockbackPxS: number;
  hitStopS: number;
  shakeStrength: number;
}

const STRIKE_KEYS = [
  'widthPx',
  'heightPx',
  'telegraphTicks',
  'activeS',
  'damage',
  'knockbackPxS',
  'hitStopS',
  'shakeStrength',
] as const;
const WAVE_KEYS = ['startPx', 'pitchPx', 'count', 'staggerS'] as const;
const COMB_KEYS = ['halfSpanPx', 'pitchPx', 'rounds'] as const;

export type PatternData =
  | RootWavePatternData
  | RootCombPatternData
  | RingPatternData
  | RestPatternData
  | ObstacleWavePatternData;

export interface BossPhaseData {
  id: string;
  /** Vào pha khi máu còn ≤ tỉ lệ này (pha đầu = 1). */
  enterAtHealthFraction: number;
  /** `train`: vào pha thì lên đoàn đảo trôi (F7b); còn lại đánh tại chỗ. */
  arena: 'station' | 'train';
  timeline: string[];
}

export interface BossData {
  id: string;
  /** Thua vì bị đánh hay vì đèn được thắp (ADR 015). */
  defeat: 'health' | 'lanterns';
  maxHealth: number;
  bodyWidthPx: number;
  bodyHeightPx: number;
  flashS: number;
  introShot: string;
  /** Độ dài một nhịp kim giây. */
  secondS: number;
  phases: BossPhaseData[];
  patterns: Record<string, PatternData>;
}

/** Trả danh sách lỗi (mỗi lỗi nêu tên trường). Rỗng nghĩa là hợp lệ. */
export function validateBossData(d: BossData): string[] {
  const e: string[] = [];
  if (d.id === '') e.push('id không được rỗng');
  if (!(d.maxHealth > 0)) e.push('maxHealth phải > 0');
  if (!(d.bodyWidthPx > 0)) e.push('bodyWidthPx phải > 0');
  if (!(d.bodyHeightPx > 0)) e.push('bodyHeightPx phải > 0');
  if (!(d.flashS >= 0)) e.push('flashS phải >= 0');
  if (!(d.secondS > 0)) e.push('secondS phải > 0');
  if (d.phases.length === 0) e.push('phases không được rỗng');
  d.phases.forEach((p, i) => {
    const q = `phases[${i}]`;
    if (p.timeline.length === 0) e.push(`${q}.timeline không được rỗng`);
    for (const id of p.timeline) {
      if (!(id in d.patterns)) e.push(`${q}.timeline có pattern lạ "${id}"`);
    }
    if (!(p.enterAtHealthFraction > 0 && p.enterAtHealthFraction <= 1)) {
      e.push(`${q}.enterAtHealthFraction phải thuộc (0, 1]`);
    }
    const prev = d.phases[i - 1];
    if (prev && !(p.enterAtHealthFraction < prev.enterAtHealthFraction)) {
      e.push(`${q}.enterAtHealthFraction phải nhỏ hơn pha trước`);
    }
  });
  for (const [id, p] of Object.entries(d.patterns)) {
    const q = `patterns.${id}`;
    if (p.type === 'rootWave' || p.type === 'rootComb') {
      const keys = [...STRIKE_KEYS, ...(p.type === 'rootWave' ? WAVE_KEYS : COMB_KEYS)];
      for (const k of keys)
        if (!((p as unknown as Record<string, number>)[k]! > 0)) e.push(`${q}.${k} phải > 0`);
      if (!Number.isInteger(p.telegraphTicks)) e.push(`${q}.telegraphTicks phải là số nguyên`);
    } else if (p.type === 'rest') {
      if (!(p.durationS > 0)) e.push(`${q}.durationS phải > 0`);
    } else if (p.type === 'obstacleWave') {
      if (p.waves.length === 0) e.push(`${q}.waves không được rỗng`);
      p.waves.forEach((w, i) => {
        if (!OBSTACLE_KINDS.includes(w.kind)) e.push(`${q}.waves[${i}].kind không hợp lệ`);
        if (!(w.delayS >= 0)) e.push(`${q}.waves[${i}].delayS phải >= 0`);
      });
      if (!(p.speedPxS > 0)) e.push(`${q}.speedPxS phải > 0`);
      if (!(p.damage > 0)) e.push(`${q}.damage phải > 0`);
      if (!(p.knockbackPxS >= 0)) e.push(`${q}.knockbackPxS phải >= 0`);
    } else {
      if (!Number.isInteger(p.ringCount) || p.ringCount < 1) e.push(`${q}.ringCount phải >= 1`);
      if (!(p.ringRadiusPx > 0)) e.push(`${q}.ringRadiusPx phải > 0`);
      if (!(p.ringHeightPx > 0)) e.push(`${q}.ringHeightPx phải > 0`);
      if (!Number.isInteger(p.telegraphTicks) || p.telegraphTicks < 1) {
        e.push(`${q}.telegraphTicks phải là số nguyên >= 1`);
      }
      if (!(p.activeS > 0)) e.push(`${q}.activeS phải > 0`);
      if (!(p.damage > 0)) e.push(`${q}.damage phải > 0`);
      if (!(p.knockbackPxS >= 0)) e.push(`${q}.knockbackPxS phải >= 0`);
    }
  }
  return e;
}

function loadPattern(raw: unknown, file: string, q: string): PatternData {
  const o = asObject(raw, file, q);
  const num = (k: string): number => asNumber(field(o, k, file, q), file, `${q}.${k}`);
  const type = asString(field(o, 'type', file, q), file, `${q}.type`);
  if (type === 'rootWave' || type === 'rootComb') {
    const keys = [...STRIKE_KEYS, ...(type === 'rootWave' ? WAVE_KEYS : COMB_KEYS)];
    return { type, ...Object.fromEntries(keys.map((k) => [k, num(k)])) } as unknown as PatternData;
  }
  if (type === 'rest') return { type, durationS: num('durationS') };
  if (type === 'obstacleWave') {
    return {
      type,
      waves: asArray(field(o, 'waves', file, q), file, `${q}.waves`).map((w, i) => {
        const wq = `${q}.waves[${i}]`;
        const wo = asObject(w, file, wq);
        return {
          kind: asString(field(wo, 'kind', file, wq), file, `${wq}.kind`) as ObstacleKind,
          delayS: asNumber(field(wo, 'delayS', file, wq), file, `${wq}.delayS`),
        };
      }),
      speedPxS: num('speedPxS'),
      damage: num('damage'),
      knockbackPxS: num('knockbackPxS'),
      hitStopS: num('hitStopS'),
      shakeStrength: num('shakeStrength'),
    };
  }
  if (type === 'ticketPunchRing') {
    return {
      type,
      ringCount: num('ringCount'),
      ringRadiusPx: num('ringRadiusPx'),
      ringHeightPx: num('ringHeightPx'),
      telegraphTicks: num('telegraphTicks'),
      activeS: num('activeS'),
      damage: num('damage'),
      knockbackPxS: num('knockbackPxS'),
      hitStopS: num('hitStopS'),
      shakeStrength: num('shakeStrength'),
    };
  }
  throw new Error(`${file}: ${q}.type "${type}" không hợp lệ`);
}

export function loadBossData(raw: unknown, file = 'boss.json'): BossData {
  const o = asObject(raw, file, '$');
  const num = (k: string): number => asNumber(field(o, k, file, '$'), file, `$.${k}`);
  const patternsRaw = asObject(field(o, 'patterns', file, '$'), file, '$.patterns');
  const patterns: Record<string, PatternData> = {};
  for (const [id, p] of Object.entries(patternsRaw)) {
    patterns[id] = loadPattern(p, file, `$.patterns.${id}`);
  }
  const phases = asArray(field(o, 'phases', file, '$'), file, '$.phases').map((p, i) => {
    const q = `$.phases[${i}]`;
    const po = asObject(p, file, q);
    const arena = asString(field(po, 'arena', file, q), file, `${q}.arena`);
    if (arena !== 'station' && arena !== 'train') {
      throw new Error(`${file}: ${q}.arena "${arena}" không hợp lệ`);
    }
    return {
      id: asString(field(po, 'id', file, q), file, `${q}.id`),
      enterAtHealthFraction: asNumber(
        field(po, 'enterAtHealthFraction', file, q),
        file,
        `${q}.enterAtHealthFraction`,
      ),
      arena,
      timeline: asArray(field(po, 'timeline', file, q), file, `${q}.timeline`).map((t, j) =>
        asString(t, file, `${q}.timeline[${j}]`),
      ),
    } satisfies BossPhaseData;
  });
  const data: BossData = {
    id: asString(field(o, 'id', file, '$'), file, '$.id'),
    defeat: o['defeat'] === 'lanterns' ? 'lanterns' : 'health',
    maxHealth: num('maxHealth'),
    bodyWidthPx: num('bodyWidthPx'),
    bodyHeightPx: num('bodyHeightPx'),
    flashS: num('flashS'),
    introShot: asString(field(o, 'introShot', file, '$'), file, '$.introShot'),
    secondS: num('secondS'),
    phases,
    patterns,
  };
  const errors = validateBossData(data);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return data;
}
