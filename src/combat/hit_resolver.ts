import type { Body, Rect } from '../core/physics/solid_world';
import type { AttackInfo, Faction } from './attack_info';

const HALF = 0.5;

export interface Hitbox {
  rect: Rect;
  info: AttackInfo;
}

export interface Hurtbox {
  id: string;
  faction: Faction;
  rect: Rect;
}

export interface HitEvent {
  hitbox: Hitbox;
  hurtbox: Hurtbox;
}

/** Thân (x giữa chân, y chân) → chữ nhật hurtbox. */
export function bodyRect(b: Body): Rect {
  return { x: b.x - b.w * HALF, y: b.y - b.h, w: b.w, h: b.h };
}

/** Hitbox phía trước: `reachPx` tính từ mép thân, đáy cách chân `bottomOffsetPx`. */
export function attackRect(
  b: Body,
  facing: 1 | -1,
  reachPx: number,
  heightPx: number,
  bottomOffsetPx: number,
): Rect {
  const x = facing > 0 ? b.x + b.w * HALF : b.x - b.w * HALF - reachPx;
  return { x, y: b.y - bottomOffsetPx - heightPx, w: reachPx, h: heightPx };
}

function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Phân xử va chạm mỗi tick: khác phe, một lần mỗi lần vung (F3a FR3, BR3). */
export class HitResolver {
  private readonly landed = new Map<number, Set<string>>();

  resolve(hitboxes: Hitbox[], hurtboxes: Hurtbox[]): HitEvent[] {
    const events: HitEvent[] = [];
    for (const hitbox of hitboxes) {
      let seen = this.landed.get(hitbox.info.swingId);
      for (const hurtbox of hurtboxes) {
        if (hurtbox.faction === hitbox.info.faction) continue;
        if (!overlaps(hitbox.rect, hurtbox.rect)) continue;
        if (seen?.has(hurtbox.id)) continue;
        if (!seen) {
          seen = new Set();
          this.landed.set(hitbox.info.swingId, seen);
        }
        seen.add(hurtbox.id);
        events.push({ hitbox, hurtbox });
      }
    }
    return events;
  }

  /** Hết lần vung: quên các hurtbox đã trúng. */
  endSwing(swingId: number): void {
    this.landed.delete(swingId);
  }
}
