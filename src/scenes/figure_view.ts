import Phaser from 'phaser';
import type { FigureDef, FigureSet } from '../data_types/figure_data';
import { buildFigure, mixColor, type FigureBox, type FigureMotion } from '../visuals/figure_model';

/** Màu nhuộm hình theo trạng thái (nháy trúng đòn, ngủ, cảnh báo) và độ nhuộm 0..1. */
export interface FigureTint {
  color: number;
  amount: number;
}

export interface FigureFrame {
  x: number;
  y: number;
  box: FigureBox;
  facing: 1 | -1;
  timeS: number;
  motion: FigureMotion;
  tint: FigureTint | null;
  alpha: number;
  visible: boolean;
}

/** Vẽ một nhân vật bằng `Graphics`, tô lại mỗi khung từ `FigureModel` (F20 FR3). */
export class FigureView {
  private readonly g: Phaser.GameObjects.Graphics;
  /** Số đa giác vừa vẽ ở khung gần nhất (0 khi ẩn); dùng cho kiểm thử. */
  polyCount = 0;
  lastColors: number[] = [];

  constructor(
    scene: Phaser.Scene,
    private readonly set: FigureSet,
    private readonly def: FigureDef,
    depth: number,
  ) {
    this.g = scene.add.graphics().setDepth(depth);
  }

  draw(f: FigureFrame): void {
    this.g.clear();
    this.g.setVisible(f.visible);
    this.polyCount = 0;
    this.lastColors = [];
    if (!f.visible) return;
    this.g.setPosition(f.x, f.y);
    for (const poly of buildFigure(this.set, this.def, f.box, f.facing, f.timeS, f.motion)) {
      const color = f.tint ? mixColor(poly.color, f.tint.color, f.tint.amount) : poly.color;
      this.g.fillStyle(color, poly.alpha * f.alpha);
      this.polyCount += 1;
      this.lastColors.push(color);
      const pts: Phaser.Math.Vector2[] = [];
      for (let i = 0; i < poly.points.length; i += 2) {
        pts.push(new Phaser.Math.Vector2(poly.points[i]!, poly.points[i + 1]!));
      }
      this.g.fillPoints(pts, true);
    }
  }
}
