import type { EventBus } from '../autoload/event_bus';
import type { GameState } from '../autoload/game_state';
import type { LetterData } from '../data_types/letter_data';
import type { LetterTuning } from '../data_types/letter_tuning';
import type { RoomLetterData } from '../data_types/room';

export interface LetterPickup {
  letter: LetterData;
  x: number;
  y: number;
  collected: boolean;
}

export interface Reading {
  letterId: string;
  titleKey: string;
  bodyKey: string;
}

/**
 * Thư rơi (F8): đi tới là nhặt, ghi `GameState`, phát `letterCollected`, mở bảng đọc. Đọc hay
 * bỏ qua đều được: bảng không dừng game, đóng bằng `interact` hoặc khi Lam đã đi xa (F39). Mô phỏng thuần.
 */
export class LetterSystem {
  readonly pickups: LetterPickup[];
  reading: Reading | null = null;
  private readingLeftS = 0;
  private readAt = { x: 0, y: 0 };

  constructor(
    placements: RoomLetterData[],
    letters: LetterData[],
    private readonly tuning: LetterTuning,
    private readonly state: GameState,
    private readonly bus: EventBus,
  ) {
    this.pickups = [];
    for (const p of placements) {
      const letter = letters.find((l) => l.pickupId === p.pickupId);
      if (!letter) throw new Error(`LetterSystem: pickupId lạ "${p.pickupId}"`);
      this.pickups.push({
        letter,
        x: p.x,
        y: p.y,
        collected: state.lettersCollected.has(letter.id),
      });
    }
  }

  /** Thư chưa nhặt gần Lam nhất trong tầm `rangePx`; null nếu không có (Bơ dùng để phát sáng). */
  nearestUncollected(lam: { x: number; y: number }, rangePx: number): LetterPickup | null {
    let best: LetterPickup | null = null;
    let bestD = Infinity;
    for (const p of this.pickups) {
      if (p.collected) continue;
      const d = Math.hypot(lam.x - p.x, lam.y - p.y);
      if (d <= rangePx && d < bestD) {
        best = p;
        bestD = d;
      }
    }
    return best;
  }

  /** Một tick: nhặt thư trong tầm, đóng khi bấm `interact` hoặc đã đi xa. */
  step(deltaS: number, lam: { x: number; y: number }, interactPressed: boolean): void {
    const near = this.nearestUncollected(lam, this.tuning.pickupRangePx);
    if (near) this.collect(near);
    else if (this.reading) {
      this.readingLeftS -= deltaS;
      const left = Math.hypot(lam.x - this.readAt.x, lam.y - this.readAt.y) > this.tuning.leavePx;
      if (interactPressed || (left && this.readingLeftS <= 0)) this.reading = null;
    }
  }

  private collect(p: LetterPickup): void {
    p.collected = true;
    this.state.lettersCollected.add(p.letter.id);
    this.reading = {
      letterId: p.letter.id,
      titleKey: p.letter.titleKey,
      bodyKey: p.letter.bodyKey,
    };
    this.readingLeftS = this.tuning.minReadS;
    this.readAt = { x: p.x, y: p.y };
    this.bus.emit('letterCollected', p.letter.id);
  }
}
