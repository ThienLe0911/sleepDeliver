import { asArray, asNumber, asObject, asString, field } from '../core/data/validate';
import type { Rect } from '../core/physics/solid_world';

export interface TrailPoint {
  x: number;
  y: number;
}

/** Đảo trôi: mép trái trên của bệ đi từ `from` tới `to` rồi quay lại trong `periodS`. */
export interface MoverData {
  id: string;
  w: number;
  from: TrailPoint;
  to: TrailPoint;
  periodS: number;
  /** Lệch nhịp ban đầu, 0..1 chu kỳ. */
  phase: number;
}

/** Bệ mục: đứng lên thì rung rồi sụp. */
export interface CrumbleData {
  id: string;
  x: number;
  y: number;
  w: number;
}

/** Nấm nảy: tâm chân nấm. */
export interface SpringData {
  id: string;
  x: number;
  y: number;
}

export interface ThornData {
  id: string;
  rect: Rect;
}

export interface SeedData {
  id: string;
  x: number;
  y: number;
  /** Chỉ tới được bằng Bước Sương. */
  mist: boolean;
  /** Chỉ tới được bằng Dây Leo Đom Đóm (F32 FR4). */
  vine?: true;
  /** Chỉ tới được bằng Ghe Giấy (F35 FR3). */
  boat?: true;
}

/** Mặt nước (ADR 016): `y` là mặt, nước đầy tới đáy phòng. */
export interface WaterData {
  id: string;
  x: number;
  y: number;
  w: number;
}

/** Đèn lồng tắt (F30 FR3); `phase` là pha trùm mà đèn này thức, vắng thì là đèn dọc đường. */
export interface LanternData {
  id: string;
  /** Giữa đáy đèn. */
  x: number;
  y: number;
  phase?: number;
}

/** Nụ dây leo: điểm móc của Dây Leo Đom Đóm (F32). */
export interface HookData {
  id: string;
  x: number;
  y: number;
}

/** Kỹ năng đặt trong phòng (miếu đom đóm). */
export interface RelicData {
  ability: string;
  x: number;
  y: number;
}

/** Bùa rừng giấu trong hốc (F26). */
export interface CharmSpotData {
  id: string;
  /** Giữa chân; y là mặt đất. */
  x: number;
  y: number;
}

export interface RoomTrailData {
  movers: MoverData[];
  crumbles: CrumbleData[];
  springs: SpringData[];
  thorns: ThornData[];
  seeds: SeedData[];
  relics: RelicData[];
  charms: CharmSpotData[];
  lanterns: LanternData[];
  hooks: HookData[];
  waters: WaterData[];
  /** Phòng nhiều tầng: rơi sâu mà bên dưới có đất thì chỉ rơi xuống tầng dưới (F24 FR4). */
  softFall: boolean;
}

export const emptyTrail = (): RoomTrailData => ({
  movers: [],
  crumbles: [],
  springs: [],
  thorns: [],
  seeds: [],
  relics: [],
  charms: [],
  lanterns: [],
  hooks: [],
  waters: [],
  softFall: false,
});

/** Đọc các trường đường rừng của một phòng; vắng trường nào thì trường đó rỗng (F23 FR8). */
export function loadRoomTrail(o: Record<string, unknown>, file: string): RoomTrailData {
  const list = <T>(name: string, read: (r: Reader) => T): T[] =>
    name in o
      ? asArray(o[name], file, `$.${name}`).map((v, i) =>
          read(new Reader(asObject(v, file, `$.${name}[${i}]`), file, `$.${name}[${i}]`)),
        )
      : [];
  const trail: RoomTrailData = {
    movers: list('movers', (r) => ({
      id: r.text('id'),
      w: r.positive('w'),
      from: r.child('from').point(),
      to: r.child('to').point(),
      periodS: r.positive('periodS'),
      phase: r.has('phase') ? r.num('phase') : 0,
    })),
    crumbles: list('crumbles', (r) => ({ id: r.text('id'), ...r.point(), w: r.positive('w') })),
    springs: list('springs', (r) => ({ id: r.text('id'), ...r.point() })),
    thorns: list('thorns', (r) => {
      const q = r.child('rect');
      return { id: r.text('id'), rect: { ...q.point(), w: q.positive('w'), h: q.positive('h') } };
    }),
    seeds: list('seeds', (r) => ({
      id: r.text('id'),
      ...r.point(),
      mist: r.has('mist'),
      ...(r.has('vine') ? { vine: true as const } : {}),
      ...(r.has('boat') ? { boat: true as const } : {}),
    })),
    relics: list('relics', (r) => ({ ability: r.text('ability'), ...r.point() })),
    charms: list('charms', (r) => ({ id: r.text('id'), ...r.point() })),
    lanterns: list('lanterns', (r) => ({
      id: r.text('id'),
      ...r.point(),
      ...(r.has('phase') ? { phase: r.num('phase') } : {}),
    })),
    hooks: list('hooks', (r) => ({ id: r.text('id'), ...r.point() })),
    waters: list('waters', (r) => ({ id: r.text('id'), ...r.point(), w: r.positive('w') })),
    softFall: o['softFall'] === true,
  };
  for (const name of [
    'movers',
    'crumbles',
    'springs',
    'thorns',
    'seeds',
    'charms',
    'lanterns',
    'hooks',
    'waters',
  ] as const) {
    const seen = new Set<string>();
    trail[name].forEach((item, i) => {
      if (seen.has(item.id)) throw new Error(`${file}: $.${name}[${i}].id trùng "${item.id}"`);
      seen.add(item.id);
    });
  }
  return trail;
}

class Reader {
  constructor(
    private readonly o: Record<string, unknown>,
    private readonly file: string,
    private readonly path: string,
  ) {}

  has(k: string): boolean {
    return k in this.o;
  }

  num(k: string): number {
    return asNumber(field(this.o, k, this.file, this.path), this.file, `${this.path}.${k}`);
  }

  positive(k: string): number {
    const v = this.num(k);
    if (!(v > 0)) throw new Error(`${this.file}: ${this.path}.${k} phải > 0`);
    return v;
  }

  text(k: string): string {
    return asString(field(this.o, k, this.file, this.path), this.file, `${this.path}.${k}`);
  }

  point(): TrailPoint {
    return { x: this.num('x'), y: this.num('y') };
  }

  child(k: string): Reader {
    const q = `${this.path}.${k}`;
    return new Reader(asObject(field(this.o, k, this.file, this.path), this.file, q), this.file, q);
  }
}
