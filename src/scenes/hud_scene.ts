import Phaser from 'phaser';
import { hudModel, shouldHideHud, type HudInput } from '../hud/hud_model';
import { LETTERBOX_BAR_KEY } from './letterbox_scene';

export const HUD_KEY = 'hudInput';
export const HUD_SITTING_KEY = 'hudSitting';

const VIEW_DEPTH = 900;
const MARGIN = 40;
const HEART_SIZE = 36;
const HEART_GAP = 12;
const COLOR_HEART_FULL = 0xe0505a;
const COLOR_HEART_EMPTY = 0x3a2a30;
const OIL_W = 260;
const OIL_H = 16;
const OIL_TOP_GAP = 16;
const COLOR_OIL = 0xf2c230;
const COLOR_OIL_BACK = 0x3a3320;
const BACK_ALPHA = 0.7;

/** Scene phủ riêng (camera zoom 1, không bị hậu kỳ): ô máu và thanh dầu. Không có chữ (F3c Q3). */
export class HudScene extends Phaser.Scene {
  private hearts: Phaser.GameObjects.Rectangle[] = [];
  private oilBack!: Phaser.GameObjects.Rectangle;
  private oilFill!: Phaser.GameObjects.Rectangle;

  constructor() {
    super('Hud');
  }

  create(): void {
    const y = MARGIN;
    this.oilBack = this.add
      .rectangle(MARGIN, y + HEART_SIZE + OIL_TOP_GAP, OIL_W, OIL_H, COLOR_OIL_BACK, BACK_ALPHA)
      .setOrigin(0, 0)
      .setDepth(VIEW_DEPTH);
    this.oilFill = this.add
      .rectangle(MARGIN, y + HEART_SIZE + OIL_TOP_GAP, OIL_W, OIL_H, COLOR_OIL)
      .setOrigin(0, 0)
      .setDepth(VIEW_DEPTH);
  }

  override update(): void {
    const input = this.registry.get(HUD_KEY) as HudInput | undefined;
    if (input === undefined) return;
    // Cú máy điện ảnh (letterbox) thì ẩn HUD để thanh đen sạch.
    const cinematic = ((this.registry.get(LETTERBOX_BAR_KEY) as number | undefined) ?? 0) > 0;
    const sitting = (this.registry.get(HUD_SITTING_KEY) as boolean | undefined) ?? false;
    this.cameras.main.setVisible(!shouldHideHud({ sitting, cinematic }));
    const m = hudModel(input);
    while (this.hearts.length < m.hearts.length) {
      const i = this.hearts.length;
      this.hearts.push(
        this.add
          .rectangle(
            MARGIN + i * (HEART_SIZE + HEART_GAP),
            MARGIN,
            HEART_SIZE,
            HEART_SIZE,
            COLOR_HEART_FULL,
          )
          .setOrigin(0, 0)
          .setDepth(VIEW_DEPTH),
      );
    }
    m.hearts.forEach((full, i) =>
      this.hearts[i]?.setFillStyle(full ? COLOR_HEART_FULL : COLOR_HEART_EMPTY),
    );
    this.oilFill.setSize(Math.max(0, OIL_W * m.oilRatio), OIL_H);
    this.oilBack.setSize(OIL_W, OIL_H);
  }
}
