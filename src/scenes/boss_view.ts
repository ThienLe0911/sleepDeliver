import Phaser from 'phaser';
import type { Boss } from '../bosses/boss';
import type { BossFight } from '../bosses/boss_fight';
import type { BossHazard } from '../bosses/boss_hazard';
import { bodyRect } from '../combat/hit_resolver';
import type { TrainSet } from '../bosses/train_set';
import figuresJson from '../../data/visuals/figures.json';
import { loadFigureSet } from '../data_types/figure_data';
import { FigureView } from './figure_view';
import { BossArt } from './boss_art';
import { DebtWhaleArt } from './debt_whale_art';
import { MotherRootArt } from './mother_root_art';
import { t } from '../core/i18n/text';

export const BOSS_HUD_KEY = 'bossHud';

export interface BossHudInput {
  visible: boolean;
  ratio: number;
  name: string;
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
const DEPTH_TRAIN = 2;
const COLOR_CAR = 0x4a4452;
const COLOR_CAR_TOP = 0x6a6272;
const COLOR_STRIPE = 0x8a9ab0;
const CAR_HEIGHT = 330;
const CAR_THICK = 80;
const STRIPE_W = 90;
const STRIPE_H = 10;
const STRIPE_GAP = 360;
const STRIPE_Y = 120;
const STRIPE_ALPHA = 0.5;
const MS_PER_S = 1000;
const TINT_DONE = 0.6;
const TINT_FLASH = 0.7;

/** Hình khối tạm của boss và vật nguy hiểm (F7a); mô phỏng không phụ thuộc lớp này. */
export class BossView {
  private readonly body: Phaser.GameObjects.Rectangle;
  private readonly face: Phaser.GameObjects.Rectangle;
  private readonly hand: Phaser.GameObjects.Rectangle;
  private readonly hazards = new Map<string, Phaser.GameObjects.Rectangle>();
  private readonly figure: FigureView;
  /** Bản sprite (F22); `null` ở phòng hình khối. */
  readonly art: BossArt | MotherRootArt | DebtWhaleArt | null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly boss: Boss,
    private readonly fight: BossFight,
    private readonly train: TrainSet | null,
    art: { secondS: number; lit: boolean } | null,
  ) {
    const b = boss.body;
    const Art = boss.data.dives
      ? DebtWhaleArt
      : boss.data.defeat === 'lanterns'
        ? MotherRootArt
        : BossArt;
    this.art = art ? new Art(scene, boss, fight, art.secondS, art.lit) : null;
    if (train && !art) this.buildTrain(train);
    this.body = scene.add
      .rectangle(b.x, b.y, b.w, b.h, COLOR_BOSS)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH_BOSS)
      .setVisible(false);
    const set = loadFigureSet(figuresJson);
    this.figure = new FigureView(scene, set, set.figures.boss_conductor, DEPTH_BOSS);
    this.face = scene.add
      .rectangle(b.x, b.y - b.h * FACE_Y, FACE_SIZE, FACE_SIZE, COLOR_FACE)
      .setDepth(DEPTH_BOSS)
      .setVisible(false);
    this.hand = scene.add
      .rectangle(b.x, b.y - b.h * FACE_Y, HAND_W, HAND_H, COLOR_HAND)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH_BOSS)
      .setVisible(!art);
  }

  private stripes: Phaser.GameObjects.Rectangle[] = [];
  private stripeSpan = 0;

  private buildTrain(train: TrainSet): void {
    const y = train.data.floorY;
    for (const c of train.cars) {
      this.scene.add
        .rectangle(c.x, y, c.w, CAR_THICK, COLOR_CAR_TOP)
        .setOrigin(0, 0)
        .setDepth(DEPTH_TRAIN);
      this.scene.add
        .rectangle(c.x, y - CAR_HEIGHT, c.w, CAR_HEIGHT, COLOR_CAR, ALPHA_WARN)
        .setOrigin(0, 0)
        .setDepth(DEPTH_TRAIN);
    }
    // Vạch dưới gầm tàu cuộn nhanh để gợi tốc độ (chỉ hình ảnh).
    this.stripeSpan = train.rightX - train.leftX + STRIPE_GAP;
    const count = Math.ceil(this.stripeSpan / STRIPE_GAP);
    for (let i = 0; i < count; i++) {
      this.stripes.push(
        this.scene.add
          .rectangle(
            train.leftX + i * STRIPE_GAP,
            y + STRIPE_Y,
            STRIPE_W,
            STRIPE_H,
            COLOR_STRIPE,
            STRIPE_ALPHA,
          )
          .setOrigin(0, 0)
          .setDepth(DEPTH_TRAIN),
      );
    }
  }

  private scrollStripes(): void {
    const train = this.train;
    if (!train || this.fight.runner.phaseIndex === 0) return;
    const t = this.scene.time.now / MS_PER_S;
    const shift = (t * train.data.scrollSpeedPxS) % this.stripeSpan;
    this.stripes.forEach((s, i) => {
      const x = train.leftX + ((i * STRIPE_GAP - shift + this.stripeSpan) % this.stripeSpan);
      s.setX(x);
    });
  }

  /** Vẽ theo thời gian mô phỏng `timeS`; tạm dừng thì hình đứng yên. */
  update(timeS: number): void {
    const hud: BossHudInput = {
      visible: this.fight.state === 'fighting',
      ratio: this.boss.healthFraction,
      name: t(`ui.boss.${this.boss.id}`),
    };
    this.scene.registry.set(BOSS_HUD_KEY, hud);
    if (this.art) {
      this.art.update(timeS, this.train?.data.scrollSpeedPxS ?? 0);
      return;
    }
    this.scrollStripes();
    const b = this.boss.body;
    this.body.setPosition(b.x, b.y);
    this.face.setPosition(b.x, b.y - b.h * FACE_Y);
    this.hand.setPosition(b.x, b.y - b.h * FACE_Y);
    this.figure.draw({
      x: b.x,
      y: b.y,
      box: { w: b.w, h: b.h },
      facing: -1,
      timeS: this.scene.time.now / MS_PER_S,
      motion: { moving: false, action: 'none', hurt: false },
      tint: this.boss.defeated
        ? { color: COLOR_BOSS_DONE, amount: TINT_DONE }
        : this.boss.flashLeftS > 0
          ? { color: COLOR_BOSS_FLASH, amount: TINT_FLASH }
          : null,
      alpha: 1,
      visible: true,
    });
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
