import { asArray, asNumber, asObject, field } from '../core/data/validate';

export interface ShotKeyframe {
  atS: number;
  /** Lệch so với mốc (tâm boss) theo thế giới. */
  dx: number;
  dy: number;
  zoom: number;
}

export interface ShotData {
  keyframes: ShotKeyframe[];
}

export const SHOT_MIN_S = 4;
export const SHOT_MAX_S = 6;

export function shotDurationS(s: ShotData): number {
  return s.keyframes[s.keyframes.length - 1]?.atS ?? 0;
}

export function validateShot(id: string, s: ShotData): string[] {
  const e: string[] = [];
  if (s.keyframes.length < 2) e.push(`shots.${id}.keyframes phải có >= 2 khung`);
  s.keyframes.forEach((k, i) => {
    const prev = s.keyframes[i - 1];
    if (i === 0 && k.atS !== 0) e.push(`shots.${id}.keyframes[0].atS phải = 0`);
    if (prev && !(k.atS > prev.atS)) e.push(`shots.${id}.keyframes[${i}].atS phải tăng dần`);
    if (!(k.zoom > 0)) e.push(`shots.${id}.keyframes[${i}].zoom phải > 0`);
  });
  const d = shotDurationS(s);
  if (d < SHOT_MIN_S || d > SHOT_MAX_S) {
    e.push(`shots.${id} dài ${d} s, phải trong [${SHOT_MIN_S}, ${SHOT_MAX_S}] s`);
  }
  return e;
}

export function loadShots(raw: unknown, file = 'cinematic_shots.json'): Record<string, ShotData> {
  const o = asObject(raw, file, '$');
  const shotsRaw = asObject(field(o, 'shots', file, '$'), file, '$.shots');
  const out: Record<string, ShotData> = {};
  const errors: string[] = [];
  for (const [id, v] of Object.entries(shotsRaw)) {
    const q = `$.shots.${id}`;
    const so = asObject(v, file, q);
    const shot: ShotData = {
      keyframes: asArray(field(so, 'keyframes', file, q), file, `${q}.keyframes`).map((k, i) => {
        const kq = `${q}.keyframes[${i}]`;
        const ko = asObject(k, file, kq);
        const n = (key: string): number => asNumber(field(ko, key, file, kq), file, `${kq}.${key}`);
        return { atS: n('atS'), dx: n('dx'), dy: n('dy'), zoom: n('zoom') };
      }),
    };
    errors.push(...validateShot(id, shot));
    out[id] = shot;
  }
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return out;
}
