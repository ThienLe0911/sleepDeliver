import type { CaptionData, CaptionSet } from '../data_types/caption_data';

interface Where {
  y: number;
  asleep: boolean;
}

/**
 * Lời dẫn dọc đường (F22 FR7, F39): câu ở lại khi Lam còn gần, tắt khi bấm E hoặc rời xa, quay lại
 * thì hiện lại nếu chưa bấm E. Mô phỏng thuần.
 */
export class StoryDirector {
  current: CaptionData | null = null;
  private readonly queue: CaptionData[] = [];
  private elapsedS = 0;
  private gapLeftS = 0;
  /** Giây đã mờ đi; null khi câu đang ở lại. */
  private closingS: number | null = null;
  /** Gợi ý của quãng đường Lam đang đứng. */
  private here: CaptionData | null = null;
  private readonly captions: readonly CaptionData[];
  private readonly met = new Set<CaptionData>();
  private readonly shown = new Set<CaptionData>();

  constructor(
    private readonly data: CaptionSet,
    roomId: string,
    /** Khóa các câu đã bấm E; giữ ở phiên để đổi phòng không nói lại. */
    private readonly read: Set<string>,
  ) {
    this.captions = data.rooms[roomId] ?? [];
  }

  /** Độ hiện 0..1 của câu đang nói. */
  opacity(): number {
    if (!this.current) return 0;
    const { fadeS } = this.data;
    return Math.max(0, Math.min(1, this.elapsedS / fadeS, 1 - (this.closingS ?? 0) / fadeS));
  }

  /** `quiet`: đang đọc thư, có cú máy hoặc đánh trùm thì giữ im lặng, câu chờ trong hàng. */
  step(
    deltaS: number,
    x: number,
    quiet: boolean,
    where: Where = { y: 0, asleep: false },
    dismissPressed = false,
  ): void {
    this.meet(x, where);
    if (this.current) {
      this.hold(this.current, deltaS, x, quiet, where, dismissPressed);
      return;
    }
    this.gapLeftS = Math.max(0, this.gapLeftS - deltaS);
    if (quiet || this.gapLeftS > 0) return;
    this.current = this.next();
    this.elapsedS = 0;
    this.closingS = null;
    if (this.current) this.shown.add(this.current);
  }

  private near(c: CaptionData, x: number, w: Where, marginPx = 0): boolean {
    return (
      x >= c.x - marginPx &&
      x <= c.x + (c.windowPx ?? this.data.windowPx) + marginPx &&
      w.y >= (c.minY ?? w.y) - marginPx &&
      w.y <= (c.maxY ?? w.y) + marginPx &&
      !(c.asleep === true && !w.asleep) &&
      !(c.awake === true && w.asleep)
    );
  }

  /** Xếp hàng câu mới gặp, và câu của chỗ Lam vừa bước lại vào. */
  private meet(x: number, where: Where): void {
    let here: CaptionData | null = null;
    for (const c of this.captions) {
      if (!this.near(c, x, where)) continue;
      here = c;
      if (this.met.has(c)) continue;
      this.met.add(c);
      this.enqueue(c);
    }
    if (here !== this.here && here) this.enqueue(here);
    this.here = here;
  }

  private enqueue(c: CaptionData): void {
    if (this.read.has(c.key) || c === this.current || this.queue.includes(c)) return;
    this.queue.push(c);
    this.queue.sort((a, b) => a.x - b.x);
  }

  /** Câu kế tiếp; câu đã hiện rồi thì chỉ nói lại khi Lam còn đứng ở chỗ của nó. */
  private next(): CaptionData | null {
    for (let c = this.queue.shift(); c; c = this.queue.shift())
      if (!this.shown.has(c) || c === this.here) return c;
    return null;
  }

  private hold(
    c: CaptionData,
    deltaS: number,
    x: number,
    quiet: boolean,
    where: Where,
    dismissPressed: boolean,
  ): void {
    this.elapsedS += deltaS;
    if (quiet) {
      this.clear();
      this.here = null; // hết im lặng mà còn đứng đây thì nói lại
      return;
    }
    // Chữ chưa hiện rõ thì cú bấm E là để làm việc khác.
    if (dismissPressed && this.elapsedS >= this.data.fadeS) {
      this.read.add(c.key);
      this.closingS ??= 0;
    }
    const stays =
      this.here === c || (this.here === null && this.near(c, x, where, this.data.leavePx));
    if (stays && !this.read.has(c.key)) this.closingS = null;
    else if (this.elapsedS >= this.data.showS - this.data.fadeS) this.closingS ??= 0;
    if (this.closingS === null) return;
    this.closingS += deltaS;
    if (this.closingS >= this.data.fadeS) this.clear();
  }

  private clear(): void {
    this.current = null;
    this.closingS = null;
    this.gapLeftS = this.data.gapS;
  }
}
