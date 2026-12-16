import type { EventBus } from '../autoload/event_bus';

const HALF = 0.5;

/**
 * Hit-stop và rung camera khi đòn trúng (F3a FR5). Hit-stop là bộ đếm: khi còn thời gian thì
 * mô phỏng chiến đấu bị bỏ qua (đếm tick, không đồng hồ thật) còn hiển thị và camera vẫn chạy (BR4).
 */
export class FeedbackDirector {
  private leftS = 0;

  constructor(private readonly bus: EventBus) {}

  /** Đặt hit-stop: lấy lớn hơn của phần còn lại và giá trị mới (không cộng dồn). */
  hitStop(seconds: number): void {
    if (seconds > this.leftS) this.leftS = seconds;
  }

  /** Mỗi tick: trả `true` nếu mô phỏng chiến đấu được chạy tick này, `false` nếu đang đóng băng. */
  step(deltaS: number): boolean {
    // Làm tròn tới tick gần nhất: phần còn lại dưới nửa tick coi như hết.
    if (this.leftS < deltaS * HALF) {
      this.leftS = 0;
      return true;
    }
    this.leftS -= deltaS;
    return false;
  }

  get frozen(): boolean {
    return this.leftS > 0;
  }

  /** Một đòn vừa trúng: hit-stop và (nếu có) yêu cầu rung camera. */
  onHit(hitStopS: number, shakeStrength: number, shakeDurationS: number): void {
    this.hitStop(hitStopS);
    if (shakeStrength > 0) this.bus.emit('cameraShakeRequested', shakeStrength, shakeDurationS);
  }
}
