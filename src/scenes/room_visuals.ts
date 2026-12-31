import Phaser from 'phaser';
import type { CameraRig } from '../camera/camera_rig';
import type { LightTuning } from '../data_types/light_tuning';
import type { BlurLevel, ParallaxLayer, ParallaxTuning } from '../data_types/parallax_tuning';
import type { RainTuning } from '../data_types/rain_tuning';
import type { RoomData } from '../data_types/room';
import type { ZoneData } from '../data_types/zone_data';
import { gasLampColor, rainFactors } from '../zones/zone_visual';
import type { SpriteManifest } from '../data_types/sprite_manifest';
import type { Rect, Solid } from '../core/physics/solid_world';
import { nookOf, rootPanel } from '../visuals/nook';
import { exposedEdges, scatter, type Edge } from '../visuals/thicket';
import { groundAt, WALL_MAX_WIDTH_PX } from '../world/ground';
import { boxBlurRgba } from '../visuals/blur';
import { lanternState } from '../visuals/lantern';
import { selectLights, type LightCandidate } from '../visuals/light_budget';
import { parallaxOffset } from '../visuals/parallax';
import { RainField } from '../visuals/rain_field';
import { changedEffects, type EffectFlags } from '../visuals/effect_flags';
import type { RoomMood } from '../data_types/atmosphere_data';
import { hexColor } from '../visuals/color';
import { zoneSkin, type ZoneSkin } from '../visuals/zone_skin';
import { Atmosphere } from './atmosphere';
import { DappledLight } from './dappled_light';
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
  islandMaxPx: 1500,
  /** Phần đá của ảnh đảo; đảo mỏng thì ép dẹt để hình không thò quá xa khối va chạm. */
  islandRockPx: 270,
  islandExtraPx: 70,
  grassSinkPx: 16,
  grassScale: 0.72,
  grassPx: 90,
  deepColor: 0x0a161a,
};
/** Thân đất dưới thảm cỏ và mép vách (F23 FR8). */
const EARTH = {
  sideW: 96,
  sideAxisPx: 48,
  shadeColor: 0x071014,
  shadeFrom: 0.05,
  shadeTo: 0.88,
  shadePx: 620,
};
const PIT = { depth: -4, fromPx: -30, alpha: 1 };
/** Phòng cao hơn mức này thì lớp nền trôi dọc thật, để leo lên thấy rừng tụt xuống. */
const TALL_ROOM_PX = 2400;
const CROWN = { stepPx: 2, slow: 3, fast: 8, share: 0.42, sway: 0.09, solidStop: 0.3, root: 0.16 };
/** Cành lớn của tầng tán (F24): thân lặp ngang, hai đầu thuôn, vòm lá và thân cây phía sau. */
const BOUGH = {
  capPx: 140,
  leafEveryPx: 470,
  leafDepth: -1,
  leafDropPx: 50,
  leafScale: 1.15,
  leafVary: 0.3,
  trunkDepth: -2,
  trunkMinW: 560,
  trunkW: 230,
  trunkAt: 0.36,
  trunkTint: 0x9fb4b0,
};
/** Khối rừng rậm (F25): lòng tối lặp, viền là chùm lá rời để mép không thẳng, rễ rủ dưới trần. */
const THICKET = {
  bodyDepth: 0,
  leafDepth: 1,
  hangDepth: -1,
  leafEveryPx: 118,
  outPx: 8,
  /** Hàng lá phủ đỉnh khối: đặt thấp hơn mặt đi để chỉ nhú vài lá lên chân nhân vật. */
  topCoverPx: 74,
  jitterPx: 22,
  scale: 0.72,
  vary: 0.4,
  hangEveryPx: 210,
  hangLiftPx: 46,
  hangScale: 0.8,
  minHangPx: 120,
  topTint: 0xdff5e4,
  sideTint: 0xaecbc4,
  underTint: 0x7fa39f,
  maxTilt: 0.5,
  clumps: ['thicket_clump_a', 'thicket_clump_b', 'thicket_clump_c'],
};
/** Mảng rễ trên vách kín của hốc bùa (F37 FR2); hai đầu có chùm lá che chỗ nối. */
const ROOT_WALL = { depth: 2, capDepth: 3, capScale: 0.7, capTint: 0xbfd9cc, capOffPx: 58 };
/** Bụi thấp sau lưng nhân vật (F25 FR3). */
const UNDER = {
  everyPx: 250,
  jitterPx: 170,
  depth: -1,
  marginPx: 110,
  scale: 0.82,
  vary: 0.55,
  tint: 0xa9c4c0,
  keys: ['under_bush', 'under_fern'],
  minGroundPx: 420,
};
const MOON = { tint: 0xdfe8ff, grow: 1.5 };
const PLATFORM_WIDTHS = { small: 300, medium: 400, large: 500 };
const POST = { lampPx: 236, glowY: 200, glowPx: 340, glowAlpha: 0.3, pulse: 0.12, rate: 1.3 };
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
/** Chiều cao ảnh thân cành. */
const TILE_ROW = { bough: 210 };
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
  private readonly skin: ZoneSkin;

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
    this.skin = zoneSkin(room.zoneId);
    this.buildLayers();
    this.buildSolids();
    this.buildLampPosts();
    this.buildGates();
    this.buildMistSea();
    this.buildPitShade();
    this.water = mood.water ? scene.add.graphics().setDepth(DEPTH_FRONT) : null;
    this.atmosphere = new Atmosphere(scene, mood, this.ref.y);
    this.dapple = new DappledLight(scene, mood, room);
    this.dapple.setVisible(flags.lighting);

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
  private readonly dapple: DappledLight;
  private readonly water: Phaser.GameObjects.Graphics | null;
  private readonly postGlows: Phaser.GameObjects.Image[] = [];
  private readonly gateGlows: Phaser.GameObjects.Image[] = [];
  /** Cổng chỉ hiện khi khu ngủ (F24 FR6): rõ dần theo tiến độ ngủ. */
  private readonly moonGates: { gate: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image }[] =
    [];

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
      this.dapple.setVisible(next.lighting);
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
        this.crowned(
          view.data,
          useBlur ? this.bakeBlurred(view.data.texture, blur) : view.data.texture,
        ),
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
      const texture = this.crowned(
        data,
        useBlur ? this.bakeBlurred(data.texture, blur) : data.texture,
      );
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

  /**
   * Phòng leo cao nhìn được mép trên của lớp cây: cho ngọn tan dần vào sương theo đường lượn, không
   * cụt ngang. Phòng thường tán lá đã che nên giữ ảnh gốc.
   */
  private crowned(data: ParallaxLayer, key: string): string {
    if (this.room.heightPx <= TALL_ROOM_PX || data.anchor !== 'floor') return key;
    const name = `${key}__crown`;
    if (this.scene.textures.exists(name)) return name;
    const img = this.scene.textures.get(key).getSourceImage() as HTMLImageElement;
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    if (ctx === null) throw new Error('không tạo được canvas 2D');
    ctx.drawImage(img, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    const turn = (Math.PI * 2) / img.width;
    for (let x = 0; x < img.width; x += CROWN.stepPx) {
      const wave = Math.sin(x * turn * CROWN.slow) + Math.sin(x * turn * CROWN.fast + 1) * 0.5;
      const fade = img.height * (CROWN.share + CROWN.sway * wave);
      const g = ctx.createLinearGradient(0, 0, 0, fade);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(CROWN.solidStop, 'rgba(0,0,0,0.9)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, CROWN.stepPx, fade);
    }
    // Gốc cũng tan vào sương: leo lên cao thì chân các lớp lệch nhau và lộ ra.
    const root = ctx.createLinearGradient(0, img.height * (1 - CROWN.root), 0, img.height);
    root.addColorStop(0, 'rgba(0,0,0,0)');
    root.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = root;
    ctx.fillRect(0, img.height * (1 - CROWN.root), img.width, img.height * CROWN.root);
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
      if (s.w <= WALL_MAX_WIDTH_PX) this.tile('forest_wall', s.x, s.y, s.w, s.h).setDepth(0);
      else if (s.y <= 0) continue;
      else if (s.thicket) continue;
      else if (s.bough) this.buildBough(s);
      else if (s.h < FLOOR_MIN_HEIGHT_PX) this.buildPlatform(s);
      else this.buildFloor(s);
    }
    this.buildThickets();
    this.buildUndergrowth();
  }

  private buildThickets(): void {
    const blocks = this.room.solids.filter((s) => s.thicket === true);
    for (const s of blocks)
      this.tile('thicket_fill', s.x, s.y, s.w, s.h)
        .setTilePosition(s.x, s.y)
        .setDepth(THICKET.bodyDepth);
    for (const e of exposedEdges(blocks, this.room)) this.dressEdge(e);
    this.buildRootWalls();
  }

  private buildRootWalls(): void {
    for (const c of this.room.trail.charms) {
      const nook = nookOf(this.room.solids, c);
      const r = nook && rootPanel(nook);
      if (!r) continue;
      const mid = r.x + r.w / 2;
      const wall = this.scene.add.image(mid, r.y + r.h / 2, 'root_wall');
      this.lit(wall.setDisplaySize(r.w, r.h).setFlipX(nook.wallSide < 0));
      wall.setDepth(ROOT_WALL.depth);
      for (const y of [r.y, r.y + r.h])
        for (const side of [-1, 1]) {
          const key = THICKET.clumps[side > 0 ? 0 : 1]!;
          const cap = this.scene.add.image(mid + side * ROOT_WALL.capOffPx, y, key);
          this.lit(cap.setScale(ROOT_WALL.capScale).setTint(ROOT_WALL.capTint));
          cap.setDepth(ROOT_WALL.capDepth).setFlipX(side > 0);
        }
    }
  }

  /** Rải chùm lá dọc một mép hở của khối rậm; mép dưới còn rủ thêm rễ và dây leo. */
  private dressEdge(e: Edge): void {
    const count = Math.max(1, Math.round(e.length / THICKET.leafEveryPx));
    const tint =
      e.side === 'top'
        ? THICKET.topTint
        : e.side === 'bottom'
          ? THICKET.underTint
          : THICKET.sideTint;
    const upright = e.side === 'left' || e.side === 'right';
    for (let i = 0; i < count; i++) {
      const at = ((i + 0.5) * e.length) / count;
      const u = scatter(e.x + at, e.y);
      const v = scatter(e.y + at, e.x);
      const push = THICKET.outPx + (u - 0.5) * THICKET.jitterPx;
      const x = upright ? e.x + (e.side === 'left' ? -push : push) : e.x + at;
      const y = upright ? e.y + at : e.y + (e.side === 'top' ? push * 2 : push);
      const key = THICKET.clumps[Math.floor(v * THICKET.clumps.length)]!;
      const clump = this.scene.add.image(x, y, key).setFlipX(u > 0.5);
      clump
        .setScale(THICKET.scale * (1 + THICKET.vary * (v - 0.5)))
        .setRotation(upright ? (u - 0.5) * THICKET.maxTilt * 2 : (u - 0.5) * THICKET.maxTilt)
        .setTint(tint)
        .setDepth(e.side === 'top' ? THICKET.hangDepth : THICKET.leafDepth);
      this.lit(clump);
      if (e.side !== 'top') continue;
      const cover = this.scene.add.image(x, e.y + THICKET.topCoverPx, key).setFlipX(v > 0.5);
      cover.setScale(THICKET.scale * (1 + THICKET.vary * (u - 0.5))).setTint(tint);
      this.lit(cover.setDepth(THICKET.leafDepth));
    }
    if (e.side !== 'bottom' || e.length < THICKET.minHangPx) return;
    const roots = Math.max(1, Math.round(e.length / THICKET.hangEveryPx));
    for (let i = 0; i < roots; i++) {
      const u = scatter(e.x + i, e.y);
      const x = e.x + ((i + u) * e.length) / roots;
      const img = this.scene.add.image(x, e.y - THICKET.hangLiftPx, 'thicket_hang');
      img
        .setOrigin(0.5, 0)
        .setFlipX(u > 0.5)
        .setScale(THICKET.hangScale * (1 - 0.5 * u));
      this.lit(img.setDepth(THICKET.hangDepth));
    }
  }

  /** Bụi và dương xỉ dày dọc mặt đất, chừa mép hố để người chơi đọc được chỗ nhảy. */
  private buildUndergrowth(): void {
    const grounds = this.room.solids.filter(
      (s) => !s.oneWay && !s.thicket && s.y > 0 && s.w >= UNDER.minGroundPx,
    );
    for (const s of grounds) {
      const count = Math.round(s.w / UNDER.everyPx);
      for (let i = 0; i < count; i++) {
        const u = scatter(s.x + i * UNDER.everyPx, s.y);
        const v = scatter(s.y + i, s.x);
        const x = s.x + ((i + 0.5) * s.w) / count + (u - 0.5) * UNDER.jitterPx;
        const lo = s.x + UNDER.marginPx;
        const img = this.scene.add.image(
          Math.max(lo, Math.min(s.x + s.w - UNDER.marginPx, x)),
          s.y + 2,
          UNDER.keys[v > 0.5 ? 1 : 0]!,
        );
        img
          .setOrigin(0.5, 1)
          .setFlipX(u > 0.5)
          .setScale(UNDER.scale * (1 + UNDER.vary * (v - 0.5)))
          .setTint(UNDER.tint);
        this.lit(img.setDepth(UNDER.depth));
      }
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
    this.spanImage(`${this.skin.platform}_${best}`, s);
  }

  private buildBough(s: Solid): void {
    const y = s.y - BLOCK.turfPx;
    const mid = s.w - BOUGH.capPx * 2;
    if (mid > 0)
      this.tile(this.skin.boughMid, s.x + BOUGH.capPx, y, mid, TILE_ROW.bough).setTilePosition(
        s.x,
        0,
      );
    for (const side of [-1, 1]) {
      // Mép khối nằm ở `capPx` của ảnh; phần dư là chùm lá thò ra.
      const cap = this.scene.add.image(
        side < 0 ? s.x + BOUGH.capPx : s.x + s.w - BOUGH.capPx,
        y,
        this.skin.boughEnd,
      );
      this.lit(cap.setFlipX(side < 0).setOrigin(side < 0 ? 1 : 0, 0));
    }
    const count = Math.max(1, Math.round(s.w / BOUGH.leafEveryPx));
    for (let i = 0; i < count; i++) {
      const x = s.x + ((i + 0.5) * s.w) / count;
      const u = ((i + 1) * RIPPLE_STEP + s.x * RIPPLE_STEP) % 1;
      const leaves = this.scene.add.image(x, s.y + BOUGH.leafDropPx, this.skin.boughLeaves);
      leaves.setFlipX(i % 2 === 0).setScale(BOUGH.leafScale + BOUGH.leafVary * (u - 0.5));
      this.lit(leaves.setDepth(BOUGH.leafDepth));
    }
    if (s.w >= BOUGH.trunkMinW) this.buildTrunk(s);
  }

  /** Thân cây đỡ cành, cắm xuống mặt đất tầng dưới; bên dưới là hố thì không vẽ. */
  private buildTrunk(s: Solid): void {
    const x = s.x + s.w * BOUGH.trunkAt;
    const foot = this.earthAt(x);
    if (foot === null || x - BOUGH.trunkW < foot.x || x + BOUGH.trunkW > foot.x + foot.w) return;
    this.tile(this.skin.boughTrunk, x - BOUGH.trunkW * 0.5, s.y, BOUGH.trunkW, foot.y - s.y + 2)
      .setTint(BOUGH.trunkTint)
      .setDepth(BOUGH.trunkDepth);
  }

  /** Ảnh có lề hai bên và dải cỏ phía trên, kéo ngang cho vừa khối. */
  private spanImage(key: string, s: Rect, scaleY = 1): void {
    const img = this.scene.add.image(s.x - BLOCK.marginPx, s.y - BLOCK.turfPx, key).setOrigin(0, 0);
    img.setScale((s.w + BLOCK.marginPx * 2) / img.width, scaleY);
    this.lit(img);
  }

  private buildFloor(s: Rect): void {
    const below = this.room.heightPx - (s.y + s.h);
    if (below > 0 && s.w <= BLOCK.islandMaxPx) {
      const deep = Math.min(1, (s.h + BLOCK.islandExtraPx) / BLOCK.islandRockPx);
      this.spanImage('forest_island', s, deep);
    } else {
      if (below <= 0) this.buildEarth(s);
      this.tile('forest_ground', s.x, s.y - BLOCK.turfPx, s.w, BLOCK.groundPx);
      if (below > 0) {
        const y = s.y - BLOCK.turfPx + BLOCK.groundPx;
        this.tile('forest_underside', s.x, y, s.w, BLOCK.undersidePx);
      } else {
        // Ngồi nghỉ thì máy lùi ra quá đáy phòng: nền đất phải còn ở đó.
        const y = this.room.heightPx;
        const w = s.w;
        this.scene.add.rectangle(s.x, y - 2, w, BLOCK.undersidePx, BLOCK.deepColor).setOrigin(0, 0);
      }
    }
    // Cỏ sẫm trước chân nhân vật: tạo chiều sâu, không nhận đèn.
    const h = BLOCK.grassPx;
    this.scene.add
      .tileSprite(s.x, s.y + BLOCK.grassSinkPx, s.w, h * BLOCK.grassScale - 2, 'fg_grass')
      .setOrigin(0, 1)
      .setTileScale(BLOCK.grassScale)
      .setTilePosition(this.mood.offsetPx, 2)
      .setDepth(DEPTH_FRONT);
  }

  /** Thân đất của khối chạm đáy phòng: đá chìm, tối dần xuống, hai mép xù xì chỗ lộ ra. */
  private buildEarth(s: Solid): void {
    const top = s.y - BLOCK.turfPx + BLOCK.groundPx - 2;
    const h = this.room.heightPx - top;
    if (h <= 0) return;
    this.tile('earth_body', s.x, top, s.w, h).setTilePosition(s.x, top);
    const c = EARTH.shadeColor;
    const [from, to] = [EARTH.shadeFrom, EARTH.shadeTo];
    const shade = Math.min(h, EARTH.shadePx);
    const g = this.scene.add.graphics();
    g.fillGradientStyle(c, c, c, c, from, from, to, to).fillRect(s.x, top, s.w, shade);
    if (h > shade) g.fillStyle(c, to).fillRect(s.x, top + shade, s.w, h - shade);
    this.buildSide(s, -1);
    this.buildSide(s, 1);
  }

  private buildSide(s: Solid, side: 1 | -1): void {
    const edge = side < 0 ? s.x : s.x + s.w;
    if (edge <= BLOCK.marginPx || edge >= this.room.widthPx - BLOCK.marginPx) return;
    const next = this.earthAt(edge + side * BLOCK.marginPx);
    const bottom = next === null ? this.room.heightPx : next.y;
    const h = bottom - s.y;
    if (h <= BLOCK.turfPx) return;
    const strip = this.scene.add
      .tileSprite(edge, s.y - 2, EARTH.sideW, h, 'earth_side')
      .setOrigin(EARTH.sideAxisPx / EARTH.sideW, 0)
      .setFlipX(side > 0)
      .setTilePosition(0, s.x);
    this.lit(strip);
  }

  /** Dưới mặt đất có khoảng trống thì chân rừng chìm vào biển sương, không cụt ngang. */
  private buildMistSea(): void {
    const open = this.room.solids.some(
      (s) =>
        s.w > WALL_MAX_WIDTH_PX &&
        s.y > 0 &&
        s.h >= FLOOR_MIN_HEIGHT_PX &&
        (s.y + s.h < this.room.heightPx || this.hasPitBeside(s)),
    );
    if (!open || this.room.trail.waters.length > 0) return;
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

  /** Lòng hố tối dần xuống đáy để mắt đọc ngay là chỗ không được rơi vào (F23 FR4). */
  private buildPitShade(): void {
    const c = EARTH.shadeColor;
    const g = this.scene.add.graphics().setDepth(PIT.depth);
    for (const s of this.room.solids) {
      const reachesBottom = s.y > 0 && s.y + s.h >= this.room.heightPx;
      if (!reachesBottom || s.w <= WALL_MAX_WIDTH_PX || !this.hasPitBeside(s)) continue;
      const x = s.x + s.w;
      const next = this.room.solids
        .filter((o) => o.x >= x && o.y > 0 && o.y + o.h >= this.room.heightPx)
        .reduce((m, o) => Math.min(m, o.x), this.room.widthPx);
      if (this.room.trail.waters.some((o) => o.x < next && o.x + o.w > x)) continue;
      const y = Math.max(s.y, this.ref.y) + PIT.fromPx;
      const h = this.room.heightPx + BLOCK.undersidePx - y;
      g.fillGradientStyle(c, c, c, c, 0, 0, PIT.alpha, PIT.alpha).fillRect(x, y, next - x, h);
    }
  }

  private hasPitBeside(s: Solid): boolean {
    const x = s.x + s.w + BLOCK.marginPx;
    return x < this.room.widthPx - BLOCK.marginPx && !this.earthAt(x);
  }

  /** Khối đất chạm đáy phòng tại `x` (không tính đảo lơ lửng). */
  private earthAt(x: number): Solid | null {
    const bottom = this.room.heightPx;
    const earth = this.room.solids.filter((s) => s.y + s.h >= bottom);
    return groundAt(earth, x, bottom);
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
    const tint = hexColor(this.lightTuning.gasLampColor);
    for (const l of this.room.lights) {
      const floorY = l.y + POST.lampPx;
      this.lit(this.scene.add.image(l.x, floorY, 'crystal_post').setOrigin(0.5, 1));
      this.postGlows.push(this.glow(l.x, floorY - POST.glowY, POST.glowPx, POST.glowPx, tint));
    }
  }

  /** Cổng đá phát sáng ở mỗi lối sang phòng kề (F22 FR5). */
  private buildGates(): void {
    const tint = hexColor(this.mood.gateColor);
    for (const e of this.room.exits) {
      const x = e.rect.x + e.rect.w * 0.5;
      const floorY = groundAt(this.room.solids, x, e.rect.y + e.rect.h)?.y ?? this.ref.y;
      const gate = this.lit(
        this.scene.add
          .image(x, floorY + 2, 'forest_gate')
          .setOrigin(0.5, 1)
          .setDepth(DEPTH_GATE),
      );
      const glowY = floorY - GATE.glowY;
      if (e.whenAsleep) {
        const [w, h] = [GATE.glowW * MOON.grow, GATE.glowH * MOON.grow];
        this.moonGates.push({ gate, glow: this.glow(x, glowY, w, h, MOON.tint) });
      } else this.gateGlows.push(this.glow(x, glowY, GATE.glowW, GATE.glowH, tint));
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
    const lift = this.room.heightPx > TALL_ROOM_PX ? rig.y - (this.restCamY ?? rig.y) : 0;
    this.atmosphere.render(view, this.timeS, lift);
    this.renderGlows();
    if (this.water) {
      this.water.clear();
      for (const s of this.room.surfaces) this.drawWater(this.water, view, s.rect);
    }
    if (this.flags.lighting) {
      this.renderLights(rig, lam);
      this.dapple.render(view, this.timeS, lam);
    }
    if (this.flags.rain) {
      this.drawRain(this.rainGfxFar, this.rainFar, this.rainTunings.far, rig, view);
      this.drawRain(this.rainGfxNear, this.rainNear, this.rainTunings.near, rig, view);
    }
  }

  private renderGlows(): void {
    const wave = (rate: number, i: number): number => Math.sin(this.timeS * rate + i * 2);
    this.postGlows.forEach((g, i) => g.setAlpha(POST.glowAlpha + POST.pulse * wave(POST.rate, i)));
    this.gateGlows.forEach((g, i) => g.setAlpha(GATE.alpha + GATE.pulse * wave(GATE.rate, i)));
    for (const m of this.moonGates) {
      m.gate.setAlpha(this.zoneBlend);
      m.glow.setAlpha(this.zoneBlend * (GATE.alpha + GATE.pulse * wave(GATE.rate, 0)));
    }
  }

  /** Mặt suối nông: một dải trong và những vệt sáng trôi (F22 FR5). */
  private drawWater(g: Phaser.GameObjects.Graphics, view: Rect, pool: Rect): void {
    const left = Math.max(view.x, pool.x);
    const right = Math.min(view.x + view.w, pool.x + pool.w);
    if (right <= left) return;
    const top = pool.y - WATER.topPx;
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
    g.fillRect(left, top, right - left, WATER.depthPx);
    for (let i = 0; i < WATER.ripples; i++) {
      const u = ((i + 1) * RIPPLE_STEP) % 1;
      const speed = (i % 2 === 0 ? 1 : -1) * (1 + u);
      const span = view.w + WATER.varW * 2;
      const raw = i * (span / WATER.ripples) + this.timeS * speed * WATER.minW * 0.5 - view.x * u;
      const x = view.x - WATER.varW + (((raw % span) + span) % span);
      const y = top + u * WATER.depthPx;
      const a = WATER.alphaMax * (0.5 + 0.5 * Math.sin(this.timeS * (1 + u) + i));
      g.lineStyle(WATER.line, WATER.shine, a);
      const x1 = Math.min(right, x + WATER.minW + u * WATER.varW);
      const x0 = Math.max(left, x);
      if (x1 > x0) g.lineBetween(x0, y, x1, y);
    }
  }

  private renderLayers(rig: CameraRig, view: Rect): void {
    // Mốc dọc là lúc máy quay đứng yên trên mặt đất: chân lớp nền luôn chạm đất, không lộ mép.
    const tall = this.room.heightPx > TALL_ROOM_PX;
    this.restCamY ??= tall
      ? this.room.heightPx - (SCREEN_H * 0.5) / (this.room.cameraZones[0]?.zoom ?? rig.zoom)
      : rig.y;
    const drift = tall ? 1 : LAYER_DRIFT_Y;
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
        top = this.ref.y - height - d.liftPx + off.y * drift;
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
      dapple: this.dapple.debug(),
      rainVisible: this.rainGfxFar.visible && this.rainGfxNear.visible,
      rainDrops: this.flags.rain ? this.rainFar.drops().length + this.rainNear.drops().length : 0,
      visibleLights: this.flags.lighting ? this.visibleLights : 0,
    };
  }
}

export function loadVisualAssets(
  scene: Phaser.Scene,
  manifest: SpriteManifest,
  zoneId: string,
): void {
  for (const [id, s] of Object.entries(manifest.sprites)) {
    if (s.zone !== undefined && s.zone !== zoneId) continue;
    if (!scene.textures.exists(id))
      scene.load.image(id, s.normal !== undefined ? [s.albedo, s.normal] : s.albedo);
  }
}

/** LUT màu của hậu kỳ (F2b): nạp mọi phòng, kể cả `?room=plain` khi thử hậu kỳ. */
export function loadLutAssets(scene: Phaser.Scene, manifest: SpriteManifest): void {
  for (const [id, path] of Object.entries(manifest.luts)) scene.load.image(id, path);
}
