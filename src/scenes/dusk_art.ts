import Phaser from 'phaser';
import type { RoomData } from '../data_types/room';
import type { WaterData } from '../data_types/room_trail';
import { HaggleFishBehavior } from '../enemies/behaviors/haggle_fish';
import type { Enemy } from '../enemies/enemy';
import type { Player } from '../player/player';
import { hexColor } from '../visuals/color';
import type { TrailWorld } from '../world/trail_world';
import type { Effects } from './effects';
import { WhaleFigure } from './whale_figure';

/** Mép nước trong ảnh nằm ở hàng `rimPx`; phía dưới ảnh là màu đáy. */
const WATER = {
  key: 'dusk_water',
  rimPx: 14,
  h: 512,
  deep: 0x1a1a40,
  extraPx: 420,
  frontPxS: 14,
  backPxS: -9,
  backLiftPx: 96,
  backScale: 1.25,
  backTint: 0xffe2d2,
  bobPx: 2.5,
  bobRate: 1.1,
};
const GLINT = { key: 'dusk_glint', h: 256, alpha: 0.42, wave: 0.18, rate: 0.7, pxS: 22, drop: 4 };
const DEPTH = { back: -6, boat: 5.5, mark: 6, front: 7, glint: 7.1 };
const BOAT = {
  key: 'paper_boat',
  scale: 1.12,
  sinkPx: 26,
  bobPx: 3,
  rate: 4,
  lean: 0.00022,
  leanMax: 0.14,
  rock: 0.03,
  ease: 10,
  wakeEveryS: 0.06,
  wakePx: 46,
  wakeMinVx: 90,
};
const FOAM = { tint: 0xffe6cc, land: 9 };
const FISH = {
  shadow: 0x2a1230,
  shadowAlpha: 0.4,
  w: 100,
  h: 20,
  belowPx: 20,
  ring: 0xffd08a,
  rings: 3,
  ringW: 150,
  rate: 2.2,
  flat: 0.26,
  line: 4,
  bubbleEveryS: 0.05,
  splash: 12,
};

type Tile = Phaser.GameObjects.TileSprite;

interface Setup {
  floorY: number;
  /** Kình Ngư ngủ yên giữa vực sau khi khu đã ngủ. */
  sleeper: { x: number; y: number } | null;
  tint: string;
}

/** Nước của Chợ Nổi (F33 FR9) và Ghe Giấy dưới chân Lam (F35 FR4). Chỉ đọc mô phỏng. */
export class DuskArt {
  private readonly fronts: { pool: WaterData; tile: Tile; glint: Tile }[];
  private readonly back: Tile;
  private readonly boat: Phaser.GameObjects.Image;
  private readonly marks: Phaser.GameObjects.Graphics;
  private readonly fish: { en: Enemy; b: HaggleFishBehavior; last: string }[] = [];
  private readonly whale: WhaleFigure | null;
  private lastTimeS = 0;
  private boatSize = 0;
  private wakeS = 0;
  private bubbleS = 0;
  private wasSurfing = false;

  constructor(
    scene: Phaser.Scene,
    room: RoomData,
    private readonly trail: TrailWorld,
    enemies: readonly Enemy[],
    private readonly effects: Effects,
    private readonly o: Setup,
  ) {
    const tint = hexColor(o.tint);
    const tile = (key: string, x: number, y: number, w: number, h: number, depth: number): Tile =>
      scene.add.tileSprite(x, y, w, h, key).setOrigin(0, 0).setDepth(depth).setTint(tint);
    // Mặt sông trải ra sau lưng, nối chân trời với bờ; nước trước mặt chỉ có ở vũng thật.
    const backY = o.floorY - WATER.backLiftPx;
    const backH = WATER.h * WATER.backScale;
    this.back = tile(WATER.key, -WATER.backLiftPx, backY, room.widthPx * 2, backH, DEPTH.back)
      .setTileScale(WATER.backScale)
      .setTint(Phaser.Display.Color.GetColor(...mixTint(tint, WATER.backTint)));
    const sea = (x: number, y: number, w: number, depth: number): void => {
      scene.add
        .rectangle(x, y, w, room.heightPx + WATER.extraPx - y, WATER.deep)
        .setOrigin(0, 0)
        .setDepth(depth);
    };
    sea(-WATER.backLiftPx, backY + backH - 2, room.widthPx * 2, DEPTH.back);
    this.fronts = trail.waters.map((pool) => {
      const y = pool.y - WATER.rimPx;
      if (y + WATER.h < room.heightPx + WATER.extraPx)
        sea(pool.x, y + WATER.h - 2, pool.w, DEPTH.front);
      return {
        pool,
        tile: tile(WATER.key, pool.x, y, pool.w, WATER.h, DEPTH.front),
        glint: tile(GLINT.key, pool.x, pool.y + GLINT.drop, pool.w, GLINT.h, DEPTH.glint)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(GLINT.alpha),
      };
    });
    for (const en of enemies)
      if (en.behavior instanceof HaggleFishBehavior)
        this.fish.push({ en, b: en.behavior, last: '' });
    this.boat = scene.add
      .image(0, 0, BOAT.key)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.boat)
      .setVisible(false);
    this.marks = scene.add.graphics().setDepth(DEPTH.mark);
    this.whale = o.sleeper ? new WhaleFigure(scene, true) : null;
  }

  sync(timeS: number, player: Player): void {
    const dt = Math.max(0, timeS - this.lastTimeS);
    this.lastTimeS = timeS;
    this.back.setTilePosition((timeS * WATER.backPxS) / WATER.backScale, 0);
    this.fronts.forEach((f, i) => {
      const bob = Math.sin(timeS * WATER.bobRate + i) * WATER.bobPx;
      f.tile
        .setTilePosition(f.pool.x + timeS * WATER.frontPxS, 1)
        .setY(f.pool.y - WATER.rimPx + bob);
      f.glint
        .setTilePosition(f.pool.x - timeS * GLINT.pxS, 1)
        .setAlpha(GLINT.alpha + GLINT.wave * Math.sin(timeS * GLINT.rate + i * 2));
    });
    this.syncBoat(timeS, dt, player);
    this.marks.clear();
    this.bubbleS += dt;
    for (const f of this.fish) this.syncFish(f, timeS);
    if (this.bubbleS >= FISH.bubbleEveryS) this.bubbleS = 0;
    const s = this.o.sleeper;
    if (s) this.whale?.draw({ x: s.x, waterY: s.y, rise: 1, ink: 0, lid: 1, flinch: false, timeS });
  }

  /** Ghe mở ra khi chạm nước, nghiêng theo đà, rẽ bọt sau đuôi. */
  private syncBoat(timeS: number, dt: number, p: Player): void {
    const pool = this.trail.surfing;
    const b = p.body;
    this.boatSize += ((pool ? 1 : 0) - this.boatSize) * Math.min(1, dt * BOAT.ease);
    const lean = Math.max(-BOAT.leanMax, Math.min(BOAT.leanMax, -p.vx * BOAT.lean));
    const y = (pool ? pool.y : b.y) + BOAT.sinkPx + Math.sin(timeS * BOAT.rate) * BOAT.bobPx;
    this.boat
      .setVisible(this.boatSize > WATER.bobPx * BOAT.lean)
      .setPosition(b.x, y)
      .setRotation(lean + Math.sin(timeS * BOAT.rate * 0.5) * BOAT.rock)
      .setFlipX(p.facing < 0)
      .setScale(BOAT.scale * this.boatSize);
    if (pool && !this.wasSurfing) {
      this.effects.burst('mist', b.x, pool.y, FOAM.land, FOAM.tint);
      this.effects.burst('mote', b.x, pool.y, FOAM.land, FOAM.tint);
    }
    this.wasSurfing = pool !== null;
    this.wakeS += dt;
    if (!pool || Math.abs(p.vx) < BOAT.wakeMinVx || this.wakeS < BOAT.wakeEveryS) return;
    this.wakeS = 0;
    const stern = b.x - Math.sign(p.vx) * BOAT.wakePx;
    this.effects.burst('mist', stern, pool.y, 1, FOAM.tint);
    this.effects.burst('mote', stern, pool.y, 1, FOAM.tint);
  }

  /** Bóng cá lượn dưới mặt nước; vòng sóng dồn lại là sắp phóng. */
  private syncFish(f: DuskArt['fish'][number], timeS: number): void {
    const { en, b } = f;
    const phase = en.stateName === 'restless' ? b.phaseName : '';
    const { x } = en.body;
    const y = en.home.y;
    if (phase !== f.last && (phase === 'leap' || f.last === 'leap')) {
      this.effects.burst('mist', x, y, FISH.splash * 0.5, FOAM.tint);
      this.effects.burst('mote', x, y, FISH.splash, FOAM.tint);
    }
    f.last = phase;
    if (phase !== 'swim' && phase !== 'bubble') return;
    this.marks
      .fillStyle(FISH.shadow, FISH.shadowAlpha)
      .fillEllipse(x, y + FISH.belowPx, FISH.w, FISH.h);
    const hot = phase === 'bubble';
    for (let i = 0; i < FISH.rings; i++) {
      const u = (timeS * FISH.rate * (hot ? 1 : 0.5 * 0.5) + i / FISH.rings) % 1;
      const w = FISH.ringW * (0.5 + u);
      this.marks
        .lineStyle(FISH.line, hot ? FISH.ring : FOAM.tint, (1 - u) * (hot ? 1 : FISH.shadowAlpha))
        .strokeEllipse(x, y, w, w * FISH.flat);
    }
    if (hot && this.bubbleS >= FISH.bubbleEveryS)
      this.effects.burst('mote', x + Math.sin(timeS * FISH.ringW) * FISH.w * 0.5, y, 2, FOAM.tint);
  }
}

/** Nhân hai màu nhuộm. */
function mixTint(a: number, b: number): [number, number, number] {
  const p = Phaser.Display.Color.IntegerToColor(a);
  const q = Phaser.Display.Color.IntegerToColor(b);
  const full = Phaser.Display.Color.IntegerToColor(FULL).red;
  return [(p.red * q.red) / full, (p.green * q.green) / full, (p.blue * q.blue) / full];
}
const FULL = 0xffffff;
