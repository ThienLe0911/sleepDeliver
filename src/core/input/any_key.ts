export type AnyKeyPress = 'any' | 'skip';

const SKIP_CODE = 'Escape';
const PASS_THROUGH = new Set(['Tab', 'Shift', 'Control', 'Alt', 'Meta']);

/**
 * Nghe "phím bất kỳ" cho màn kể chuyện (F38 FR4). Nghe ở pha bắt và chặn lại, nên `ActionInput` không
 * thấy những phím này. Tay cầm thì đọc bằng `poll()` mỗi khung.
 */
export class AnyKey {
  private padWasDown = true;

  constructor(
    private readonly onPress: (press: AnyKeyPress) => void,
    private readonly target: Pick<Window, 'addEventListener' | 'removeEventListener'> = window,
  ) {
    this.target.addEventListener('keydown', this.handler, true);
  }

  private readonly handler = (e: KeyboardEvent): void => {
    if (PASS_THROUGH.has(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
    // Nút đang được chọn bằng Tab tự xử lý Enter và Space.
    if (e.target instanceof HTMLButtonElement && e.code !== SKIP_CODE) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) this.onPress(e.code === SKIP_CODE ? 'skip' : 'any');
  };

  poll(nav: Navigator = navigator): void {
    const down = Array.from(nav.getGamepads()).some((p) => p?.buttons.some((b) => b.pressed));
    if (down && !this.padWasDown) this.onPress('any');
    this.padWasDown = down;
  }

  dispose(): void {
    this.target.removeEventListener('keydown', this.handler, true);
  }
}
