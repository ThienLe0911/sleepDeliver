import type { EventBus } from '../autoload/event_bus';

/** Trạng thái khu; số này đi trong `zoneStateChanged` (ADR 009). */
export const ZoneState = { RESTLESS: 0, TRANSITIONING: 1, ASLEEP: 2 } as const;
export type ZoneStateValue = (typeof ZoneState)[keyof typeof ZoneState];

const NAMES = ['RESTLESS', 'TRANSITIONING', 'ASLEEP'] as const;
const TWO = 2;
const THREE = 3;

interface ZoneEntry {
  state: ZoneStateValue;
  durationS: number;
  elapsedS: number;
  blend: number;
}

const smoothstep = (t: number): number => t * t * (THREE - TWO * t);

/**
 * Một nguồn sự thật cho trạng thái khu (F6a FR2). Người nghe chỉ đọc state/blend qua sự kiện,
 * không tự giữ bản sao. Mô phỏng thuần, một tick cố định.
 */
export class ZoneStateMachine {
  private readonly zones = new Map<string, ZoneEntry>();

  constructor(private readonly bus: EventBus) {}

  register(zoneId: string, durationS: number): void {
    this.zones.set(zoneId, { state: ZoneState.RESTLESS, durationS, elapsedS: 0, blend: 0 });
  }

  getState(zoneId: string): ZoneStateValue {
    return this.zones.get(zoneId)?.state ?? ZoneState.RESTLESS;
  }

  /** 0 = Mất ngủ, 1 = Đã ngủ. */
  getBlend(zoneId: string): number {
    return this.zones.get(zoneId)?.blend ?? 0;
  }

  /** Chỉ từ RESTLESS; trả true khi bắt đầu chuyển. */
  beginTransition(zoneId: string): boolean {
    const z = this.zones.get(zoneId);
    if (!z || z.state !== ZoneState.RESTLESS) return false;
    this.setState(zoneId, z, ZoneState.TRANSITIONING);
    return true;
  }

  /** Đặt thẳng trạng thái (test, debug); blend đặt ngay (TRANSITIONING bắt đầu ở 0). */
  forceState(zoneId: string, state: ZoneStateValue): void {
    const z = this.zones.get(zoneId);
    if (!z) return;
    z.elapsedS = 0;
    z.blend = state === ZoneState.ASLEEP ? 1 : 0;
    this.setState(zoneId, z, state);
    if (state === ZoneState.ASLEEP) this.bus.emit('zoneBlendChanged', zoneId, z.blend);
  }

  step(deltaS: number): void {
    for (const [id, z] of this.zones) {
      if (z.state !== ZoneState.TRANSITIONING) continue;
      z.elapsedS += deltaS;
      if (z.elapsedS >= z.durationS) {
        z.blend = 1;
        this.setState(id, z, ZoneState.ASLEEP);
      } else {
        z.blend = smoothstep(z.elapsedS / z.durationS);
      }
      this.bus.emit('zoneBlendChanged', id, z.blend);
    }
  }

  export(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [id, z] of this.zones) out[id] = NAMES[z.state];
    return out;
  }

  /** Nạp từ save, không phát sự kiện; TRANSITIONING coi là ASLEEP, khu lạ hoặc giá trị lạ bỏ qua. */
  import(zones: Record<string, string>): void {
    for (const [id, z] of this.zones) {
      const name = zones[id];
      const asleep = name === 'ASLEEP' || name === 'TRANSITIONING';
      z.state = asleep ? ZoneState.ASLEEP : ZoneState.RESTLESS;
      z.blend = asleep ? 1 : 0;
      z.elapsedS = 0;
    }
  }

  private setState(zoneId: string, z: ZoneEntry, next: ZoneStateValue): void {
    const from = z.state;
    if (from === next) return;
    z.state = next;
    this.bus.emit('zoneStateChanged', zoneId, from, next);
  }
}
