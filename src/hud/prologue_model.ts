import type { KeyValueStore } from '../autoload/save_system';

export const PROLOGUE_SEEN_KEY = 'sleepdeliver.prologue';

/** Đường vào thử nghiệm: đi thẳng vào phòng hoặc cảnh dev thì không kể chuyện. */
const DIRECT_PARAMS = ['room', 'scene'] as const;

export function prologueSeen(store: () => KeyValueStore): boolean {
  try {
    return store().getItem(PROLOGUE_SEEN_KEY) !== null;
  } catch {
    return false;
  }
}

export function markPrologueSeen(store: () => KeyValueStore): void {
  try {
    store().setItem(PROLOGUE_SEEN_KEY, '1');
  } catch {
    // Trình duyệt không cho lưu: lần sau chiếu lại, vẫn bỏ qua được.
  }
}

/** Có được kể chuyện ở đường vào này không (F38 FR1). */
export function prologueAllowed(query: URLSearchParams): boolean {
  if (query.get('intro') === '0' || query.get('plain') === '1') return false;
  return DIRECT_PARAMS.every((k) => !query.has(k));
}

export function shouldAutoPlay(query: URLSearchParams, seen: boolean): boolean {
  return prologueAllowed(query) && (!seen || query.get('newgame') === '1');
}

export type PressResult = 'revealed' | 'next' | 'ended';

/** Lật cảnh và hiện chữ, không biết gì về DOM. */
export class PrologueModel {
  private sceneIndex = 0;
  private revealLeftS: number;

  constructor(private readonly revealS: readonly number[]) {
    this.revealLeftS = revealS[0] ?? 0;
  }

  get index(): number {
    return this.sceneIndex;
  }

  get revealed(): boolean {
    return this.revealLeftS <= 0;
  }

  step(dtS: number): void {
    this.revealLeftS = Math.max(0, this.revealLeftS - dtS);
  }

  /** Bấm lúc chữ còn đang hiện thì hiện hết; bấm nữa mới sang cảnh (FR4). */
  press(): PressResult {
    if (!this.revealed) {
      this.revealLeftS = 0;
      return 'revealed';
    }
    if (this.sceneIndex + 1 >= this.revealS.length) return 'ended';
    this.sceneIndex += 1;
    this.revealLeftS = this.revealS[this.sceneIndex] ?? 0;
    return 'next';
  }
}
