import type { Rect } from '../core/physics/solid_world';
import type { CameraZoneData } from '../data_types/room';

export interface Point {
  x: number;
  y: number;
}

export function containsPoint(r: Rect, p: Point): boolean {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function area(r: Rect): number {
  return r.w * r.h;
}

/** Tập vùng camera của một phòng. Vùng nhỏ nhất thắng; bằng nhau thì vùng khai báo sau (BR5). */
export class CameraZones {
  constructor(private readonly zones: CameraZoneData[]) {}

  at(p: Point): CameraZoneData | null {
    let best: CameraZoneData | null = null;
    for (const z of this.zones) {
      if (!containsPoint(z.rect, p)) continue;
      if (best === null || area(z.rect) <= area(best.rect)) best = z;
    }
    return best;
  }
}
