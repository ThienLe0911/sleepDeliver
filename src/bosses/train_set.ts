import type { PlayerView } from '../combat/combat_target';
import type { Rect } from '../core/physics/solid_world';
import type { TrainSetData } from '../data_types/train_set_data';

const HALF = 0.5;

export interface TrainPoint {
  x: number;
  y: number;
}

/**
 * Đoàn tàu của pha 2 (F7b FR2): các toa cách nhau khe hở. Logic thuần: toa Lam đứng gần nhất và
 * phát hiện rơi khỏi tàu. Các toa là khối đặc trong dữ liệu phòng (Q4); lớp này chỉ tính điểm.
 */
export class TrainSet {
  readonly cars: { x: number; w: number }[];
  private lastCar = 0;

  constructor(readonly data: TrainSetData) {
    this.cars = Array.from({ length: data.carCount }, (_, i) => ({
      x: data.startX + i * (data.carWidthPx + data.gapPx),
      w: data.carWidthPx,
    }));
  }

  /** Mép trái của đuôi tàu và mép phải của đầu tàu. */
  get leftX(): number {
    return this.cars[0]!.x;
  }

  get rightX(): number {
    const last = this.cars[this.cars.length - 1]!;
    return last.x + last.w;
  }

  /** Các khối đặc của toa (mặt sàn dày `thicknessPx`), để dựng phòng/kiểm tra khớp dữ liệu phòng. */
  solids(thicknessPx: number): Rect[] {
    return this.cars.map((c) => ({ x: c.x, y: this.data.floorY, w: c.w, h: thicknessPx }));
  }

  carIndexAt(x: number): number {
    return this.cars.findIndex((c) => x >= c.x && x <= c.x + c.w);
  }

  respawnPoint(carIndex: number): TrainPoint {
    const c = this.cars[carIndex]!;
    return { x: c.x + c.w * HALF, y: this.data.floorY };
  }

  /** Nơi Lam xuất hiện khi lên tàu: giữa toa đuôi. */
  entryPoint(): TrainPoint {
    return this.respawnPoint(0);
  }

  /** Nơi boss đứng: gần mép phải toa đầu tàu. */
  bossPoint(): TrainPoint {
    return { x: this.rightX - this.data.bossOffsetFromEndPx, y: this.data.floorY };
  }

  get lastCarIndex(): number {
    return this.lastCar;
  }

  reset(): void {
    this.lastCar = 0;
  }

  /**
   * Cập nhật mỗi tick. Lam đang chạm sàn trên một toa thì ghi nhớ toa đó. Chân Lam xuống quá
   * `fallBelowPx` dưới sàn thì trả điểm hồi ở toa cuối Lam đứng; ngược lại null.
   */
  update(p: PlayerView): TrainPoint | null {
    if (p.y > this.data.floorY + this.data.fallBelowPx) return this.respawnPoint(this.lastCar);
    if (p.onFloor) {
      const i = this.carIndexAt(p.x);
      if (i >= 0) this.lastCar = i;
    }
    return null;
  }
}
