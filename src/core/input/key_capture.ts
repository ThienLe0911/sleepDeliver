export type CaptureResult =
  { kind: 'key'; code: string } | { kind: 'cancelled' } | { kind: 'rejected'; code: string };

type CaptureTarget = Pick<Window, 'addEventListener' | 'removeEventListener'>;

const CANCEL_KEY = 'Escape';

/**
 * Bắt đúng một phím kế tiếp để gán (F13 FR6). Nghe ở pha bắt của `window` và chặn phím đó, nên
 * `ActionInput` (nghe ở pha nổi) không bao giờ thấy: `Esc` chỉ hủy, không mở/đóng tạm dừng.
 */
export class KeyCapture {
  private handler: ((e: KeyboardEvent) => void) | null = null;

  constructor(
    private readonly reservedKeys: ReadonlySet<string>,
    private readonly target: CaptureTarget = window,
  ) {}

  get isActive(): boolean {
    return this.handler !== null;
  }

  begin(onResult: (r: CaptureResult) => void): void {
    this.cancel();
    const h = (e: KeyboardEvent): void => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      this.cancel();
      if (e.code === CANCEL_KEY) onResult({ kind: 'cancelled' });
      else if (this.reservedKeys.has(e.code)) onResult({ kind: 'rejected', code: e.code });
      else onResult({ kind: 'key', code: e.code });
    };
    this.handler = h;
    this.target.addEventListener('keydown', h, true);
  }

  cancel(): void {
    if (!this.handler) return;
    this.target.removeEventListener('keydown', this.handler, true);
    this.handler = null;
  }
}
