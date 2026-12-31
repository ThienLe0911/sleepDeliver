import type { LamMotionTuning } from '../data_types/lam_motion_tuning';
import { lamClip } from './sprite_anim';

/** Những gì lớp vẽ đọc từ mô phỏng để chọn động tác; không ghi ngược (F36 BR3). */
export interface LamView {
  state: string;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onFloor: boolean;
  /** Đang đứng trên mặt nước nhờ Ghe Giấy. */
  surfing: boolean;
  /** Trùm trong phòng sắp ra mặt. */
  uneasy: boolean;
}

export type LamFeeling = 'wonder' | 'joy';

const GROUND = ['idle', 'run'];
const AIR = ['jump', 'fall'];
/** Động tác nối chỉ sống trong các trạng thái này; ra khỏi là nhường ngay (F36 BR2). */
const HOLDS: Record<string, readonly string[]> = {
  turn: GROUND,
  brake: ['idle'],
  land: ['idle'],
  look: ['idle'],
  wonder: ['idle'],
  joy: ['idle'],
  spin: AIR,
};

/** Chọn clip của Lam: động tác theo trạng thái, động tác nối giữa hai trạng thái, và biểu cảm. */
export class LamMotion {
  private last: LamView | null = null;
  private extra: { clip: string; leftS: number } | null = null;
  private feeling: { clip: LamFeeling; leftS: number } | null = null;
  private stillS = 0;
  private started = false;

  constructor(
    private readonly t: LamMotionTuning,
    private readonly durationS: (clip: string) => number,
  ) {}

  /** Có chuyện đáng vui hoặc đáng ngước nhìn: diễn ngay khi Lam đứng yên, để lâu thì thôi. */
  feel(clip: LamFeeling): void {
    this.feeling = { clip, leftS: this.t.feelKeepS };
  }

  /** Bơ nâng Lam lên thêm một nhịp: lộn một vòng. */
  spin(): void {
    this.play('spin');
  }

  /** `restart`: cùng tên clip nhưng phải diễn lại từ đầu. */
  step(v: LamView, dt: number): { clip: string; restart: boolean } {
    this.started = false;
    this.advance(v, dt);
    this.connect(v);
    this.express(v, dt);
    this.last = { ...v };
    return { clip: this.extra?.clip ?? this.base(v), restart: this.started };
  }

  private play(clip: string): void {
    this.extra = { clip, leftS: this.durationS(clip) };
    this.started = true;
  }

  private advance(v: LamView, dt: number): void {
    if (!this.extra) return;
    this.extra.leftS -= dt;
    const kept = HOLDS[this.extra.clip]!.includes(v.state) && !(v.surfing && v.onFloor);
    if (this.extra.leftS <= 0 || !kept) this.extra = null;
  }

  private connect(v: LamView): void {
    const was = this.last;
    if (!was || !v.onFloor || v.surfing || !GROUND.includes(v.state)) return;
    const idle = v.state === 'idle';
    if (!was.onFloor) {
      if (idle && was.vy > this.t.landMinVyPxS) this.play('land');
    } else if (v.facing !== was.facing && GROUND.includes(was.state)) this.play('turn');
    else if (idle && was.state === 'run' && Math.abs(was.vx) > this.t.brakeMinVxPxS)
      this.play('brake');
  }

  private express(v: LamView, dt: number): void {
    if (this.feeling && (this.feeling.leftS -= dt) <= 0) this.feeling = null;
    if (v.state !== 'idle' || v.surfing) {
      this.stillS = 0;
      return;
    }
    this.stillS += dt;
    if (this.extra && this.extra.clip !== 'look') return;
    if (this.feeling) {
      this.play(this.feeling.clip);
      this.feeling = null;
      this.stillS = 0;
    } else if (v.uneasy) this.stillS = 0;
    else if (!this.extra && this.stillS >= this.t.lookEveryS) {
      this.stillS = 0;
      this.play('look');
    }
  }

  private base(v: LamView): string {
    if (v.surfing && v.onFloor && GROUND.includes(v.state)) return 'surf';
    if (v.state === 'idle' && v.uneasy) return 'fear';
    return lamClip(v.state, v.vy);
  }
}
