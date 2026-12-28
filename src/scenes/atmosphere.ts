import Phaser from 'phaser';
import type { Rect } from '../core/physics/solid_world';
import type { RoomMood } from '../data_types/atmosphere_data';
import { hexColor } from '../visuals/color';

const FOG = {
  farDepth: -25,
  nearDepth: -5,
  farScroll: 0.35,
  nearScroll: 0.82,
  farSpeed: 12,
  nearSpeed: -22,
  farScale: 1.7,
  nearScale: 1.35,
  farLift: 60,
  nearSink: 150,
  nearAlpha: 0.7,
};
const RAY = { depth: -12, scroll: 0.42, scale: 2.1, sway: 0.18, rateHz: 0.09 };
const FLY = {
  parallax: 0.92,
  minPx: 14,
  maxPx: 34,
  wanderPx: 46,
  slow: 0.25,
  fast: 0.7,
  blinkMin: 0.5,
  blinkMax: 1.7,
  frontDepth: 8,
  backDepth: -8,
  frontEvery: 3,
};
const LEAF = {
  fallMin: 38,
  fallMax: 85,
  drift: -34,
  swayPx: 60,
  swayRate: 0.9,
  spin: 1.4,
  scaleMin: 0.5,
  scaleMax: 1.15,
  frontDepth: 9,
  backDepth: -7,
  alpha: 0.85,
};
const MARGIN_PX = 120;
const SEED_STEP = 0.61803398875;

/** Số giả ngẫu nhiên 0..1 tất định theo chỉ số. */
const pick = (i: number, salt: number): number => ((i + 1) * SEED_STEP * (salt + 1)) % 1;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const wrap = (v: number, start: number, size: number): number =>
  start + ((((v - start) % size) + size) % size);

/** Sương trôi, tia sáng, đom đóm và lá rơi của một phòng (F22 FR4). Chỉ vẽ, theo thời gian mô phỏng. */
export class Atmosphere {
  private readonly fogFar: Phaser.GameObjects.TileSprite;
  private readonly fogNear: Phaser.GameObjects.TileSprite;
  private readonly rays: Phaser.GameObjects.TileSprite;
  private readonly flies: Phaser.GameObjects.Image[];
  private readonly leaves: Phaser.GameObjects.Image[];

  constructor(
    scene: Phaser.Scene,
    private readonly mood: RoomMood,
    private readonly floorY: number,
  ) {
    const fog = (depth: number, scale: number, alpha: number): Phaser.GameObjects.TileSprite =>
      scene.add
        .tileSprite(0, 0, 1, 1, 'bg_fog')
        .setOrigin(0, 0)
        .setDepth(depth)
        .setTint(hexColor(mood.fogColor))
        .setTileScale(scale, scale)
        .setAlpha(alpha);
    this.fogFar = fog(FOG.farDepth, FOG.farScale, mood.fogAlpha);
    this.fogNear = fog(FOG.nearDepth, FOG.nearScale, mood.fogAlpha * FOG.nearAlpha);
    this.rays = scene.add
      .tileSprite(0, 0, 1, 1, 'bg_rays')
      .setOrigin(0, 0)
      .setDepth(RAY.depth)
      .setTint(hexColor(mood.rayColor))
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTileScale(RAY.scale, RAY.scale);
    this.flies = Array.from({ length: mood.fireflies }, (_, i) => {
      const size = lerp(FLY.minPx, FLY.maxPx, pick(i, 1));
      return scene.add
        .image(0, 0, 'glow')
        .setDisplaySize(size, size)
        .setTint(hexColor(mood.fireflyColor))
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(i % FLY.frontEvery === 0 ? FLY.frontDepth : FLY.backDepth);
    });
    this.leaves = Array.from({ length: mood.leaves }, (_, i) =>
      scene.add
        .image(0, 0, 'leaf')
        .setTint(hexColor(mood.leafColor))
        .setAlpha(LEAF.alpha)
        .setScale(lerp(LEAF.scaleMin, LEAF.scaleMax, pick(i, 2)))
        .setDepth(i % 2 === 0 ? LEAF.frontDepth : LEAF.backDepth),
    );
  }

  /** `liftY`: máy quay đã leo lên bao xa (âm là lên cao); sương xa đi theo, sương gần ở lại. */
  render(view: Rect, timeS: number, liftY = 0): void {
    const band = (
      s: Phaser.GameObjects.TileSprite,
      y: number,
      scale: number,
      scroll: number,
      speed: number,
    ): void => {
      // Bớt một hàng điểm ảnh ở mỗi mép: lấy mẫu vòng sẽ kéo mép dưới lên thành vệt kẻ ngang.
      s.setPosition(view.x - MARGIN_PX, y);
      s.setSize(view.w + MARGIN_PX * 2, (s.texture.getSourceImage().height - 2) * scale);
      s.setTilePosition((view.x * scroll + timeS * speed + this.mood.offsetPx) / scale, 1);
    };
    const farH = this.fogFar.texture.getSourceImage().height * FOG.farScale;
    const nearH = this.fogNear.texture.getSourceImage().height * FOG.nearScale;
    band(
      this.fogFar,
      this.floorY + liftY * (1 - FOG.farScroll) - farH - FOG.farLift,
      FOG.farScale,
      FOG.farScroll,
      FOG.farSpeed,
    );
    band(
      this.fogNear,
      this.floorY - nearH + FOG.nearSink,
      FOG.nearScale,
      FOG.nearScroll,
      FOG.nearSpeed,
    );
    band(this.rays, view.y, RAY.scale, RAY.scroll, 0);
    const sway = Math.sin(timeS * RAY.rateHz * Math.PI * 2);
    this.rays.setAlpha(this.mood.rayAlpha * (1 - RAY.sway + RAY.sway * sway));

    const w = view.w + MARGIN_PX * 2;
    const h = view.h + MARGIN_PX * 2;
    const left = view.x - MARGIN_PX;
    const top = view.y - MARGIN_PX;
    this.flies.forEach((f, i) => {
      const rate = lerp(FLY.slow, FLY.fast, pick(i, 0));
      const a = timeS * rate + i;
      const bx = pick(i, 2) * w + view.x * (1 - FLY.parallax) + Math.sin(a) * FLY.wanderPx;
      const by = pick(i, 1) * h + Math.cos(a + i) * FLY.wanderPx;
      const blink = Math.sin(timeS * lerp(FLY.blinkMin, FLY.blinkMax, pick(i, 0)) + i * 2);
      f.setPosition(wrap(bx, left, w), wrap(by, top, h)).setAlpha(0.5 + 0.5 * blink);
    });
    this.leaves.forEach((l, i) => {
      const fall = lerp(LEAF.fallMin, LEAF.fallMax, pick(i, 0));
      const s = timeS * LEAF.swayRate + i * 2;
      l.setPosition(
        wrap(pick(i, 1) * w + timeS * LEAF.drift + Math.sin(s) * LEAF.swayPx, left, w),
        wrap(pick(i, 2) * h + timeS * fall, top, h),
      ).setRotation(Math.sin(s) * LEAF.spin + i);
    });
  }
}
