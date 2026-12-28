import type { CaptionData, CaptionSet } from '../data_types/caption_data';

/** Lời dẫn dọc đường (F22 FR7): mỗi câu hiện một lần mỗi phiên, xếp hàng, tự tắt. Mô phỏng thuần. */
export class StoryDirector {
  current: CaptionData | null = null;
  private readonly queue: CaptionData[] = [];
  private elapsedS = 0;
  private gapLeftS = 0;
  private readonly pending: CaptionData[];

  constructor(
    private readonly data: CaptionSet,
    roomId: string,
    /** Khóa các câu đã hiện; giữ ở phiên để đổi phòng không nói lại. */
    private readonly seen: Set<string>,
  ) {
    this.pending = (data.rooms[roomId] ?? []).filter((c) => !seen.has(c.key));
  }

  /** Độ hiện 0..1 của câu đang nói sau thời gian mờ `fadeS` ở hai đầu. */
  opacity(fadeS: number): number {
    if (!this.current) return 0;
    const left = this.data.showS - this.elapsedS;
    return Math.max(0, Math.min(1, Math.min(this.elapsedS, left) / fadeS));
  }

  /** `quiet`: đang đọc thư, có cú máy hoặc đánh trùm thì giữ im lặng, câu chờ trong hàng. */
  step(
    deltaS: number,
    x: number,
    quiet: boolean,
    where: { y: number; asleep: boolean } = { y: 0, asleep: false },
  ): void {
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const c = this.pending[i]!;
      if (x < c.x || x > c.x + (c.windowPx ?? this.data.windowPx)) continue;
      if (where.y < (c.minY ?? where.y) || where.y > (c.maxY ?? where.y)) continue;
      if (c.asleep === true && !where.asleep) continue;
      this.pending.splice(i, 1);
      this.seen.add(c.key);
      this.queue.push(c);
      this.queue.sort((a, b) => a.x - b.x);
    }
    if (this.current) {
      this.elapsedS += deltaS;
      if (this.elapsedS < this.data.showS && !quiet) return;
      this.current = null;
      this.gapLeftS = this.data.gapS;
      return;
    }
    this.gapLeftS = Math.max(0, this.gapLeftS - deltaS);
    if (quiet || this.gapLeftS > 0) return;
    this.current = this.queue.shift() ?? null;
    this.elapsedS = 0;
  }
}
