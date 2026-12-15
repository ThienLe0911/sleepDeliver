import Phaser from 'phaser';

export const LETTERBOX_BAR_KEY = 'letterboxBarPx';

const BAR_COLOR = 0x000000;
const VIEW_WIDTH = 1920;
const VIEW_HEIGHT = 1080;
const DEPTH_TOP = 1000;

/** Scene phủ riêng (camera zoom 1): hai thanh đen 21:9 không bị zoom của camera thế giới (F1b Q5). */
export class LetterboxScene extends Phaser.Scene {
  private top!: Phaser.GameObjects.Rectangle;
  private bottom!: Phaser.GameObjects.Rectangle;

  constructor() {
    super('Letterbox');
  }

  create(): void {
    this.top = this.add
      .rectangle(0, 0, VIEW_WIDTH, 0, BAR_COLOR)
      .setOrigin(0, 0)
      .setDepth(DEPTH_TOP);
    this.bottom = this.add
      .rectangle(0, VIEW_HEIGHT, VIEW_WIDTH, 0, BAR_COLOR)
      .setOrigin(0, 1)
      .setDepth(DEPTH_TOP);
  }

  override update(): void {
    const h = (this.registry.get(LETTERBOX_BAR_KEY) as number | undefined) ?? 0;
    this.top.setSize(VIEW_WIDTH, h);
    this.bottom.setSize(VIEW_WIDTH, h);
  }
}
