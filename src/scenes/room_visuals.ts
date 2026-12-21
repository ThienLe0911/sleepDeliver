import Phaser from 'phaser';
import type { CameraRig } from '../camera/camera_rig';
import type { LightTuning } from '../data_types/light_tuning';
import type { BlurLevel, ParallaxLayer, ParallaxTuning } from '../data_types/parallax_tuning';
import type { RainTuning } from '../data_types/rain_tuning';
import type { RoomData } from '../data_types/room';
import type { ZoneData } from '../data_types/zone_data';
import { gasLampColor, rainFactors } from '../zones/zone_visual';
import type { SpriteManifest } from '../data_types/sprite_manifest';
import type { Rect } from '../core/physics/solid_world';
import { boxBlurRgba } from '../visuals/blur';
import { lanternState } from '../visuals/lantern';
import { selectLights, type LightCandidate } from '../visuals/light_budget';
import { parallaxOffset } from '../visuals/parallax';
import { RainField } from '../visuals/rain_field';
import { changedEffects, type EffectFlags } from '../visuals/effect_flags';
import { snapshotAvg } from '../visuals/snapshot';

const SCREEN_W = 1920;
const SCREEN_H = 1080;
const MARGIN_PX = 64;
const DEPTH_PER_LAYER = 10;
const DEPTH_RAIN_FAR = -5;
const DEPTH_RAIN_NEAR = 200;
const RAIN_COLOR = 0xaac0d8;
const RAIN_WIDTH_PX = 2;
const WALL_MAX_WIDTH_RATIO = 1;
const FLOOR_MIN_HEIGHT_PX = 60;
const LAMP_POST_HEIGHT_PX = 256;
const HEX_BASE = 16;
const COLOR_HASH_SKIP = 1;

interface LayerView {
  data: ParallaxLayer;
  sprite: Phaser.GameObjects.TileSprite | null;
  /** Texture đã mờ có được dùng không (DOF giả, FR3). */
  blurred: boolean;
}

const hex = (c: string): number => parseInt(c.slice(COLOR_HASH_SKIP), HEX_BASE);

/** Phần hình ảnh của một phòng (F2a): lớp nền parallax, sprite có ánh sáng, đèn, mưa. */
export class RoomVisuals {
  private readonly layers: LayerView[] = [];
  private readonly litObjects: Phaser.GameObjects.TileSprite[] = [];
  private readonly lanternLight: Phaser.GameObjects.Light;
  private readonly gasLights: {
    id: string;
    light: Phaser.GameObjects.Light;
    x: number;
    y: number;
  }[] = [];
  private readonly rainFar: RainField;
  private readonly rainNear: RainField;
  private readonly rainGfxFar: Phaser.GameObjects.Graphics;
  private readonly rainGfxNear: Phaser.GameObjects.Graphics;
  private zoneBlend = 0;
  private zone: ZoneData | null = null;
  private timeS = 0;
  private visibleLights = 0;
  private flags: EffectFlags;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly room: RoomData,
    private readonly parallax: ParallaxTuning,
    private readonly lightTuning: LightTuning,
    rain: RainTuning,
    flags: EffectFlags,
    private readonly manifest: SpriteManifest,
    private readonly ref: { x: number; y: number },
  ) {
    this.flags = { ...flags };
    this.buildLayers();
    this.buildSolids();
    this.buildLampPosts();

    scene.lights.setAmbientColor(hex(lightTuning.ambientColor));
    if (flags.lighting) scene.lights.enable();
    else scene.lights.disable();
    this.lanternLight = scene.lights.addLight(
      0,
      0,
      lightTuning.lanternRadiusPx,
      hex(lightTuning.lanternColor),
      lightTuning.lanternIntensity,
    );
    for (const l of room.lights) {
      this.gasLights.push({
        id: l.id,
        x: l.x,
        y: l.y,
        light: scene.lights.addLight(
          l.x,
          l.y,
          lightTuning.gasLampRadiusPx,
          hex(lightTuning.gasLampColor),
          lightTuning.gasLampIntensity,
        ),
      });
    }

    this.rainFar = new RainField(rain.far, SCREEN_W, SCREEN_H);
    this.rainNear = new RainField(rain.near, SCREEN_W, SCREEN_H);
    this.rainGfxFar = scene.add.graphics().setDepth(DEPTH_RAIN_FAR).setVisible(flags.rain);
    this.rainGfxNear = scene.add.graphics().setDepth(DEPTH_RAIN_NEAR).setVisible(flags.rain);
    this.rainTunings = rain;
  }

  private readonly rainTunings: RainTuning;

  /**
   * Đổi cờ hiệu ứng lúc đang chạy (F14 FR1): chỉ đụng tới cờ thật sự đổi. Làm mờ nền xa dựng
   * texture mờ lần đầu khi bật (có bộ nhớ đệm), nên chỉ giật nhẹ một lần.
   */
  setFlags(next: EffectFlags): void {
    const prev = this.flags;
    const changed = changedEffects(prev, next);
    this.flags = { ...next };
    if (changed.includes('lighting')) {
      if (next.lighting) this.scene.lights.enable();
      else this.scene.lights.disable();
      for (const o of this.litObjects) o.setLighting(next.lighting);
    }
    if (changed.includes('rain')) {
      this.rainGfxFar.setVisible(next.rain);
      this.rainGfxNear.setVisible(next.rain);
      if (!next.rain) {
        this.rainGfxFar.clear();
        this.rainGfxNear.clear();
      }
    }
    if (changed.includes('parallaxBlur')) this.applyBlur();
  }

  /** Đặt lại texture từng lớp nền theo cờ `parallaxBlur` hiện tại. */
  private applyBlur(): void {
    for (const view of this.layers) {
      if (view.sprite === null) continue;
      const blur = this.parallax.blurLevels.find((b) => b.level === view.data.blurLevel);
      const useBlur = this.flags.parallaxBlur && blur !== undefined;
      if (useBlur === view.blurred) continue;
      view.sprite.setTexture(
        useBlur ? this.bakeBlurred(view.data.texture, blur) : view.data.texture,
      );
      view.blurred = useBlur;
    }
  }

  private buildLayers(): void {
    for (const data of this.parallax.layers) {
      const view: LayerView = { data, sprite: null, blurred: false };
      this.layers.push(view);
      if (data.depth === 0) continue; // lớp chơi: các khối đặc vẽ ở buildSolids
      const blur = this.parallax.blurLevels.find((b) => b.level === data.blurLevel);
      const useBlur = this.flags.parallaxBlur && blur !== undefined;
      const texture = useBlur ? this.bakeBlurred(data.texture, blur) : data.texture;
      const sprite = this.scene.add
        .tileSprite(0, 0, 1, 1, texture)
        .setOrigin(0, 0)
        .setDepth(data.depth * DEPTH_PER_LAYER);
      view.sprite = sprite;
      view.blurred = useBlur;
    }
  }

  /** Dựng sẵn texture đã mờ một lần (rẻ hơn filter mỗi frame; chạy được cả trên Safari). */
  private bakeBlurred(key: string, blur: BlurLevel): string {
    const name = `${key}__blur${blur.level}`;
    if (this.scene.textures.exists(name)) return name;
    const img = this.scene.textures.get(key).getSourceImage() as HTMLImageElement;
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    if (ctx === null) throw new Error('không tạo được canvas 2D');
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, img.width, img.height);
    const blurred = boxBlurRgba(data.data, img.width, img.height, blur.radiusPx, blur.passes);
    ctx.putImageData(new ImageData(blurred, img.width, img.height), 0, 0);
    this.scene.textures.addCanvas(name, canvas);
    return name;
  }

  private buildSolids(): void {
    for (const s of this.room.solids) {
      const key = solidTexture(s);
      const tile = this.scene.add.tileSprite(s.x, s.y, s.w, s.h, key).setOrigin(0, 0).setDepth(0);
      tile.setLighting(this.flags.lighting);
      this.litObjects.push(tile);
    }
  }

  private buildLampPosts(): void {
    const floorY = this.ref.y;
    for (const l of this.room.lights) {
      const post = this.scene.add
        .tileSprite(l.x, floorY, this.textureWidth('lamp_post'), LAMP_POST_HEIGHT_PX, 'lamp_post')
        .setOrigin(0.5, 1)
        .setDepth(0);
      post.setLighting(this.flags.lighting);
      this.litObjects.push(post);
    }
  }

  private textureWidth(key: string): number {
    return this.scene.textures.get(key).getSourceImage().width;
  }

  /** Áp tiến độ ngủ của khu lên đèn ga và mưa (F6a FR5). */
  setZoneBlend(blend: number, zone: ZoneData): void {
    this.zoneBlend = blend;
    this.zone = zone;
    const color = gasLampColor(blend, zone);
    for (const l of this.gasLights) l.light.setColor(color);
  }

  /** Một tick mô phỏng (tick cố định 60 Hz). */
  tick(deltaS: number): void {
    this.timeS += deltaS;
    if (this.flags.rain) {
      this.rainFar.step(deltaS);
      this.rainNear.step(deltaS);
    }
  }

  /** Mỗi frame: đặt lớp nền, đèn và mưa theo camera và Lam. */
  render(rig: CameraRig, lam: { x: number; y: number; facing: -1 | 1 }): void {
    const view = rig.view();
    this.renderLayers(rig, view);
    if (this.flags.lighting) this.renderLights(rig, lam);
    if (this.flags.rain) {
      this.drawRain(this.rainGfxFar, this.rainFar, this.rainTunings.far, rig, view);
      this.drawRain(this.rainGfxNear, this.rainNear, this.rainTunings.near, rig, view);
    }
  }

  private renderLayers(rig: CameraRig, view: Rect): void {
    const cam = { x: rig.x - this.ref.x, y: rig.y - this.ref.y };
    for (const lv of this.layers) {
      const sprite = lv.sprite;
      if (sprite === null) continue;
      const d = lv.data;
      const off = parallaxOffset(d, cam, this.timeS);
      const tex = this.scene.textures.get(d.texture).getSourceImage();
      const left = view.x - MARGIN_PX;
      const width = view.w + MARGIN_PX + MARGIN_PX;
      let scaleX = d.displayScale;
      let scaleY = d.displayScale;
      let top: number;
      let height = tex.height * d.displayScale;
      if (d.anchor === 'view') {
        height = view.h + MARGIN_PX + MARGIN_PX;
        scaleY = height / tex.height;
        scaleX = scaleY;
        top = view.y - MARGIN_PX;
      } else if (d.anchor === 'top') {
        top = view.y + off.y - cam.y;
      } else {
        top = this.ref.y - height - d.liftPx + off.y;
      }
      sprite.setPosition(left, top);
      sprite.setSize(width, height);
      sprite.setTileScale(scaleX, scaleY);
      sprite.setTilePosition((left - off.x) / scaleX, 0);
    }
  }

  private renderLights(rig: CameraRig, lam: { x: number; y: number; facing: -1 | 1 }): void {
    const lantern = lanternState(lam, this.timeS, this.lightTuning);
    this.lanternLight.setPosition(lantern.x, lantern.y);
    this.lanternLight.setIntensity(lantern.intensity);
    const candidates: LightCandidate[] = [
      { id: 'lantern', x: lantern.x, y: lantern.y, isLantern: true },
      ...this.gasLights.map((g) => ({ id: g.id, x: g.x, y: g.y, isLantern: false })),
    ];
    const chosen = new Set(
      selectLights(candidates, { x: rig.x, y: rig.y }, this.lightTuning.maxLights).map((c) => c.id),
    );
    this.lanternLight.setVisible(chosen.has('lantern'));
    for (const g of this.gasLights) g.light.setVisible(chosen.has(g.id));
    this.visibleLights = chosen.size;
  }

  private drawRain(
    g: Phaser.GameObjects.Graphics,
    field: RainField,
    tuning: RainTuning['far'],
    rig: CameraRig,
    view: Rect,
  ): void {
    const z = rig.zoom;
    const tail = field.tailOffset();
    g.clear();
    const f = this.zone ? rainFactors(this.zoneBlend, this.zone) : { alpha: 1, dropFraction: 1 };
    g.lineStyle(RAIN_WIDTH_PX / z, RAIN_COLOR, tuning.alpha * f.alpha);
    g.beginPath();
    const all = field.drops();
    const shown = Math.ceil(all.length * f.dropFraction);
    for (let i = 0; i < shown; i++) {
      const d = all[i]!;
      const x = view.x + d.x / z;
      const y = view.y + d.y / z;
      g.moveTo(x, y);
      g.lineTo(x + tail.x / z, y + tail.y / z);
    }
    g.strokePath();
  }

  /** Tọa độ thế giới → tọa độ canvas (px) của camera chính, cho test hình ảnh. */
  toCanvas(rig: CameraRig, wx: number, wy: number): { x: number; y: number } {
    const half = 0.5;
    return {
      x: (wx - rig.x) * rig.zoom + SCREEN_W * half,
      y: (wy - rig.y) * rig.zoom + SCREEN_H * half,
    };
  }

  /** Trung bình RGB của một ô trên canvas (dùng cho e2e). */
  avg(x: number, y: number, w: number, h: number): Promise<[number, number, number]> {
    return snapshotAvg(this.scene.game, x, y, w, h);
  }

  debug(): unknown {
    return {
      flags: this.flags,
      layers: this.layers.map((l) => ({
        id: l.data.id,
        depth: l.data.depth,
        blurLevel: l.data.blurLevel,
        blurred: l.blurred,
        textureKey: l.sprite?.texture.key ?? null,
        objectDepth: l.data.depth * DEPTH_PER_LAYER,
        tilePositionX: l.sprite?.tilePositionX ?? 0,
      })),
      lightingOn: this.flags.lighting,
      rainVisible: this.rainGfxFar.visible && this.rainGfxNear.visible,
      rainDrops: this.flags.rain ? this.rainFar.drops().length + this.rainNear.drops().length : 0,
      visibleLights: this.flags.lighting ? this.visibleLights : 0,
    };
  }
}

/** Chọn texture cho một khối đặc: sàn/mái dày → đất, cột cao hẹp → tường, còn lại → bệ. */
function solidTexture(s: Rect): string {
  if (s.h >= FLOOR_MIN_HEIGHT_PX && s.w > s.h) return 'ground_tile';
  if (s.h > s.w * WALL_MAX_WIDTH_RATIO) return 'wall_tile';
  return 'platform_tile';
}

export function loadVisualAssets(scene: Phaser.Scene, manifest: SpriteManifest): void {
  for (const [id, s] of Object.entries(manifest.sprites)) {
    scene.load.image(id, s.normal !== undefined ? [s.albedo, s.normal] : s.albedo);
  }
}

/** LUT màu của hậu kỳ (F2b): nạp mọi phòng, kể cả `?room=plain` khi thử hậu kỳ. */
export function loadLutAssets(scene: Phaser.Scene, manifest: SpriteManifest): void {
  for (const [id, path] of Object.entries(manifest.luts)) scene.load.image(id, path);
}
