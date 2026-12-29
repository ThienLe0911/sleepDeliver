import type { Lantern } from '../world/lantern';
import type { Boss } from './boss';

/** Trận thắp đèn (F31 FR2, FR5): mỗi pha đánh thức vài đèn; đèn cháy thì trùm dịu đi một phần. */
export class LanternTrial {
  /** Một ngọn đèn vừa cháy trong trận. */
  onKindled: (l: Lantern) => void = () => {};

  constructor(
    readonly lanterns: readonly Lantern[],
    boss: Boss,
  ) {
    for (const l of lanterns)
      l.onKindled = () => {
        l.awake = false;
        boss.soothe();
        this.onKindled(l);
      };
  }

  /** Đánh thức đèn của pha thứ `phase` (từ 0). */
  wake(phase: number): void {
    for (const l of this.lanterns) if (!l.lit && l.data.phase === phase) l.awake = true;
  }

  reset(): void {
    for (const l of this.lanterns) l.douse();
  }

  /** Thắng: mọi đèn cháy, kể cả đèn chưa tới lượt. */
  finish(): void {
    for (const l of this.lanterns) {
      l.lit = true;
      l.awake = false;
    }
  }
}
