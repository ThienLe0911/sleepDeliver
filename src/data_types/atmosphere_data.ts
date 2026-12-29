import { asArray, asNumber, asObject, asString, field } from '../core/data/validate';

export interface MoodNpc {
  actor: string;
  clip: string;
  x: number;
  facing: 1 | -1;
}

export interface MoodCritter {
  x: number;
  rangePx: number;
}

/** Sắc thái một phòng (F22 FR4): màu nhuộm các lớp nền, sương, tia sáng, hạt bay, vật trang trí. */
export interface RoomMood {
  titleKey: string;
  skyTint: string;
  farTint: string;
  nearTint: string;
  /** Ánh sáng nền chiếu lên nhân vật và khối chơi. */
  ambient: string;
  fogColor: string;
  fogAlpha: number;
  rayColor: string;
  rayAlpha: number;
  /** Bóng tán lá (F28): màu nhân vào cảnh, độ đậm sau và trước nhân vật. */
  shadeColor: string;
  shadeBack: number;
  shadeFront: number;
  /** Độ sáng cột nắng; 0 là không có. */
  shaftAlpha: number;
  fireflyColor: string;
  fireflies: number;
  leafColor: string;
  leaves: number;
  /** Dịch ngang các lớp nền để mỗi phòng một khung cảnh. */
  offsetPx: number;
  gateColor: string;
  water: boolean;
  npcs: MoodNpc[];
  critters: MoodCritter[];
}

export interface AtmosphereSet {
  rooms: Record<string, RoomMood>;
  /** Dùng cho phòng thử không khai báo riêng. */
  fallback: RoomMood;
}

const HEX = /^#[0-9a-f]{6}$/i;
const COLOR_FIELDS = [
  'skyTint',
  'farTint',
  'nearTint',
  'ambient',
  'fogColor',
  'rayColor',
  'shadeColor',
  'fireflyColor',
  'leafColor',
  'gateColor',
] as const;

export function validateMood(m: RoomMood, path: string): string[] {
  const errors: string[] = [];
  for (const k of COLOR_FIELDS) if (!HEX.test(m[k])) errors.push(`${path}.${k}: cần dạng #rrggbb`);
  for (const k of ['fogAlpha', 'rayAlpha', 'shadeBack', 'shadeFront', 'shaftAlpha'] as const) {
    if (!(m[k] >= 0 && m[k] <= 1)) errors.push(`${path}.${k}: phải trong [0, 1]`);
  }
  for (const k of ['fireflies', 'leaves'] as const) {
    if (!(Number.isInteger(m[k]) && m[k] >= 0)) errors.push(`${path}.${k}: số nguyên >= 0`);
  }
  m.critters.forEach((c, i) => {
    if (!(c.rangePx > 0)) errors.push(`${path}.critters[${i}].rangePx: phải > 0`);
  });
  return errors;
}

function parseMood(raw: unknown, file: string, path: string): RoomMood {
  const o = asObject(raw, file, path);
  const s = (k: string): string => asString(field(o, k, file, path), file, `${path}.${k}`);
  const n = (k: string): number => asNumber(field(o, k, file, path), file, `${path}.${k}`);
  return {
    titleKey: s('titleKey'),
    skyTint: s('skyTint'),
    farTint: s('farTint'),
    nearTint: s('nearTint'),
    ambient: s('ambient'),
    fogColor: s('fogColor'),
    fogAlpha: n('fogAlpha'),
    rayColor: s('rayColor'),
    rayAlpha: n('rayAlpha'),
    shadeColor: s('shadeColor'),
    shadeBack: n('shadeBack'),
    shadeFront: n('shadeFront'),
    shaftAlpha: n('shaftAlpha'),
    fireflyColor: s('fireflyColor'),
    fireflies: n('fireflies'),
    leafColor: s('leafColor'),
    leaves: n('leaves'),
    offsetPx: n('offsetPx'),
    gateColor: s('gateColor'),
    water: o['water'] === true,
    npcs: asArray(field(o, 'npcs', file, path), file, `${path}.npcs`).map((v, i): MoodNpc => {
      const p = `${path}.npcs[${i}]`;
      const c = asObject(v, file, p);
      return {
        actor: asString(field(c, 'actor', file, p), file, `${p}.actor`),
        clip: asString(field(c, 'clip', file, p), file, `${p}.clip`),
        x: asNumber(field(c, 'x', file, p), file, `${p}.x`),
        facing: asNumber(field(c, 'facing', file, p), file, `${p}.facing`) < 0 ? -1 : 1,
      };
    }),
    critters: asArray(field(o, 'critters', file, path), file, `${path}.critters`).map(
      (v, i): MoodCritter => {
        const p = `${path}.critters[${i}]`;
        const c = asObject(v, file, p);
        return {
          x: asNumber(field(c, 'x', file, p), file, `${p}.x`),
          rangePx: asNumber(field(c, 'rangePx', file, p), file, `${p}.rangePx`),
        };
      },
    ),
  };
}

export function loadAtmosphere(raw: unknown, file = 'atmosphere.json'): AtmosphereSet {
  const root = asObject(raw, file, '$');
  const rooms: Record<string, RoomMood> = {};
  for (const [id, v] of Object.entries(asObject(field(root, 'rooms', file, '$'), file, '$.rooms')))
    rooms[id] = parseMood(v, file, `$.rooms.${id}`);
  const set = {
    rooms,
    fallback: parseMood(field(root, 'fallback', file, '$'), file, '$.fallback'),
  };
  const errors = [
    ...Object.entries(rooms).flatMap(([id, m]) => validateMood(m, `$.rooms.${id}`)),
    ...validateMood(set.fallback, '$.fallback'),
  ];
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return set;
}
