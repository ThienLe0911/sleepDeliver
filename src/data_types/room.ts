import { asArray, asNumber, asObject, asString, field } from '../core/data/validate';
import type { Rect } from '../core/physics/solid_world';

export interface RoomData {
  id: string;
  widthPx: number;
  heightPx: number;
  spawn: { x: number; y: number };
  solids: Rect[];
}

export function loadRoom(raw: unknown, file = 'room.json'): RoomData {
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
    solids: asArray(field(o, 'solids', file, '$'), file, '$.solids').map((s, i) => {
      const q = `$.solids[${i}]`;
      const r = asObject(s, file, q);
      return {
        x: asNumber(field(r, 'x', file, q), file, `${q}.x`),
        y: asNumber(field(r, 'y', file, q), file, `${q}.y`),
        w: asNumber(field(r, 'w', file, q), file, `${q}.w`),
        h: asNumber(field(r, 'h', file, q), file, `${q}.h`),
      };
    }),
  };
}
