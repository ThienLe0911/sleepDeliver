import { asArray, asNumber, asObject, asString, field } from '../core/data/validate';

/** Quầng sáng phập phồng, tọa độ và cỡ theo phần trăm bề rộng/cao của tranh. */
export interface PrologueGlow {
  xPct: number;
  yPct: number;
  sizePct: number;
  color: string;
}

export interface PrologueScene {
  key: string;
  image: string;
  front: string;
  /** Độ trôi ngang của tranh nền; tiền cảnh trôi ngược và xa hơn. */
  driftPct: number;
  /** Màn dẹt cắt bớt tranh: 0 giữ mép đất, 1 giữ mép trời. */
  lift: number;
  glows: PrologueGlow[];
}

/** Chuyện mở đầu (F38). */
export interface PrologueData {
  charsPerS: number;
  fadeS: number;
  scenes: PrologueScene[];
}

export function loadPrologue(
  raw: unknown,
  hasKey: (key: string) => boolean,
  file = 'prologue.json',
): PrologueData {
  const root = asObject(raw, file, '$');
  const errors: string[] = [];
  const scenes = asArray(field(root, 'scenes', file, '$'), file, '$.scenes').map((v, i) => {
    const p = `$.scenes[${i}]`;
    const o = asObject(v, file, p);
    const str = (k: string): string => asString(field(o, k, file, p), file, `${p}.${k}`);
    const scene: PrologueScene = {
      key: str('key'),
      image: str('image'),
      front: str('front'),
      driftPct: asNumber(field(o, 'driftPct', file, p), file, `${p}.driftPct`),
      lift: asNumber(field(o, 'lift', file, p), file, `${p}.lift`),
      glows: asArray(field(o, 'glows', file, p), file, `${p}.glows`).map((g, j) => {
        const gp = `${p}.glows[${j}]`;
        const go = asObject(g, file, gp);
        const n = (k: string): number => asNumber(field(go, k, file, gp), file, `${gp}.${k}`);
        const glow = {
          xPct: n('xPct'),
          yPct: n('yPct'),
          sizePct: n('sizePct'),
          color: asString(field(go, 'color', file, gp), file, `${gp}.color`),
        };
        if (!(glow.sizePct > 0)) errors.push(`${gp}.sizePct: phải > 0`);
        return glow;
      }),
    };
    if (!(scene.lift >= 0 && scene.lift <= 1)) errors.push(`${p}.lift: phải trong 0..1`);
    if (!hasKey(scene.key)) errors.push(`${p}.key: "${scene.key}" không có trong text.csv`);
    return scene;
  });
  const n = (k: string): number => asNumber(field(root, k, file, '$'), file, `$.${k}`);
  const data = { charsPerS: n('charsPerS'), fadeS: n('fadeS'), scenes };
  if (!(data.charsPerS > 0)) errors.push('$.charsPerS: phải > 0');
  if (!(data.fadeS >= 0)) errors.push('$.fadeS: phải >= 0');
  if (scenes.length === 0) errors.push('$.scenes: phải có ít nhất một cảnh');
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return data;
}
