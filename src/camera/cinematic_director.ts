import { shotDurationS, type ShotData } from '../data_types/cinematic_shots';

const THREE = 3;
const TWO = 2;
/** Đoạn nội suy cuối cần hai khung khóa: chỉ số đoạn tối đa là `length - 2`. */
const LAST_SEGMENT_OFFSET = 2;
const smoothstep = (t: number): number => t * t * (THREE - TWO * t);

export interface CameraPose {
  x: number;
  y: number;
  zoom: number;
}

/** Cú máy giới thiệu (F7a FR9): nội suy mượt giữa các khung quanh một mốc (tâm boss). Mô phỏng thuần. */
export class CinematicDirector {
  private shot: ShotData | null = null;
  private anchor = { x: 0, y: 0 };
  private elapsedS = 0;

  get active(): boolean {
    return this.shot !== null;
  }

  get finished(): boolean {
    return this.shot !== null && this.elapsedS >= shotDurationS(this.shot);
  }

  start(shot: ShotData, anchor: { x: number; y: number }): void {
    this.shot = shot;
    this.anchor = { ...anchor };
    this.elapsedS = 0;
  }

  stop(): void {
    this.shot = null;
    this.elapsedS = 0;
  }

  step(deltaS: number): void {
    if (this.shot) this.elapsedS += deltaS;
  }

  /** Góc nhìn hiện tại; null khi không có cú máy. */
  pose(): CameraPose | null {
    const shot = this.shot;
    if (!shot) return null;
    const t = Math.min(this.elapsedS, shotDurationS(shot));
    const ks = shot.keyframes;
    let i = 0;
    while (i < ks.length - LAST_SEGMENT_OFFSET && t > ks[i + 1]!.atS) i += 1;
    const a = ks[i]!;
    const b = ks[i + 1]!;
    const k = smoothstep(Math.min(1, Math.max(0, (t - a.atS) / (b.atS - a.atS))));
    const lerp = (p: number, q: number): number => p + (q - p) * k;
    return {
      x: this.anchor.x + lerp(a.dx, b.dx),
      y: this.anchor.y + lerp(a.dy, b.dy),
      zoom: lerp(a.zoom, b.zoom),
    };
  }
}
