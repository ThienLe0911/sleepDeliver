import type { State, TransitionData } from "./state";

export const HISTORY_LIMIT = 32;
export const FORCE_REENTER_KEY = "forceReenter";

export interface HistoryEntry {
  from: string;
  to: string;
}

interface Pending {
  name: string;
  data: TransitionData;
}

/** Máy trạng thái dùng chung (ADR 010). Quy tắc chuyển: F0W spec FR6, BR1–BR5 của F0. */
export class StateMachine {
  current: State | null = null;
  onChanged: ((from: string, to: string) => void) | null = null;

  private readonly states = new Map<string, State>();
  private readonly history: HistoryEntry[] = [];
  private readonly queue: Pending[] = [];
  private transitioning = false;

  constructor(states: State[], initial: string) {
    for (const s of states) {
      s.machine = this;
      this.states.set(s.name, s);
    }
    if (!this.states.has(initial)) {
      throw new Error(`StateMachine: initial '${initial}' không phải state`);
    }
    this.transitionTo(initial);
  }

  /** Gọi trong enter/exit thì xếp hàng, chạy sau khi lần hiện tại xong, giữ thứ tự gọi. */
  transitionTo(name: string, data: TransitionData = {}): void {
    if (!this.states.has(name))
      throw new Error(`StateMachine: không có state '${name}'`);
    if (this.transitioning) {
      this.queue.push({ name, data });
      return;
    }
    this.transitioning = true;
    try {
      this.perform(name, data);
      for (let next = this.queue.shift(); next; next = this.queue.shift()) {
        this.perform(next.name, next.data);
      }
    } finally {
      this.transitioning = false;
    }
  }

  update(deltaS: number): void {
    this.current?.update(deltaS);
  }

  physicsUpdate(deltaS: number): void {
    this.current?.physicsUpdate(deltaS);
  }

  getHistory(): HistoryEntry[] {
    return this.history.map((h) => ({ ...h }));
  }

  private perform(name: string, data: TransitionData): void {
    const previous = this.current?.name ?? "";
    if (this.current && name === previous && data[FORCE_REENTER_KEY] !== true)
      return;
    const next = this.states.get(name)!;
    this.current?.exit();
    this.current = next;
    next.enter(previous, data);
    this.history.push({ from: previous, to: name });
    if (this.history.length > HISTORY_LIMIT) this.history.shift();
    this.onChanged?.(previous, name);
  }
}
