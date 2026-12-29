import Phaser from 'phaser';
import type { RoomTrailData } from '../data_types/room_trail';
import type { DreamSeeds } from '../world/dream_seeds';
import type { TrailWorld } from '../world/trail_world';
import type { ZoneSkin } from '../visuals/zone_skin';
import type { Effects } from './effects';

/** Hình học ảnh, khớp `tools/make_forest_art.py`. */
const ART = { marginPx: 20, turfPx: 32, liftW: 300, rotW: 220, thornW: 160, thornH: 110 };
const DEPTH = { thorn: 3, platform: 2, item: 4, glow: 3 };
const THORN = { tint: 0xffe2ea, glow: 0xff4d6a, alpha: 0.42, spreadPx: 150, glowH: 230 };
const LIFT = { glow: 0x66e6ff, glowPx: 420, alpha: 0.28, pulse: 0.1, rate: 1.7, dropPx: 70 };
const ROT = {
  shakePx: 4,
  shakeRate: 70,
  dropPx: 900,
  dropS: 0.7,
  growS: 0.35,
  dust: 9,
  leaves: 5,
  tilt: 0.12,
};
const SPRING = {
  size: 1.25,
  squashS: 0.5,
  amp: 0.42,
  rate: 24,
  decay: 7,
  sparks: 14,
  tint: 0xff9bd6,
};
const SEED = {
  bobPx: 9,
  rate: 2.1,
  spin: 0.5,
  glowPx: 170,
  glowAlpha: 0.4,
  tint: 0xff9fe0,
  sparks: 16,
  flyMs: 420,
  flyPx: 90,
  grow: 1.7,
};
const RELIC = {
  glowPx: 420,
  glowY: 130,
  tint: 0xffd98a,
  alpha: 0.5,
  pulse: 0.15,
  rate: 1.6,
  spentAlpha: 0.12,
  sparks: 40,
};
const BRUISE = { sparks: 16, thornTint: 0xff7a8a, mist: 14 };
const HEART_BURST = 34;
const SPLASH = { drops: 26, foam: 12, tint: 0xffe6cc };

type Img = Phaser.GameObjects.Image;

/** Hình vật cản và vật nhặt dọc đường (F23 FR10): chỉ đọc mô phỏng. */
export class TrailArt {
  private readonly lifts: { slab: Img; glow: Img }[];
  private readonly rots: Img[];
  private readonly springs: Img[];
  private readonly seeds: { core: Img; glow: Img; shown: boolean }[];
  private readonly relics: { glow: Img; ability: string }[];
  private readonly lit: { setLighting(on: boolean): unknown }[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    data: RoomTrailData,
    private readonly world: TrailWorld,
    private readonly dreams: DreamSeeds,
    private readonly effects: Effects,
    skin: ZoneSkin,
  ) {
    for (const { rect: r } of data.thorns) {
      const bush = scene.add
        .tileSprite(r.x, r.y + r.h + 2, r.w, ART.thornH, 'trail_thorns')
        .setOrigin(0, 1)
        .setTilePosition(r.x, 0)
        .setDepth(DEPTH.thorn);
      // Gai không nhận đèn: màu và quầng đỏ phải đọc được ở mọi phòng.
      bush.setTint(THORN.tint);
      this.glow(THORN.glow, 1, THORN.alpha)
        .setPosition(r.x + r.w * 0.5, r.y + r.h * 0.5)
        .setDisplaySize(r.w + THORN.spreadPx, THORN.glowH);
    }
    this.lifts = world.movers.map(({ rect: r }) => ({
      glow: this.glow(LIFT.glow, LIFT.glowPx, LIFT.alpha).setVisible(skin.liftGlow),
      slab: this.slab(skin.lift, r.w / ART.liftW),
    }));
    this.rots = world.crumbles.map(({ rect: r }) => this.slab(skin.rot, r.w / ART.rotW));
    this.springs = data.springs.map((s) => {
      const img = scene.add
        .image(s.x, s.y + 2, skin.spring)
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.item);
      this.lit.push(img);
      return img;
    });
    this.relics = data.relics.map((r) => {
      const shrine = scene.add
        .image(r.x, r.y + 2, 'trail_shrine')
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.platform);
      this.lit.push(shrine);
      const glow = this.glow(RELIC.tint, RELIC.glowPx, RELIC.alpha);
      return { glow: glow.setPosition(r.x, r.y - RELIC.glowY), ability: r.ability };
    });
    this.seeds = dreams.seeds.map((s) => ({
      glow: this.glow(SEED.tint, SEED.glowPx, SEED.glowAlpha).setPosition(s.data.x, s.data.y),
      core: scene.add.image(s.data.x, s.data.y, 'dream_seed').setDepth(DEPTH.item),
      shown: !s.collected,
    }));
    for (const s of this.seeds) {
      s.core.setVisible(s.shown);
      s.glow.setVisible(s.shown);
    }
  }

  private glow(tint: number, px: number, alpha: number): Img {
    return this.scene.add
      .image(0, 0, 'glow')
      .setDisplaySize(px, px)
      .setTint(tint)
      .setAlpha(alpha)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.glow);
  }

  private slab(key: string, scaleX: number): Img {
    const img = this.scene.add
      .image(0, 0, key)
      .setOrigin(0.5, 0)
      .setScale(scaleX, 1)
      .setDepth(DEPTH.platform);
    this.lit.push(img);
    return img;
  }

  setLighting(on: boolean): void {
    for (const o of this.lit) o.setLighting(on);
  }

  /** Lam mất tim vì hố hay gai: tóe sáng ở chỗ ngã và chỗ đứng lại. */
  onHazard(kind: string, at: { x: number; y: number }, bodyH: number): void {
    const tint = kind === 'thorn' ? BRUISE.thornTint : undefined;
    if (kind === 'water') {
      this.effects.burst('mote', at.x, at.y - bodyH * 0.5, SPLASH.drops, SPLASH.tint);
      this.effects.burst('mist', at.x, at.y - bodyH * 0.5, SPLASH.foam, SPLASH.tint);
    }
    if (kind === 'thorn')
      this.effects.burst('spark', at.x, at.y - bodyH * 0.5, BRUISE.sparks, tint);
    this.effects.burst('mist', this.world.safe.x, this.world.safe.y - bodyH * 0.5, BRUISE.mist);
  }

  onSpring(x: number, y: number): void {
    this.effects.burst('mote', x, y - ART.thornH * 0.5, SPRING.sparks, SPRING.tint);
  }

  onSeed(id: string, heart: boolean): void {
    const i = this.dreams.seeds.findIndex((s) => s.data.id === id);
    const v = this.seeds[i];
    if (!v) return;
    v.shown = false;
    v.glow.setVisible(false);
    const count = heart ? HEART_BURST : SEED.sparks;
    this.effects.burst('mote', v.core.x, v.core.y, count, SEED.tint);
    this.scene.tweens.add({
      targets: v.core,
      y: v.core.y - SEED.flyPx,
      scale: SEED.grow,
      alpha: 0,
      duration: SEED.flyMs,
      ease: 'Cubic.Out',
      onComplete: () => v.core.setVisible(false),
    });
  }

  onRelic(x: number, y: number): void {
    this.effects.burst('mote', x, y - RELIC.glowY, RELIC.sparks, RELIC.tint);
  }

  sync(timeS: number, owned: (ability: string) => boolean): void {
    this.world.movers.forEach(({ rect: r }, i) => {
      const v = this.lifts[i]!;
      const cx = r.x + r.w * 0.5;
      v.slab.setPosition(cx, r.y - ART.turfPx);
      v.glow
        .setPosition(cx, r.y + LIFT.dropPx)
        .setAlpha(LIFT.alpha + LIFT.pulse * Math.sin(timeS * LIFT.rate + i));
    });
    this.world.crumbles.forEach((c, i) => this.syncRot(c, this.rots[i]!, timeS));
    this.world.springs.forEach((s, i) => {
      const k = s.sinceS;
      const wave =
        k < SPRING.squashS * 2
          ? SPRING.amp * Math.exp(-k * SPRING.decay) * Math.cos(k * SPRING.rate)
          : 0;
      this.springs[i]!.setScale(SPRING.size * (1 + wave * 0.5), SPRING.size * (1 - wave));
    });
    this.dreams.seeds.forEach((s, i) => {
      const v = this.seeds[i]!;
      if (!v.shown) return;
      const y = s.data.y + SEED.bobPx * Math.sin(timeS * SEED.rate + i * 2);
      v.core.setPosition(s.data.x, y).setRotation(timeS * SEED.spin + i);
      v.glow.setPosition(s.data.x, y);
    });
    for (const r of this.relics) {
      const lit = !owned(r.ability);
      const alpha = lit
        ? RELIC.alpha + RELIC.pulse * Math.sin(timeS * RELIC.rate)
        : RELIC.spentAlpha;
      r.glow.setAlpha(alpha);
    }
  }

  private syncRot(c: TrailWorld['crumbles'][number], img: Img, timeS: number): void {
    const cx = c.rect.x + c.rect.w * 0.5;
    const top = c.rect.y - ART.turfPx;
    if (c.state === 'gone') {
      const u = Math.min(1, c.elapsedS / ROT.dropS);
      if (img.getData('fell') !== true) {
        img.setData('fell', true);
        this.effects.burst('dust', cx, c.rect.y, ROT.dust);
      }
      img
        .setPosition(cx, top + ROT.dropPx * u * u)
        .setRotation(ROT.tilt * u)
        .setAlpha(1 - u);
      return;
    }
    const shaking = c.state === 'shaking';
    if (img.getData('fell') === true) {
      img.setData('fell', false);
      img.setData('backS', timeS);
    }
    const born = timeS - ((img.getData('backS') as number | undefined) ?? -1);
    const dx = shaking ? ROT.shakePx * Math.sin(timeS * ROT.shakeRate) : 0;
    img
      .setPosition(cx + dx, top + Math.abs(dx) * 0.5)
      .setRotation(0)
      .setAlpha(Math.min(1, Math.max(0, born / ROT.growS)));
  }
}
