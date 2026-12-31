import Phaser from 'phaser';
import { BendMesh } from './bend_mesh';

/** Khung ảnh của `tools/make_user_bosses.py`: lưng và sổ nợ chồng khít nhau. */
const ART = {
  size: { w: 820, h: 512, cols: 16, rows: 8 },
  origin: { x: 440, y: 512 },
  eye: { x: 73, y: -149 },
  scale: 1,
  lapPx: 34,
};
const MOVE = { rate: 0.9, bobPx: 8, tilt: 0.02, flinchPx: 10, flinchRate: 60 };
/** Lưng uốn theo hơi thở, đuôi vẫy mạnh dần ra phía ngọn. */
const SWIM = { back: 5, wave: 0.006, tailX: -190, tailPx: 260, tail: 34, rate: 1.5, belly: 0.012 };
const INK = { min: 0.25, pulse: 0.16, rate: 2.6 };
const DEPTH = 1;

type Img = Phaser.GameObjects.Image;

export interface WhalePose {
  x: number;
  waterY: number;
  /** 0 chìm hẳn, 1 nổi hẳn. */
  rise: number;
  /** Độ sáng của sổ nợ, 0..1. */
  ink: number;
  /** 0 mở mắt, 1 nhắm. */
  lid: number;
  flinch: boolean;
  timeS: number;
}

/** Thân Kình Ngư (F34 FR1): một con cá voi, nhiều mặt nước che nó. */
export class WhaleFigure {
  private readonly back: BendMesh;
  private readonly ink: BendMesh;
  private readonly lid: Img;

  constructor(scene: Phaser.Scene, lit: boolean) {
    this.back = new BendMesh(scene, 'dw_back', ART.size, ART.origin);
    this.back.mesh.setDepth(DEPTH).setLighting(lit);
    this.lid = scene.add.image(0, 0, 'dw_lid').setDepth(DEPTH);
    this.ink = new BendMesh(scene, 'dw_ink', ART.size, ART.origin);
    this.ink.mesh.setDepth(DEPTH).setBlendMode(Phaser.BlendModes.ADD);
  }

  private bendAt(x: number, y: number, timeS: number): { x: number; y: number } {
    const tail = Math.max(0, (SWIM.tailX - x) / SWIM.tailPx) ** 2;
    const beat = timeS * SWIM.rate;
    return {
      x: x * (1 + Math.sin(beat) * SWIM.belly) + tail * SWIM.tail * Math.cos(beat) * 0.5,
      y: y + Math.sin(beat + x * SWIM.wave) * SWIM.back + tail * SWIM.tail * Math.sin(beat),
    };
  }

  draw(p: WhalePose): void {
    const sunk = (1 - p.rise) * ART.size.h * ART.scale;
    const bob = Math.sin(p.timeS * MOVE.rate) * MOVE.bobPx;
    const shake = p.flinch ? Math.sin(p.timeS * MOVE.flinchRate) * MOVE.flinchPx * 0.5 : 0;
    const tilt = Math.sin(p.timeS * MOVE.rate * 0.5) * MOVE.tilt;
    const at = { x: p.x + shake, y: p.waterY + ART.lapPx + sunk + bob };
    for (const o of [this.back, this.ink]) {
      o.bend((x, y) => this.bendAt(x, y, p.timeS));
      o.mesh
        .setPosition(at.x, at.y)
        .setRotation(tilt)
        .setScale(ART.scale)
        .setVisible(p.rise > 0);
    }
    const eye = this.bendAt(ART.eye.x, ART.eye.y, p.timeS);
    const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
    this.lid
      .setPosition(
        at.x + (eye.x * c - eye.y * s) * ART.scale,
        at.y + (eye.x * s + eye.y * c) * ART.scale,
      )
      .setRotation(tilt)
      .setVisible(p.rise > 0);
    this.lid.setAlpha(p.lid);
    const beat = 1 + Math.sin(p.timeS * INK.rate) * INK.pulse;
    this.ink.mesh.setAlpha(p.ink === 0 ? 0 : Math.min(1, (INK.min + (1 - INK.min) * p.ink) * beat));
  }
}
