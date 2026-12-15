import type { StateMachine } from './state_machine';

export type TransitionData = Record<string, unknown>;

/** Một trạng thái của thực thể (ADR 010). Mỗi hàm mặc định không làm gì. */
export abstract class State {
  machine!: StateMachine;

  constructor(readonly name: string) {}

  enter(_previous: string, _data: TransitionData): void {}
  exit(): void {}
  update(_deltaS: number): void {}
  physicsUpdate(_deltaS: number): void {}
}
