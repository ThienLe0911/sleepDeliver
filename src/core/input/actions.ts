import { ACTIONS, type Action, type InputMapData } from '../../data_types/input_map';

/**
 * Lớp đọc input theo action (ADR 004). Gameplay chỉ hỏi action, không biết phím.
 * Thiết bị đẩy trạng thái thô vào (setKey, setPadButton, setPadAxis); mỗi tick vật lý gọi tick().
 */
export class ActionInput {
  private readonly keys = new Set<string>();
  private readonly buttons = new Set<number>();
  private readonly axes = new Map<number, number>();
  private readonly touch = new Set<Action>();
  private locked = false;
  private current = new Set<Action>();
  private previous = new Set<Action>();

  constructor(private readonly map: InputMapData) {}

  setKey(code: string, down: boolean): void {
    if (down) this.keys.add(code);
    else this.keys.delete(code);
  }

  setPadButton(index: number, down: boolean): void {
    if (down) this.buttons.add(index);
    else this.buttons.delete(index);
  }

  /** Nút cảm ứng trên màn hình: bấm thẳng vào action (không qua phím). */
  setTouch(action: Action, down: boolean): void {
    if (down) this.touch.add(action);
    else this.touch.delete(action);
  }

  setPadAxis(index: number, value: number): void {
    this.axes.set(index, value);
  }

  /** Chốt trạng thái của tick này; justPressed/justReleased so với tick trước. */
  tick(): void {
    this.previous = this.current;
    this.current = this.locked ? new Set() : new Set(ACTIONS.filter((a) => this.rawDown(a)));
  }

  /** Khóa input (cú máy, chuyển pha boss): mọi action coi như không bấm. */
  setLocked(on: boolean): void {
    this.locked = on;
  }

  get isLocked(): boolean {
    return this.locked;
  }

  isDown(action: Action): boolean {
    return this.current.has(action);
  }

  justPressed(action: Action): boolean {
    return this.current.has(action) && !this.previous.has(action);
  }

  justReleased(action: Action): boolean {
    return !this.current.has(action) && this.previous.has(action);
  }

  /** Trục -1..1: phím cho ±1, stick cho giá trị tương tự ngoài deadzone. */
  axis(negative: Action, positive: Action): number {
    if (this.locked) return 0;
    const digital = (this.digitalDown(positive) ? 1 : 0) - (this.digitalDown(negative) ? 1 : 0);
    if (digital !== 0) return digital;
    return this.analog(positive) - this.analog(negative);
  }

  private analog(action: Action): number {
    let best = 0;
    for (const b of this.map.actions[action].axes) {
      const v = (this.axes.get(b.axis) ?? 0) * b.dir;
      if (v > this.map.deadzone && v > best) best = v;
    }
    return best;
  }

  private digitalDown(action: Action): boolean {
    const b = this.map.actions[action];
    return (
      this.touch.has(action) ||
      b.keys.some((k) => this.keys.has(k)) ||
      b.buttons.some((x) => this.buttons.has(x))
    );
  }

  private rawDown(action: Action): boolean {
    return this.digitalDown(action) || this.analog(action) > 0;
  }
}
