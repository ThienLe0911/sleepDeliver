import { describe, expect, it } from "vitest";
import {
  State,
  type TransitionData,
} from "../../../../src/core/state_machine/state";
import {
  StateMachine,
  HISTORY_LIMIT,
} from "../../../../src/core/state_machine/state_machine";

class Rec extends State {
  constructor(
    name: string,
    readonly log: string[],
    readonly onEnter?: (m: StateMachine) => void,
  ) {
    super(name);
  }
  override enter(prev: string, _d: TransitionData): void {
    this.log.push(`enter:${this.name}<-${prev}`);
    this.onEnter?.(this.machine);
  }
  override exit(): void {
    this.log.push(`exit:${this.name}`);
  }
}

const build = (onEnterB?: (m: StateMachine) => void) => {
  const log: string[] = [];
  const m = new StateMachine(
    [new Rec("a", log), new Rec("b", log, onEnterB), new Rec("c", log)],
    "a",
  );
  log.length = 0;
  return { m, log };
};

describe("F0W-TC-08 StateMachine", () => {
  it("vào initial tính là một lần chuyển, có trong lịch sử", () => {
    const { m } = build();
    expect(m.getHistory()).toEqual([{ from: "", to: "a" }]);
    expect(m.current?.name).toBe("a");
  });
  it("thứ tự exit rồi enter", () => {
    const { m, log } = build();
    m.transitionTo("b");
    expect(log).toEqual(["exit:a", "enter:b<-a"]);
  });
  it("tên không tồn tại: lỗi, giữ state, không ghi lịch sử", () => {
    const { m } = build();
    expect(() => m.transitionTo("zzz")).toThrow();
    expect(m.current?.name).toBe("a");
    expect(m.getHistory()).toHaveLength(1);
  });
  it("chuyển sang chính nó: không làm gì", () => {
    const { m, log } = build();
    m.transitionTo("a");
    expect(log).toEqual([]);
  });
  it("forceReenter: exit rồi enter lại", () => {
    const { m, log } = build();
    m.transitionTo("a", { forceReenter: true });
    expect(log).toEqual(["exit:a", "enter:a<-a"]);
  });
  it("chuyển trong enter được xếp hàng, không đệ quy, giữ thứ tự", () => {
    const { m, log } = build((mm) => mm.transitionTo("c"));
    m.transitionTo("b");
    expect(log).toEqual(["exit:a", "enter:b<-a", "exit:b", "enter:c<-b"]);
    expect(m.current?.name).toBe("c");
  });
  it("chuyển trong enter: lịch sử và onChanged đúng thứ tự gọi", () => {
    const { m } = build((mm) => mm.transitionTo("c"));
    const seen: string[] = [];
    m.onChanged = (f, t) => seen.push(`${f}>${t}`);
    m.transitionTo("b");
    expect(seen).toEqual(["a>b", "b>c"]);
    expect(m.getHistory().map((h) => h.to)).toEqual(["a", "b", "c"]);
  });
  it("lịch sử giới hạn và trả bản sao", () => {
    const { m } = build();
    for (let i = 0; i < HISTORY_LIMIT + 5; i++)
      m.transitionTo(i % 2 === 0 ? "b" : "a");
    const h = m.getHistory();
    expect(h).toHaveLength(HISTORY_LIMIT);
    h[0]!.to = "x";
    expect(m.getHistory()[0]!.to).not.toBe("x");
  });
  it("onChanged phát sau enter", () => {
    const { m } = build();
    const seen: string[] = [];
    m.onChanged = (f, t) => seen.push(`${f}>${t}`);
    m.transitionTo("c");
    expect(seen).toEqual(["a>c"]);
  });
});
