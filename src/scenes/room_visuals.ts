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
import type { RoomMood } from '../data_types/atmosphere_data';
import { hexColor } from '../visuals/color';
import { Atmosphere } from './atmosphere';
import { snapshotAvg } from '../visuals/snapshot';

const SCREEN_W = 1920;
const SCREEN_H = 1080;
const MARGIN_PX = 64;
const DEPTH_PER_LAYER = 10;
const DEPTH_RAIN_FAR = -5;
const DEPTH_RAIN_NEAR = 200;
const MOTE_COLOR = 0xfff2c4;
const MOTE_WIDTH_PX = 3;
const FLOOR_MIN_HEIGHT_PX = 60;
const DEPTH_GATE = 1;
const DEPTH_FRONT = 7;
/** Hình học của ảnh khối (khớp `tools/make_forest_art.py`): cỏ nhô trên mặt va chạm, lề hai bên. */
const BLOCK = {
  turfPx: 32,
  marginPx: 20,
  groundPx: 128,
  undersidePx: 240,
  islandMaxPx: 1300,
  grassSinkPx: 16,
  grassScale: 0.72,
  grassPx: 90,
  deepColor: 0x0a161a,
};
const PLATFORM_WIDTHS = { small: 300, medium: 400, large: 500 };
const POST = { glowY: 200, glowPx: 340, glowAlpha: 0.3, pulse: 0.12, rate: 1.3 };
const GATE = { glowW: 250, glowH: 470, glowY: 190, alpha: 0.5, pulse: 0.14, rate: 1.1 };
const MIST_SEA = { depth: -6, abovePx: 260, deepAlpha: 0.35 };
const WATER = {
  topPx: 10,
  depthPx: 44,
  color: 0x2f9aa0,
  alpha: 0.34,
  shine: 0xc8fff2,
  ripples: 26,
  minW: 40,
  varW: 130,
  alphaMax: 0.55,
  line: 2,
};
const SKY_OFFSET_FACTOR = 0.12;
/** Lớp nền chỉ trôi dọc rất nhẹ để chân lớp không tách khỏi mặt đất. */
const LAYER_DRIFT_Y = 0.08;
const TRIM_ROWS = 3;
const RIPPLE_STEP = 0.61803;
const WHITE = 0xffffff;

interface LayerView {
  data: ParallaxLayer;
  sprite: Phaser.GameObjects.TileSprite | null;
  /** Texture đã mờ có được dùng không (DOF giả, FR3). */
  blurred: boolean;
}

/** Phần hình ảnh của một phòng (F2a, F22): lớp nền parallax, khối chơi, đèn, bụi sáng, khí quyển. */
export class RoomVisuals {
  private readonly layers: LayerView[] = [];
  private readonly litObjects: (Phaser.GameObjects.TileSprite | Phaser.GameObjects.Image)[] = [];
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
    private readonly mood: RoomMood,
  ) {
    this.flags = { ...flags };
    this.buildLayers();
    this.buildSolids();
    this.buildLampPosts();
    this.buildGates();
    this.buildMistSea();
    this.water = mood.water ? scene.add.graphics().setDepth(DEPTH_FRONT) : null;
    this.atmosphere = new Atmosphere(scene, mood, this.ref.y);

    scene.lights.setAmbientColor(hexColor(mood.ambient));
    if (flags.lighting) scene.lights.enable();
    else scene.lights.disable();
    this.lanternLight = scene.lights.addLight(
      0,
      0,
      lightTuning.lanternRadiusPx,
      hexColor(lightTuning.lanternColor),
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
          hexColor(lightTuning.gasLampColor),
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
  private restCamY: number | null = null;
  private readonly atmosphere: Atmosphere;
  private readonly water: Phaser.GameObjects.Graphics | null;
  private readonly postGlows: Phaser.GameObjects.Image[] = [];
  private readonly gateGlows: Phaser.GameObjects.Image[] = [];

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
        .setDepth(data.depth * DEPTH_PER_LAYER)
        .setTint(this.layerTint(data.depth));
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

  /** Màu nhuộm theo độ xa: trời, dãy xa, hàng cây gần; tán lá tiền cảnh giữ màu gốc. */
  private layerTint(depth: number): number {
    const far = -3;
    const sky = -5;
    if (depth === sky) return hexColor(this.mood.skyTint);
    if (depth > 0) return WHITE;
    return hexColor(depth <= far ? this.mood.farTint : this.mood.nearTint);
  }

  private lit<T extends Phaser.GameObjects.TileSprite | Phaser.GameObjects.Image>(o: T): T {
    o.setLighting(this.flags.lighting);
    this.litObjects.push(o);
    return o;
  }

  /** Khối đặc (F22 FR5): mặt đất, đảo trôi, bệ, vách; trần bị tán lá che nên không vẽ. */
  private buildSolids(): void {
    for (const s of this.room.solids) {
      if (s.h > s.w) this.tile('forest_wall', s.x, s.y, s.w, s.h).setDepth(0);
      else if (s.y <= 0) continue;
      else if (s.h < FLOOR_MIN_HEIGHT_PX) this.buildPlatform(s);
      else this.buildFloor(s);
    }
  }

  private tile(
    key: string,
    x: number,
    y: number,
    w: number,
    h: number,
  ): Phaser.GameObjects.TileSprite {
    return this.lit(this.scene.add.tileSprite(x, y, w, h, key).setOrigin(0, 0));
  }

  private buildPlatform(s: Rect): void {
    const sizes = Object.values(PLATFORM_WIDTHS);
    const best = sizes.reduce((a, b) => (Math.abs(b - s.w) < Math.abs(a - s.w) ? b : a));
    this.spanImage(`forest_platform_${best}`, s);
  }

  /** Ảnh có lề hai bên và dải cỏ phía trên, kéo ngang cho vừa khối. */
  private spanImage(key: string, s: Rect): void {
    const img = this.scene.add.image(s.x - BLOCK.marginPx, s.y - BLOCK.turfPx, key).setOrigin(0, 0);
    img.setScale((s.w + BLOCK.marginPx * 2) / img.width, 1);
    this.lit(img);
  }

  private buildFloor(s: Rect): void {
    const below = this.room.heightPx - (s.y + s.h);
    if (below > 0 && s.w <= BLOCK.islandMaxPx) this.spanImage('forest_island', s);
    else {
      this.tile('forest_ground', s.x, s.y - BLOCK.turfPx, s.w, BLOCK.groundPx);
      if (below > 0) {
        const y = s.y - BLOCK.turfPx + BLOCK.groundPx;
        this.tile('forest_underside', s.x, y, s.w, BLOCK.undersidePx);
      } else {
        // Ngồi nghỉ thì máy lùi ra quá đáy phòng: nền đất phải còn ở đó.
        const y = s.y - BLOCK.turfPx + BLOCK.groundPx;
        const w = s.w + MARGIN_PX + MARGIN_PX;
        this.scene.add
          .rectangle(s.x - MARGIN_PX, y - 2, w, BLOCK.undersidePx, BLOCK.deepColor)
          .setOrigin(0, 0);
      }
    }
    // Cỏ sẫm trước chân nhân vật: tạo chiều sâu, không nhận đèn.
    const h = BLOCK.grassPx;
    this.scene.add
      .tileSprite(s.x, s.y + BLOCK.grassSinkPx, s.w, h * BLOCK.grassScale, 'fg_grass')
      .setOrigin(0, 1)
      .setTileScale(BLOCK.grassScale)
      .setTilePosition(this.mood.offsetPx, 0)
      .setDepth(DEPTH_FRONT);
  }

  /** Dưới mặt đất có khoảng trống thì chân rừng chìm vào biển sương, không cụt ngang. */
  private buildMistSea(): void {
    const open = this.room.solids.some(
      (s) => s.w > s.h && s.h >= FLOOR_MIN_HEIGHT_PX && s.y + s.h < this.room.heightPx,
    );
    if (!open) return;
    const c = hexColor(this.mood.fogColor);
    const g = this.scene.add.graphics().setDepth(MIST_SEA.depth);
    const x = -MARGIN_PX;
    const w = this.room.widthPx + MARGIN_PX + MARGIN_PX;
    g.fillGradientStyle(c, c, c, c, 0, 0, 1, 1).fillRect(
      x,
      this.ref.y - MIST_SEA.abovePx,
      w,
      MIST_SEA.abovePx,
    );
    g.fillGradientStyle(c, c, c, c, 1, 1, MIST_SEA.deepAlpha, MIST_SEA.deepAlpha).fillRect(
      x,
      this.ref.y,
      w,
      this.room.heightPx + MARGIN_PX - this.ref.y,
    );
  }

  private glow(x: number, y: number, w: number, h: number, tint: number): Phaser.GameObjects.Image {
    return this.scene.add
      .image(x, y, 'glow')
      .setDisplaySize(w, h)
      .setTint(tint)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH_GATE);
  }

  private buildLampPosts(): void {
    const floorY = this.ref.y;
    const tint = hexColor(this.lightTuning.gasLampColor);
    for (const l of this.room.lights) {
      this.lit(this.scene.add.image(l.x, floorY, 'crystal_post').setOrigin(0.5, 1));
      this.postGlows.push(this.glow(l.x, floorY - POST.glowY, POST.glowPx, POST.glowPx, tint));
    }
  }

  /** Cổng đá phát sáng ở mỗi lối sang phòng kề (F22 FR5). */
  private buildGates(): void {
    const tint = hexColor(this.mood.gateColor);
    for (const e of this.room.exits) {
      const x = e.rect.x + e.rect.w * 0.5;
      this.gateGlows.push(this.glow(x, this.ref.y - GATE.glowY, GATE.glowW, GATE.glowH, tint));
      this.lit(
        this.scene.add
          .image(x, this.ref.y + 2, 'forest_gate')
          .setOrigin(0.5, 1)
          .setDepth(DEPTH_GATE),
      );
    }
  }

  /** Áp tiến độ ngủ của khu lên đèn ga và mưa (F6a FR5). */
  setZoneBlend(blend: number, zone: ZoneData): void {
    this.zoneBlend = blend;
    this.zone = zone;
    const color = gasLampColor(blend, zone);
    for (const l of this.gasLights) l.light.setColor(color);
    for (const g of this.postGlows) g.setTint(color);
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
    this.atmosphere.render(view, this.timeS);
    this.renderGlows();
    if (this.water) this.drawWater(this.water, view);
    if (this.flags.lighting) this.renderLights(rig, lam);
    if (this.flags.rain) {
      this.drawRain(this.rainGfxFar, this.rainFar, this.rainTunings.far, rig, view);
      this.drawRain(this.rainGfxNear, this.rainNear, this.rainTunings.near, rig, view);
    }
  }

  private renderGlows(): void {
    const wave = (rate: number, i: number): number => Math.sin(this.timeS * rate + i * 2);
    this.postGlows.forEach((g, i) => g.setAlpha(POST.glowAlpha + POST.pulse * wave(POST.rate, i)));
    this.gateGlows.forEach((g, i) => g.setAlpha(GATE.alpha + GATE.pulse * wave(GATE.rate, i)));
  }

  /** Mặt suối nông: một dải trong và những vệt sáng trôi (F22 FR5). */
  private drawWater(g: Phaser.GameObjects.Graphics, view: Rect): void {
    const top = this.ref.y - WATER.topPx;
    g.clear();
    g.fillGradientStyle(
      WATER.shine,
      WATER.shine,
      WATER.color,
      WATER.color,
      WATER.alpha,
      WATER.alpha,
      WATER.alpha,
      WATER.alpha,
    );
    g.fillRect(view.x, top, view.w, WATER.depthPx);
    for (let i = 0; i < WATER.ripples; i++) {
      const u = ((i + 1) * RIPPLE_STEP) % 1;
      const speed = (i % 2 === 0 ? 1 : -1) * (1 + u);
      const span = view.w + WATER.varW * 2;
      const raw = i * (span / WATER.ripples) + this.timeS * speed * WATER.minW * 0.5 - view.x * u;
      const x = view.x - WATER.varW + (((raw % span) + span) % span);
      const y = top + u * WATER.depthPx;
      const a = WATER.alphaMax * (0.5 + 0.5 * Math.sin(this.timeS * (1 + u) + i));
      g.lineStyle(WATER.line, WATER.shine, a);
      g.lineBetween(x, y, x + WATER.minW + u * WATER.varW, y);
    }
  }

  private renderLayers(rig: CameraRig, view: Rect): void {
    // Mốc dọc là lúc máy quay đứng yên trên mặt đất: chân lớp nền luôn chạm đất, không lộ mép.
    this.restCamY ??= rig.y;
    const cam = { x: rig.x - this.ref.x, y: rig.y - this.restCamY };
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
        top = view.y + Math.min(0, off.y - cam.y);
      } else {
        top = this.ref.y - height - d.liftPx + off.y * LAYER_DRIFT_Y;
      }
      // Bớt hàng điểm ảnh ở mép trên và dưới: lấy mẫu vòng kéo mép kia sang thành vệt kẻ ngang.
      sprite.setPosition(left, top + scaleY);
      sprite.setSize(width, height - scaleY * TRIM_ROWS);
      sprite.setTileScale(scaleX, scaleY);
      const shift = this.mood.offsetPx * (d.anchor === 'view' ? SKY_OFFSET_FACTOR : 1);
      sprite.setTilePosition((left - off.x + shift) / scaleX, 1);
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
    g.lineStyle(MOTE_WIDTH_PX / z, MOTE_COLOR, tuning.alpha * f.alpha);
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

export function loadVisualAssets(scene: Phaser.Scene, manifest: SpriteManifest): void {
  for (const [id, s] of Object.entries(manifest.sprites)) {
    if (!scene.textures.exists(id))
      scene.load.image(id, s.normal !== undefined ? [s.albedo, s.normal] : s.albedo);
  }
}

/** LUT màu của hậu kỳ (F2b): nạp mọi phòng, kể cả `?room=plain` khi thử hậu kỳ. */
export function loadLutAssets(scene: Phaser.Scene, manifest: SpriteManifest): void {
  for (const [id, path] of Object.entries(manifest.luts)) scene.load.image(id, path);
}
