import { asArray, asNumber, asObject, asString, field } from '../core/data/validate';

export interface BlurLevel {
  level: number;
  quality: number;
  offsetPx: number;
  strength: number;
  steps: number;
}

export interface ParallaxLayer {
  id: string;
  /** Âm là phía sau, 0 là lớp chơi, dương là tiền cảnh (architecture §3). */
  depth: number;
  scrollScaleX: number;
  scrollScaleY: number;
  /** 0 là nét; còn lại phải có trong `blurLevels`. */
  blurLevel: number;
  texture: string;
  autoScrollPxPerS: number;
  repeatX: boolean;
}

export interface ParallaxTuning {
  blurLevels: BlurLevel[];
  layers: ParallaxLayer[];
}

/** Trả danh sách lỗi (BR7), mỗi lỗi nêu tên trường. Rỗng nghĩa là hợp lệ. */
export function validateParallaxTuning(t: ParallaxTuning, textureIds: string[]): string[] {
  const errors: string[] = [];
  const levels = new Set(t.blurLevels.map((b) => b.level));
  const seenDepth = new Set<number>();
  for (const l of t.layers) {
    const who = `layers[${l.id}]`;
    if (seenDepth.has(l.depth)) errors.push(`${who}.depth trùng với lớp khác (${l.depth})`);
    seenDepth.add(l.depth);
    if (!(l.scrollScaleX >= 0)) errors.push(`${who}.scrollScaleX phải >= 0`);
    if (!(l.scrollScaleY >= 0)) errors.push(`${who}.scrollScaleY phải >= 0`);
    if (l.blurLevel !== 0 && !levels.has(l.blurLevel)) {
      errors.push(`${who}.blurLevel ${l.blurLevel} không có trong blurLevels`);
    }
    if (!textureIds.includes(l.texture)) {
      errors.push(`${who}.texture "${l.texture}" không có trong sprite_manifest`);
    }
  }
  for (const b of t.blurLevels) {
    if (!(b.level > 0)) errors.push(`blurLevels.level phải > 0 (${b.level})`);
    if (!(b.strength >= 0)) errors.push(`blurLevels[${b.level}].strength phải >= 0`);
    if (!(b.steps >= 1)) errors.push(`blurLevels[${b.level}].steps phải >= 1`);
  }
  return errors;
}

export function loadParallaxTuning(
  raw: unknown,
  textureIds: string[],
  file = 'parallax.json',
): ParallaxTuning {
  const root = asObject(raw, file, '$');
  const blurLevels = asArray(field(root, 'blurLevels', file, '$'), file, '$.blurLevels').map(
    (v, i): BlurLevel => {
      const p = `$.blurLevels[${i}]`;
      const o = asObject(v, file, p);
      const n = (k: string): number => asNumber(field(o, k, file, p), file, `${p}.${k}`);
      return {
        level: n('level'),
        quality: n('quality'),
        offsetPx: n('offsetPx'),
        strength: n('strength'),
        steps: n('steps'),
      };
    },
  );
  const layers = asArray(field(root, 'layers', file, '$'), file, '$.layers').map(
    (v, i): ParallaxLayer => {
      const p = `$.layers[${i}]`;
      const o = asObject(v, file, p);
      const n = (k: string): number => asNumber(field(o, k, file, p), file, `${p}.${k}`);
      return {
        id: asString(field(o, 'id', file, p), file, `${p}.id`),
        depth: n('depth'),
        scrollScaleX: n('scrollScaleX'),
        scrollScaleY: n('scrollScaleY'),
        blurLevel: n('blurLevel'),
        texture: asString(field(o, 'texture', file, p), file, `${p}.texture`),
        autoScrollPxPerS: 'autoScrollPxPerS' in o ? n('autoScrollPxPerS') : 0,
        repeatX: o['repeatX'] === true,
      };
    },
  );
  const tuning: ParallaxTuning = { blurLevels, layers };
  const errors = validateParallaxTuning(tuning, textureIds);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return tuning;
}
