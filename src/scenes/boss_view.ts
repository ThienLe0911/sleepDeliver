import Phaser from 'phaser';
import type { Boss } from '../bosses/boss';
import type { BossFight } from '../bosses/boss_fight';
import type { BossHazard } from '../bosses/boss_hazard';
import { bodyRect } from '../combat/hit_resolver';

export const BOSS_HUD_KEY = 'bossHud';

export interface BossHudInput {
  visible: boolean;
  ratio: number;
}

const DEPTH_BOSS = 8;
const DEPTH_HAZARD = 9;
const COLOR_BOSS = 0x6a5a8c;
const COLOR_BOSS_FLASH = 0xffffff;
const COLOR_BOSS_DONE = 0x4a4a52;
const COLOR_FACE = 0xe8e0c0;
const COLOR_HAND = 0x222222;
const COLOR_RING_WARN = 0xe0b040;
const COLOR_RING_HOT = 0xe04040;
const ALPHA_WARN = 0.25;
const ALPHA_HOT = 0.75;
const FACE_SIZE = 70;
const FACE_Y = 0.78;
const HAND_W = 6;
const HAND_H = 28;
const HAND_DEG_PER_TICK = 6;

/** Hình khối tạm của boss và vật nguy hiểm (F7a); mô phỏng không phụ thuộc lớp này. */
export class BossView {
  private readonly body: Phaser.GameObjects.Rectangle;
  private readonly face: Phaser.GameObjects.Rectangle;
  private readonly hand: Phaser.GameObjects.Rectangle;
  private readonly hazards = new Map<string, Phaser.GameObjects.Rectangle>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly boss: Boss,
    private readonly fight: BossFight,
  ) {
    const b = boss.body;
    this.body = scene.add
      .rectangle(b.x, b.y, b.w, b.h, COLOR_BOSS)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH_BOSS);
    this.face = scene.add
      .rectangle(b.x, b.y - b.h * FACE_Y, FACE_SIZE, FACE_SIZE, COLOR_FACE)
      .setDepth(DEPTH_BOSS);
    this.hand = scene.add
      .rectangle(b.x, b.y - b.h * FACE_Y, HAND_W, HAND_H, COLOR_HAND)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH_BOSS);
  }

  update(): void {
    const b = this.boss.body;
    this.body.setPosition(b.x, b.y);
    this.face.setPosition(b.x, b.y - b.h * FACE_Y);
    this.hand.setPosition(b.x, b.y - b.h * FACE_Y);
    this.body.setFillStyle(
      this.boss.defeated
        ? COLOR_BOSS_DONE
        : this.boss.flashLeftS > 0
          ? COLOR_BOSS_FLASH
          : COLOR_BOSS,
    );
    // Kim giây nhảy theo nhịp; dừng khi đồng hồ dừng.
    this.hand.setAngle(this.fight.clock.tickIndex * HAND_DEG_PER_TICK);
    this.syncHazards();
    const hud: BossHudInput = {
      visible: this.fight.state === 'fighting',
      ratio: this.boss.healthFraction,
    };
    this.scene.registry.set(BOSS_HUD_KEY, hud);
  }

  private syncHazards(): void {
    const alive = new Set<string>();
    for (const h of this.fight.hazards) {
      alive.add(h.id);
      let r = this.hazards.get(h.id);
      if (!r) {
        r = this.scene.add.rectangle(0, 0, 1, 1, COLOR_RING_WARN).setDepth(DEPTH_HAZARD);
        this.hazards.set(h.id, r);
      }
      this.styleHazard(r, h);
    }
    for (const [id, r] of this.hazards) {
      if (alive.has(id)) continue;
      r.destroy();
      this.hazards.delete(id);
    }
  }

  private styleHazard(r: Phaser.GameObjects.Rectangle, h: BossHazard): void {
    const rect = bodyRect(h.body);
    r.setOrigin(0, 0).setPosition(rect.x, rect.y).setSize(rect.w, rect.h);
    r.setFillStyle(h.active ? COLOR_RING_HOT : COLOR_RING_WARN, h.active ? ALPHA_HOT : ALPHA_WARN);
  }
}
