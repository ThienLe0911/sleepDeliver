import type { RoomExitData } from '../data_types/room';

export interface TravelRequest {
  toRoom: string;
  toEntry: string;
}

/**
 * Phát hiện Lam bước vào cửa thoát (F10a FR3). Logic thuần: mỗi tick nhận chân Lam, trả yêu cầu đi
 * tới (đúng một lần), không lặp trong `graceS` đầu sau khi vào phòng, bỏ qua khi bị chặn.
 */
export class RoomTravel {
  private graceLeftS: number;
  private requested = false;

  constructor(
    private readonly exits: readonly RoomExitData[],
    graceS: number,
    /** Khu đã ngủ chưa; cửa `whenAsleep` chỉ mở khi đó. */
    private readonly asleep: () => boolean = () => false,
  ) {
    this.graceLeftS = graceS;
  }

  /** `blocked`: input khóa, đang đánh boss hoặc đang đổi phòng. */
  step(deltaS: number, foot: { x: number; y: number }, blocked: boolean): TravelRequest | null {
    if (this.graceLeftS > 0) this.graceLeftS -= deltaS;
    if (blocked || this.requested || this.graceLeftS > 0) return null;
    for (const x of this.exits) {
      if (x.whenAsleep && !this.asleep()) continue;
      const r = x.rect;
      if (foot.x >= r.x && foot.x <= r.x + r.w && foot.y >= r.y && foot.y <= r.y + r.h) {
        this.requested = true;
        return { toRoom: x.toRoom, toEntry: x.toEntry };
      }
    }
    return null;
  }
}
