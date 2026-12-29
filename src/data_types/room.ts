import { asArray, asNumber, asObject, asString, field } from '../core/data/validate';
import type { Rect, Solid } from '../core/physics/solid_world';
import { loadRoomTrail, type RoomTrailData } from './room_trail';

export interface CameraZoneData {
  id: string;
  rect: Rect;
  zoom?: number;
  bounds?: Rect;
  letterbox: boolean;
}

export interface RoomLightData {
  id: string;
  x: number;
  y: number;
}

export interface RoomDummyData {
  id: string;
  x: number;
  y: number;
  /** Hình nộm có ra đòn báo hiệu để thử bị đánh (F3a FR7). */
  attacks: boolean;
}

export interface RoomEnemyData {
  id: string;
  /** Id quái trong `data/enemies/` (F4a). */
  kind: string;
  x: number;
  y: number;
  /** Đàn (F4b): các quái cùng id đàn lần lượt tấn công. */
  flock?: string;
}

export interface RoomBenchData {
  id: string;
  /** Giữa chân; y là mặt đất. */
  x: number;
  y: number;
}

export interface RoomLetterData {
  /** Id điểm đặt trong `letters.json`. */
  pickupId: string;
  /** Giữa chân; y là mặt đất. */
  x: number;
  y: number;
  /** Chỉ tới được bằng Bước Sương (F24 FR7). */
  mist?: true;
  /** Chỉ tới được bằng Dây Leo Đom Đóm (F32 FR4). */
  vine?: true;
  /** Chỉ tới được bằng Ghe Giấy (F35 FR3). */
  boat?: true;
}

export interface RoomBossData {
  id: string;
  x: number;
  y: number;
  /** Lam bước vào vùng này thì trận bắt đầu. */
  trigger: Rect;
}

/** Điểm Lam xuất hiện khi vào phòng từ một cửa (F10a FR1). */
export interface RoomEntryData {
  id: string;
  /** Giữa chân; y là mặt đất. */
  x: number;
  y: number;
  facing: -1 | 1;
}

/** Vùng dẫn sang phòng kề (F10a FR1). */
export interface RoomExitData {
  id: string;
  rect: Rect;
  toRoom: string;
  toEntry: string;
  /** Chỉ mở khi khu đã ngủ (Cổng Nguyệt, F24 FR6). */
  whenAsleep: boolean;
}

/** Loại mặt đất cho tiếng bước chân (F15 Q2). Thêm loại mới thì thêm vào đây và một cue. */
export const SURFACE_KINDS = ['floor', 'puddle'] as const;
export type SurfaceKind = (typeof SURFACE_KINDS)[number];

/** Vùng mặt đất có loại riêng (F15 FR1); chỗ không thuộc vùng nào là `floor`. */
export interface RoomSurfaceData {
  id: string;
  rect: Rect;
  kind: SurfaceKind;
}

export const DEFAULT_ZONE_ID = 'zone_rain_station';

export interface RoomData {
  id: string;
  widthPx: number;
  heightPx: number;
  spawn: { x: number; y: number };
  solids: Solid[];
  cameraZones: CameraZoneData[];
  /** Đèn ga (F2a); trống nếu phòng không có đèn. */
  lights: RoomLightData[];
  /** Hình nộm tập (F3a); trống nếu phòng không có. */
  dummies: RoomDummyData[];
  /** Quái (F4a); trống nếu phòng không có. */
  enemies: RoomEnemyData[];
  /** Ghế đá (F5b); trống nếu phòng không có. */
  benches: RoomBenchData[];
  /** Điểm đặt thư (F8); trống nếu phòng không có. */
  letters: RoomLetterData[];
  /** Điểm vào từ phòng kề (F10a); trống nếu phòng không nối với phòng nào. */
  entries: RoomEntryData[];
  /** Cửa thoát sang phòng kề (F10a). */
  exits: RoomExitData[];
  /** Vùng mặt đất (F15); trống thì mọi nơi là `floor`. */
  surfaces: RoomSurfaceData[];
  /** Vật cản và vật nhặt dọc đường (F23). */
  trail: RoomTrailData;
  /** Boss của phòng (F7a); không có thì phòng không có boss. */
  boss?: RoomBossData;
  /** Khu chứa phòng (F6a); mặc định khu Ga Tàu Mưa. */
  zoneId: string;
  /** Id cấu hình parallax trong `data/visuals/` (F2a); không có thì phòng không có nền. */
  visual?: string;
}

function loadRect(raw: unknown, file: string, q: string): Rect {
  const r = asObject(raw, file, q);
  return {
    x: asNumber(field(r, 'x', file, q), file, `${q}.x`),
    y: asNumber(field(r, 'y', file, q), file, `${q}.y`),
    w: asNumber(field(r, 'w', file, q), file, `${q}.w`),
    h: asNumber(field(r, 'h', file, q), file, `${q}.h`),
  };
}

function loadCameraZone(raw: unknown, file: string, q: string): CameraZoneData {
  const z = asObject(raw, file, q);
  const rect = loadRect(field(z, 'rect', file, q), file, `${q}.rect`);
  if (!(rect.w > 0 && rect.h > 0)) throw new Error(`${file}: ${q}.rect w và h phải > 0`);
  const zone: CameraZoneData = {
    id: asString(field(z, 'id', file, q), file, `${q}.id`),
    rect,
    letterbox: z['letterbox'] === true,
  };
  if ('zoom' in z) {
    zone.zoom = asNumber(z['zoom'], file, `${q}.zoom`);
    if (!(zone.zoom > 0)) throw new Error(`${file}: ${q}.zoom phải > 0`);
  }
  if ('bounds' in z) zone.bounds = loadRect(z['bounds'], file, `${q}.bounds`);
  return zone;
}

export function loadRoom(raw: unknown, file = 'room.json'): RoomData {
  const room = loadRoomRaw(raw, file);
  for (const [name, list] of [
    ['entries', room.entries],
    ['exits', room.exits],
    ['surfaces', room.surfaces],
  ] as const) {
    const seen = new Set<string>();
    list.forEach((item, i) => {
      if (seen.has(item.id)) throw new Error(`${file}: $.${name}[${i}].id trùng "${item.id}"`);
      seen.add(item.id);
    });
  }
  return room;
}

function loadRoomRaw(raw: unknown, file: string): RoomData {
  const o = asObject(raw, file, '$');
  const spawn = asObject(field(o, 'spawn', file, '$'), file, '$.spawn');
  return {
    id: asString(field(o, 'id', file, '$'), file, '$.id'),
    widthPx: asNumber(field(o, 'widthPx', file, '$'), file, '$.widthPx'),
    heightPx: asNumber(field(o, 'heightPx', file, '$'), file, '$.heightPx'),
    spawn: {
      x: asNumber(field(spawn, 'x', file, '$.spawn'), file, '$.spawn.x'),
      y: asNumber(field(spawn, 'y', file, '$.spawn'), file, '$.spawn.y'),
    },
    solids: asArray(field(o, 'solids', file, '$'), file, '$.solids').map((s, i): Solid => {
      const rect = loadRect(s, file, `$.solids[${i}]`);
      const so = asObject(s, file, `$.solids[${i}]`);
      if (so['thicket'] === true) return { ...rect, thicket: true };
      if (so['oneWay'] !== true) return rect;
      return so['bough'] === true
        ? { ...rect, oneWay: true, bough: true }
        : { ...rect, oneWay: true };
    }),
    cameraZones:
      'cameraZones' in o
        ? asArray(o['cameraZones'], file, '$.cameraZones').map((z, i) =>
            loadCameraZone(z, file, `$.cameraZones[${i}]`),
          )
        : [],
    lights:
      'lights' in o
        ? asArray(o['lights'], file, '$.lights').map((l, i) => {
            const q = `$.lights[${i}]`;
            const lo = asObject(l, file, q);
            return {
              id: asString(field(lo, 'id', file, q), file, `${q}.id`),
              x: asNumber(field(lo, 'x', file, q), file, `${q}.x`),
              y: asNumber(field(lo, 'y', file, q), file, `${q}.y`),
            };
          })
        : [],
    dummies:
      'dummies' in o
        ? asArray(o['dummies'], file, '$.dummies').map((d, i) => {
            const q = `$.dummies[${i}]`;
            const dobj = asObject(d, file, q);
            return {
              id: asString(field(dobj, 'id', file, q), file, `${q}.id`),
              x: asNumber(field(dobj, 'x', file, q), file, `${q}.x`),
              y: asNumber(field(dobj, 'y', file, q), file, `${q}.y`),
              attacks: dobj['attacks'] === true,
            };
          })
        : [],
    enemies:
      'enemies' in o
        ? asArray(o['enemies'], file, '$.enemies').map((en, i) => {
            const q = `$.enemies[${i}]`;
            const eo = asObject(en, file, q);
            return {
              id: asString(field(eo, 'id', file, q), file, `${q}.id`),
              kind: asString(field(eo, 'kind', file, q), file, `${q}.kind`),
              x: asNumber(field(eo, 'x', file, q), file, `${q}.x`),
              y: asNumber(field(eo, 'y', file, q), file, `${q}.y`),
              ...('flock' in eo ? { flock: asString(eo['flock'], file, `${q}.flock`) } : {}),
            };
          })
        : [],
    benches:
      'benches' in o
        ? asArray(o['benches'], file, '$.benches').map((b, i) => {
            const q = `$.benches[${i}]`;
            const bo = asObject(b, file, q);
            return {
              id: asString(field(bo, 'id', file, q), file, `${q}.id`),
              x: asNumber(field(bo, 'x', file, q), file, `${q}.x`),
              y: asNumber(field(bo, 'y', file, q), file, `${q}.y`),
            };
          })
        : [],
    letters:
      'letters' in o
        ? asArray(o['letters'], file, '$.letters').map((l, i) => {
            const q = `$.letters[${i}]`;
            const lo = asObject(l, file, q);
            return {
              pickupId: asString(field(lo, 'pickupId', file, q), file, `${q}.pickupId`),
              x: asNumber(field(lo, 'x', file, q), file, `${q}.x`),
              y: asNumber(field(lo, 'y', file, q), file, `${q}.y`),
              ...(lo['mist'] === true ? { mist: true as const } : {}),
              ...(lo['vine'] === true ? { vine: true as const } : {}),
              ...(lo['boat'] === true ? { boat: true as const } : {}),
            };
          })
        : [],
    entries:
      'entries' in o
        ? asArray(o['entries'], file, '$.entries').map((e, i) => {
            const q = `$.entries[${i}]`;
            const eo = asObject(e, file, q);
            const facing = asNumber(field(eo, 'facing', file, q), file, `${q}.facing`);
            if (facing !== 1 && facing !== -1)
              throw new Error(`${file}: ${q}.facing phải là 1 hoặc -1`);
            return {
              id: asString(field(eo, 'id', file, q), file, `${q}.id`),
              x: asNumber(field(eo, 'x', file, q), file, `${q}.x`),
              y: asNumber(field(eo, 'y', file, q), file, `${q}.y`),
              facing,
            };
          })
        : [],
    exits:
      'exits' in o
        ? asArray(o['exits'], file, '$.exits').map((e, i) => {
            const q = `$.exits[${i}]`;
            const eo = asObject(e, file, q);
            const rect = loadRect(field(eo, 'rect', file, q), file, `${q}.rect`);
            if (!(rect.w > 0 && rect.h > 0)) throw new Error(`${file}: ${q}.rect w và h phải > 0`);
            return {
              id: asString(field(eo, 'id', file, q), file, `${q}.id`),
              rect,
              toRoom: asString(field(eo, 'toRoom', file, q), file, `${q}.toRoom`),
              toEntry: asString(field(eo, 'toEntry', file, q), file, `${q}.toEntry`),
              whenAsleep: eo['whenAsleep'] === true,
            };
          })
        : [],
    surfaces:
      'surfaces' in o
        ? asArray(o['surfaces'], file, '$.surfaces').map((s, i) => {
            const q = `$.surfaces[${i}]`;
            const so = asObject(s, file, q);
            const rect = loadRect(field(so, 'rect', file, q), file, `${q}.rect`);
            if (!(rect.w > 0 && rect.h > 0)) throw new Error(`${file}: ${q}.rect w và h phải > 0`);
            const kind = asString(field(so, 'kind', file, q), file, `${q}.kind`);
            if (!(SURFACE_KINDS as readonly string[]).includes(kind))
              throw new Error(`${file}: ${q}.kind không hợp lệ "${kind}"`);
            return {
              id: asString(field(so, 'id', file, q), file, `${q}.id`),
              rect,
              kind: kind as SurfaceKind,
            };
          })
        : [],
    trail: loadRoomTrail(o, file),
    zoneId: 'zoneId' in o ? asString(o['zoneId'], file, '$.zoneId') : DEFAULT_ZONE_ID,
    ...('boss' in o
      ? {
          boss: (() => {
            const bo = asObject(o['boss'], file, '$.boss');
            return {
              id: asString(field(bo, 'id', file, '$.boss'), file, '$.boss.id'),
              x: asNumber(field(bo, 'x', file, '$.boss'), file, '$.boss.x'),
              y: asNumber(field(bo, 'y', file, '$.boss'), file, '$.boss.y'),
              trigger: loadRect(field(bo, 'trigger', file, '$.boss'), file, '$.boss.trigger'),
            };
          })(),
        }
      : {}),
    ...('visual' in o ? { visual: asString(o['visual'], file, '$.visual') } : {}),
  };
}
