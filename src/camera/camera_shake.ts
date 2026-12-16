import type { EventBus } from '../autoload/event_bus';

/** Bước góc (rad) giữa hai tick: số vô tỉ nên chuỗi độ lệch không lặp ngắn hạn, vẫn tất định. */
const ANGLE_STEP_RAD = 2.399963;

/**
 * Rung camera (F3a FR5): độ lệch (x, y) có độ dài giảm tuyến tính từ `strength` về 0 trong
 * `durationS`, hướng xoay tất định theo tick. Rung chồng nhau: cái mạnh hơn thắng.
 */
export class CameraShake {
  offsetX = 0;
  offsetY = 0;
  private strength = 0;
  private durationS = 0;
  private leftS = 0;
  private tick = 0;
  private readonly off: () => void;

  constructor(bus: EventBus) {
    this.off = bus.on('cameraShakeRequested', (s, d) => this.request(s, d));
  }

  detach(): void {
    this.off();
  }

  private currentMagnitude(): number {
    return this.durationS > 0 ? (this.strength * this.leftS) / this.durationS : 0;
  }

  private request(strength: number, durationS: number): void {
    if (!(strength > 0) || !(durationS > 0)) return;
    if (strength <= this.currentMagnitude()) return;
    this.strength = strength;
    this.durationS = durationS;
    this.leftS = durationS;
  }

  step(deltaS: number): void {
    this.leftS = Math.max(0, this.leftS - deltaS);
    this.tick += 1;
    const m = this.currentMagnitude();
    const a = this.tick * ANGLE_STEP_RAD;
    this.offsetX = m * Math.cos(a);
    this.offsetY = m * Math.sin(a);
  }
}
