import Phaser from 'phaser';

/** Khung ảnh của `tools/make_dusk_art.py`: lưng, con số và mi mắt chồng khít nhau. */
const ART = { w: 760, h: 420, scale: 1.02, lapPx: 34 };
const MOVE = { rate: 0.9, bobPx: 7, tilt: 0.012, flinchPx: 10, flinchRate: 60 };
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
  private readonly back: Img;
  private readonly ink: Img;
  private readonly lid: Img;

  constructor(scene: Phaser.Scene, lit: boolean) {
    const part = (key: string): Img => scene.add.image(0, 0, key).setOrigin(0.5, 1).setDepth(DEPTH);
    this.back = part('dw_back').setLighting(lit);
    this.lid = part('dw_lid');
    this.ink = part('dw_ink').setBlendMode(Phaser.BlendModes.ADD);
  }

  draw(p: WhalePose): void {
    const sunk = (1 - p.rise) * ART.h * ART.scale;
    const bob = Math.sin(p.timeS * MOVE.rate) * MOVE.bobPx;
    const shake = p.flinch ? Math.sin(p.timeS * MOVE.flinchRate) * MOVE.flinchPx * 0.5 : 0;
    const tilt = Math.sin(p.timeS * MOVE.rate * 0.5) * MOVE.tilt;
    for (const o of [this.back, this.ink, this.lid])
      o.setPosition(p.x + shake, p.waterY + ART.lapPx + sunk + bob)
        .setRotation(tilt)
        .setScale(ART.scale)
        .setVisible(p.rise > 0);
    this.lid.setAlpha(p.lid);
    const beat = 1 + Math.sin(p.timeS * INK.rate) * INK.pulse;
    this.ink.setAlpha(p.ink === 0 ? 0 : Math.min(1, (INK.min + (1 - INK.min) * p.ink) * beat));
  }
}
