/** Danh sách sự kiện toàn cục (ADR 009). Thêm sự kiện mới thì cần ADR mới. */
export interface EventMap {
  bossDefeated: [bossId: string];
  benchSat: [benchId: string];
  zoneStateChanged: [zoneId: string, from: number, to: number];
  zoneBlendChanged: [zoneId: string, blend: number];
  parrySucceeded: [attacker: unknown];
  playerDied: [];
  letterCollected: [letterId: string];
  enemyAggroChanged: [enemy: unknown, aggro: boolean];
  cinematicRequested: [shotId: string];
  letterboxRequested: [enabled: boolean];
  cameraShakeRequested: [strength: number, durationS: number];
}

export type EventName = keyof EventMap;

type Handler<K extends EventName> = (...args: EventMap[K]) => void;

export class EventBus {
  private readonly handlers = new Map<EventName, Set<(...args: never[]) => void>>();

  on<K extends EventName>(name: K, handler: Handler<K>): () => void {
    let set = this.handlers.get(name);
    if (!set) {
      set = new Set();
      this.handlers.set(name, set);
    }
    set.add(handler as (...args: never[]) => void);
    return () => this.off(name, handler);
  }

  off<K extends EventName>(name: K, handler: Handler<K>): void {
    this.handlers.get(name)?.delete(handler as (...args: never[]) => void);
  }

  /** Gỡ mọi người nghe. `MainScene` gọi khi scene tắt để lần vào phòng sau không tích lũy (F10a). */
  clear(): void {
    this.handlers.clear();
  }

  emit<K extends EventName>(name: K, ...args: EventMap[K]): void {
    for (const h of [...(this.handlers.get(name) ?? [])]) (h as Handler<K>)(...args);
  }
}

export const eventBus = new EventBus();
