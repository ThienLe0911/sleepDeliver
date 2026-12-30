import Phaser from 'phaser';
import type { CompanionBo } from '../companion/companion_bo';
import type { RoomMood } from '../data_types/atmosphere_data';
import type { SpriteActorSet } from '../data_types/sprite_actor_data';
import type { Enemy } from '../enemies/enemy';
import { SwarmBehavior, ticketOffsets } from '../enemies/behaviors/ticket_swarm';
import type { Player } from '../player/player';
import { dozingAlpha, ENEMY_ACTOR, enemyClip } from '../visuals/actor_clips';
import { critterPose } from '../visuals/critter';
import motionJson from '../../data/visuals/lam_motion.json';
import { loadLamMotion } from '../data_types/lam_motion_tuning';
import { LamMotion } from '../visuals/lam_motion';
import { Squash } from '../visuals/squash';
import { Effects, type PulseSpec } from './effects';
import { SpriteActorView } from './sprite_actor_view';

const WHITE = 0xffffff;
const DEPTH = { decor: 3, enemy: 4, lam: 5, light: 6, bo: 8 };
const LAM = {
  stiffness: 420,
  damping: 22,
  limit: 0.24,
  landVy: 5200,
  jumpKick: 0.15,
  hurtKick: -0.14,
  dustEveryS: 0.17,
  landDust: 9,
  jumpDust: 5,
  ghostEveryS: 0.035,
  ghostMs: 260,
  ghostAlpha: 0.55,
  ghostTint: 0x8fe6ff,
  hurtTint: 0xff9a8a,
  chestFactor: 0.55,
  sparks: 9,
  finisherHitPx: 320,
  beamHitPx: 150,
  /** Ngồi trại: vẽ lùi khỏi đống lửa để lửa không đè lên người. */
  sitAsidePx: 52,
  sitRate: 9,
};
/** Ba đòn, ba đường chém: bổ xuống, hất ngược lên, rồi vòng lớn kết đòn. */
const SLASHES: Record<string, PulseSpec & { ahead: number }> = {
  attack_1: {
    texture: 'slash_arc',
    ahead: 62,
    durS: 0.2,
    delayS: 0.05,
    sizePx: 300,
    grow: { from: 0.8, to: 1.08 },
    spin: { from: -1.1, to: 0.35 },
    squashY: 0.78,
  },
  attack_2: {
    texture: 'slash_arc',
    ahead: 66,
    durS: 0.2,
    delayS: 0.04,
    sizePx: 310,
    grow: { from: 0.82, to: 1.1 },
    spin: { from: -1, to: 0.45 },
    flipY: true,
    squashY: 0.7,
  },
  attack_3: {
    texture: 'slash_arc',
    ahead: 70,
    durS: 0.3,
    delayS: 0.07,
    sizePx: 400,
    grow: { from: 0.7, to: 1.15 },
    spin: { from: -1.7, to: 0.7 },
    tint: 0xffe2a8,
    squashY: 0.86,
  },
};
/** Màu vệt chém theo cấp kiếm (F26 FR6); cấp 0 giữ màu của từng đòn. */
const BLADE_TINTS: Record<number, number> = { 1: 0x9fe8ff, 2: 0xc3a8ff, 3: 0xffb3dc };
const HIT: PulseSpec = {
  texture: 'hit_burst',
  durS: 0.2,
  sizePx: 210,
  grow: { from: 0.45, to: 1.15 },
  spin: { from: 0, to: 0.5 },
};
const HURT: PulseSpec = { ...HIT, sizePx: 170, tint: 0xff9a8a };
const GUARD = {
  radius: 92,
  spread: 0.95,
  step: 9,
  arcs: 4,
  width: 7,
  color: 0x8fd8ff,
  parry: 0xffffff,
  alpha: 0.5,
  parryAlpha: 0.95,
  ahead: -18,
};
const BEAM = {
  fadeS: 0.32,
  wide: 1.45,
  tall: 1.5,
  core: 0.3,
  alpha: 0.6,
  tint: 0xffb24d,
  motes: 16,
};
const RING = { ms: 380, from: 60, to: 460, tint: 0xbdeeff, sparks: 18 };
/** Cánh Đom Đóm (F23 FR6): bốn phiến cánh sáng xòe sau lưng rồi tan. */
const WINGS = {
  blades: [
    { side: -1, tilt: -0.5, scale: 3.4 },
    { side: 1, tilt: -0.5, scale: 3.4 },
    { side: -1, tilt: 0.25, scale: 2.3 },
    { side: 1, tilt: 0.25, scale: 2.3 },
  ],
  tint: 0xffd98a,
  ms: 340,
  dropPx: 46,
  motes: 12,
  alpha: 0.9,
  flap: 0.55,
};
const ENEMY = {
  fadeFrom: 0.62,
  stoneTint: 0x8c9cab,
  warnTint: 0xffc9a8,
  asleepTint: 0xb8c8ff,
  sleepMotes: 16,
  sway: 0.09,
  swayRate: 2.1,
  staggerTint: 0xc9b0ff,
  shakePx: 3,
  shakeRate: 60,
  glintSparks: 5,
};
const WISP = {
  glowPx: 190,
  glowAlpha: 0.22,
  hotAlpha: 0.5,
  tint: 0x59e8ff,
  hotTint: 0xff8a3c,
  trailEveryS: 0.06,
  lean: 0.0008,
  leanMax: 0.35,
  diveTurnMax: 1.15,
  turnRate: 14,
  flicker: 0.05,
  flickerRate: 11,
};
const MOTH = { glowPx: 230, tint: 0xffc861, alpha: 0.34, cling: 0.62, spin: 9 };
const DROWSY = { tint: 0xb9a4ea, everyS: 0.16, motes: 0xc9b4ff };
const SPORE = {
  px: 34,
  tint: 0xb8ff9a,
  warnTint: 0xff9a5a,
  tight: 0.55,
  burstRate: 6,
  flat: 0.72,
};
const BO = {
  halo: 170,
  haloAlpha: 0.42,
  core: 26,
  boost: 0.7,
  tint: 0xffdc80,
  wing: 0.9,
  flapRate: 34,
  wingX: 13,
  wingY: -7,
  trailEveryS: 0.07,
};
const PAGE = { bobPx: 9, bobRate: 2.2, lift: 46, tilt: 0.12, glow: 170, scale: 1.05, motes: 22 };
const CAMP = {
  leftPx: 110,
  firePx: 55,
  fireY: 10,
  flameJitter: 0.09,
  flameRate: 13,
  glow: 620,
  glowY: 60,
  glowAlpha: 0.3,
  tint: 0xff9a45,
  emberEveryS: 0.11,
};
const CRITTER_SPEED = 62;
const MIST_MOTES = 2;

export interface ArtContext {
  player: Player;
  bo: CompanionBo;
  letters: readonly { x: number; y: number; collected: boolean }[];
  timeS: number;
  alpha: number;
  /** Đang ngấm bào tử buồn ngủ (F30 FR4). */
  drowsy?: boolean;
  /** Đứng trên mặt nước nhờ Ghe Giấy (F33). */
  surfing?: boolean;
  /** Trùm trong phòng sắp ra mặt (F36 FR4). */
  uneasy?: boolean;
}

interface EnemyArt {
  view: SpriteActorView;
  actor: string;
  glow: Phaser.GameObjects.Image | null;
  spores: Phaser.GameObjects.Image[];
  lastState: string;
  lastPhase: string;
  lastX: number;
  lastY: number;
  pulseS: number;
  trailS: number;
  turn: number;
}

interface PageArt {
  page: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
  collected: boolean;
}

interface CampArt {
  flame: SpriteActorView;
  glow: Phaser.GameObjects.Image;
  x: number;
  y: number;
}

/** Ma Trơi báo lao hoặc đang lao: cả ngọn lửa đổi cam để đọc được từ xa. */
const wispIsHot = (en: Enemy, phase: string): boolean =>
  en.stateName === 'restless' && (phase === 'telegraph' || phase === 'dive');

/**
 * Lớp nhân vật và hiệu ứng của Rừng Vĩnh Dạ (F22): đọc trạng thái mô phỏng mỗi khung rồi vẽ.
 * Không ghi ngược vào mô phỏng, nên tắt đi (`?plain=1`) thì game vẫn chạy y hệt.
 */
export class AdventureArt {
  private blade: { tint: number | undefined; reach: number } = { tint: undefined, reach: 1 };
  readonly lam: SpriteActorView;
  readonly enemies: EnemyArt[];
  readonly effects: Effects;
  /** Động tác nối và biểu cảm của Lam (F36). */
  readonly motion: LamMotion;
  private readonly squash = new Squash(LAM);
  private readonly guard: Phaser.GameObjects.Graphics;
  private readonly beam: Phaser.GameObjects.Image;
  private readonly beamCore: Phaser.GameObjects.Image;
  private readonly boHalo: Phaser.GameObjects.Image;
  private readonly boCore: Phaser.GameObjects.Image;
  private readonly boWings: Phaser.GameObjects.Image[];
  private readonly pages: PageArt[] = [];
  private readonly camps: CampArt[] = [];
  private readonly npcs: {
    view: SpriteActorView;
    clip: string;
    x: number;
    y: number;
    facing: 1 | -1;
  }[];
  private readonly critters: { view: SpriteActorView; x: number; y: number; rangePx: number }[];
  private lastTimeS = 0;
  private lastState = '';
  private wasOnFloor = true;
  private lastVy = 0;
  private dustS = 0;
  private asideX = 0;
  private ghostS = 0;
  private drowseS = 0;
  private boTrailS = 0;
  private emberS = 0;
  private beamStartS = Number.NEGATIVE_INFINITY;

  constructor(
    private readonly scene: Phaser.Scene,
    set: SpriteActorSet,
    private readonly mood: RoomMood,
    private readonly foes: Enemy[],
    benches: readonly { x: number; y: number }[],
    groundY: (x: number) => number,
  ) {
    const view = (id: string, depth: number): SpriteActorView =>
      new SpriteActorView(scene, set, id, depth);
    this.effects = new Effects(scene, set);
    this.npcs = mood.npcs.map((n) => ({
      view: view(n.actor, DEPTH.decor),
      clip: n.clip,
      x: n.x,
      y: groundY(n.x),
      facing: n.facing,
    }));
    this.critters = mood.critters.map((c) => ({
      view: view('slime', DEPTH.decor),
      y: groundY(c.x),
      ...c,
    }));
    for (const b of benches) this.camps.push(this.buildCamp(b, view));
    this.enemies = foes.map((en) => {
      const actor = ENEMY_ACTOR[en.data.id] ?? 'goblin';
      const count = en.behavior instanceof SwarmBehavior ? (en.data.params['ticketCount'] ?? 0) : 0;
      return {
        view: view(actor, DEPTH.enemy),
        actor,
        glow:
          actor === 'wisp'
            ? this.glow(DEPTH.decor, WISP.tint, WISP.glowPx)
            : actor === 'moth'
              ? this.glow(DEPTH.decor, MOTH.tint, MOTH.glowPx)
              : null,
        spores: Array.from({ length: count }, () => this.glow(DEPTH.light, SPORE.tint, SPORE.px)),
        lastState: '',
        lastPhase: '',
        lastX: en.body.x,
        lastY: en.body.y,
        pulseS: 0,
        trailS: 0,
        turn: 0,
      };
    });
    this.lam = view('lam', DEPTH.lam);
    this.motion = new LamMotion(loadLamMotion(motionJson), (clip) => this.lam.durationS(clip));
    this.guard = scene.add.graphics().setDepth(DEPTH.light).setBlendMode(Phaser.BlendModes.ADD);
    this.beam = this.glow(DEPTH.light, BEAM.tint, 1).setVisible(false);
    this.beamCore = this.glow(DEPTH.light, WHITE, 1).setVisible(false);
    this.boHalo = this.glow(DEPTH.bo, BO.tint, BO.halo);
    this.boWings = [-1, 1].map(() =>
      scene.add.image(0, 0, 'leaf').setDepth(DEPTH.bo).setOrigin(0, 0.5).setTint(WHITE),
    );
    this.boCore = this.glow(DEPTH.bo, WHITE, BO.core);
  }

  setLighting(on: boolean): void {
    for (const v of [
      this.lam,
      ...this.enemies.filter((e) => e.glow === null).map((e) => e.view),
      ...this.npcs.map((n) => n.view),
      ...this.critters.map((c) => c.view),
    ]) {
      v.sprite.setLighting(on);
    }
  }

  private glow(depth: number, tint: number, size: number): Phaser.GameObjects.Image {
    return this.scene.add
      .image(0, 0, 'glow')
      .setDepth(depth)
      .setTint(tint)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDisplaySize(size, size);
  }

  private buildCamp(
    b: { x: number; y: number },
    view: (id: string, depth: number) => SpriteActorView,
  ): CampArt {
    const x = b.x + CAMP.firePx;
    this.scene.add
      .image(b.x - CAMP.leftPx, b.y + 2, 'campfire')
      .setOrigin(0, 1)
      .setDepth(DEPTH.decor);
    const glow = this.glow(DEPTH.decor, CAMP.tint, CAMP.glow).setPosition(x, b.y - CAMP.glowY);
    return { flame: view('flame', DEPTH.enemy), glow, x, y: b.y - CAMP.fireY };
  }

  /** Lam đánh trúng một mục tiêu. */
  onHit(player: Player, timeS: number): void {
    const b = player.body;
    const s = SLASHES[player.stateName];
    const x = b.x + player.facing * (b.w * 0.5 + (s?.ahead ?? LAM.beamHitPx));
    const y = b.y - b.h * LAM.chestFactor;
    const finisher = player.stateName === 'attack_3';
    this.effects.pulse(finisher ? { ...HIT, sizePx: LAM.finisherHitPx } : HIT, x, y, timeS);
    this.effects.burst('spark', x, y, LAM.sparks);
  }

  /** Bơ nâng Lam lên thêm một nhịp. */
  onWings(player: Player): void {
    const b = player.body;
    const y = b.y - b.h * LAM.chestFactor;
    for (const w of WINGS.blades) {
      const base = w.side > 0 ? w.tilt : Math.PI - w.tilt;
      const blade = this.scene.add
        .image(b.x, y, 'leaf')
        .setOrigin(0, 0.5)
        .setDepth(DEPTH.enemy)
        .setTint(WINGS.tint)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(WINGS.alpha)
        .setScale(w.scale)
        .setRotation(base);
      this.scene.tweens.add({
        targets: blade,
        rotation: base + w.side * WINGS.flap,
        y: y + WINGS.dropPx,
        alpha: 0,
        duration: WINGS.ms,
        ease: 'Cubic.Out',
        onComplete: () => blade.destroy(),
      });
    }
    this.motion.spin();
    this.effects.burst('mote', b.x, b.y, WINGS.motes, WINGS.tint);
    this.squash.kick(LAM.jumpKick);
  }

  /** Đỡ đúng khoảnh khắc: vòng sáng nở ra. */
  onParry(player: Player): void {
    const b = player.body;
    const x = b.x + player.facing * GUARD.radius * 0.5;
    const y = b.y - b.h * LAM.chestFactor;
    const ring = this.glow(DEPTH.bo, RING.tint, RING.from).setPosition(x, y);
    this.scene.tweens.add({
      targets: ring,
      displayWidth: RING.to,
      displayHeight: RING.to,
      alpha: 0,
      duration: RING.ms,
      ease: 'Cubic.Out',
      onComplete: () => ring.destroy(),
    });
    this.effects.burst('spark', x, y, RING.sparks);
  }

  sync(c: ArtContext): void {
    const dt = Math.max(0, c.timeS - this.lastTimeS);
    this.lastTimeS = c.timeS;
    this.syncLam(c, dt);
    this.syncGuard(c.player);
    this.syncBeam(c.player, c.timeS);
    this.syncBo(c.bo, c.timeS, dt);
    this.foes.forEach((en, i) => this.syncEnemy(en, this.enemies[i]!, c.timeS, dt));
    this.syncPages(c);
    this.syncDecor(c.timeS, dt);
    this.effects.sync(c.timeS);
  }

  /** Cấp kiếm đổi màu, bùa tầm xa đổi cỡ vệt chém. */
  setBlade(level: number, reach: number): void {
    this.blade = { tint: BLADE_TINTS[level], reach };
  }

  private syncLam(c: ArtContext, dt: number): void {
    const p = c.player;
    const b = p.body;
    const st = p.stateName;
    const entered = st !== this.lastState;
    if (p.onFloor && !this.wasOnFloor && this.lastVy > 0) {
      this.squash.kick(-this.lastVy / LAM.landVy);
      this.effects.burst('dust', b.x, b.y, LAM.landDust);
    } else if (!p.onFloor && this.wasOnFloor && p.vy < 0) {
      this.squash.kick(LAM.jumpKick);
      this.effects.burst('dust', b.x, b.y, LAM.jumpDust);
    }
    this.wasOnFloor = p.onFloor;
    this.lastVy = p.vy;
    if (entered && st === 'hurt') {
      this.squash.kick(LAM.hurtKick);
      this.effects.pulse(HURT, b.x, b.y - b.h * 0.5, c.timeS);
    }
    const slash = SLASHES[st];
    if (entered && slash) {
      this.effects.pulse(
        {
          ...slash,
          flipX: p.facing < 0,
          sizePx: slash.sizePx * this.blade.reach,
          tint: this.blade.tint ?? slash.tint,
        },
        b.x + p.facing * slash.ahead * this.blade.reach,
        b.y - b.h * LAM.chestFactor,
        c.timeS,
      );
    }
    this.lastState = st;
    if (st === 'run' && p.onFloor) {
      this.dustS += dt;
      if (this.dustS >= LAM.dustEveryS) {
        this.dustS = 0;
        this.effects.burst('dust', b.x - p.facing * b.w * 0.5, b.y, 1);
      }
    }
    this.squash.step(dt);
    const act = this.motion.step(
      {
        state: st,
        vx: p.vx,
        vy: p.vy,
        facing: p.facing,
        onFloor: p.onFloor,
        surfing: c.surfing ?? false,
        uneasy: c.uneasy ?? false,
      },
      dt,
    );
    if (act.restart) this.lam.restart();
    this.asideX +=
      ((p.isSitting ? LAM.sitAsidePx : 0) - this.asideX) * Math.min(1, dt * LAM.sitRate);
    this.lam.draw({
      x: b.x - this.asideX,
      y: b.y,
      facing: p.facing,
      clip: act.clip,
      timeS: c.timeS,
      tint: st === 'hurt' ? LAM.hurtTint : c.drowsy ? DROWSY.tint : WHITE,
      alpha: c.alpha,
      scaleX: this.squash.scaleX,
      scaleY: this.squash.scaleY,
    });
    if (st === 'mist_step' || st === 'vine_pull') this.ghost(dt, b);
    this.drowseS += dt;
    if (c.drowsy && this.drowseS >= DROWSY.everyS) {
      this.drowseS = 0;
      this.effects.burst('mote', b.x, b.y - b.h, 1, DROWSY.motes);
    }
  }

  /** Bóng mờ của Bước Sương. */
  private ghost(dt: number, b: { x: number; y: number; h: number }): void {
    this.ghostS += dt;
    if (this.ghostS < LAM.ghostEveryS) return;
    this.ghostS = 0;
    const s = this.lam.sprite;
    const g = this.scene.add
      .image(s.x, s.y, s.texture.key, s.frame.name)
      .setOrigin(s.originX, s.originY)
      .setFlipX(s.flipX)
      .setScale(s.scaleX, s.scaleY)
      .setTint(LAM.ghostTint)
      .setTintMode(Phaser.TintModes.FILL)
      .setAlpha(LAM.ghostAlpha)
      .setDepth(DEPTH.enemy);
    this.scene.tweens.add({
      targets: g,
      alpha: 0,
      duration: LAM.ghostMs,
      onComplete: () => g.destroy(),
    });
    this.effects.burst('mist', b.x, b.y - b.h * 0.5, MIST_MOTES);
  }

  private syncGuard(p: Player): void {
    const st = p.stateName;
    const on = st === 'guard' || st === 'parry_success';
    this.guard.clear();
    if (!on) return;
    const open = p.parryWindowOpen || st === 'parry_success';
    const x = p.body.x + p.facing * GUARD.ahead;
    const y = p.body.y - p.body.h * LAM.chestFactor;
    const mid = p.facing > 0 ? 0 : Math.PI;
    for (let i = 0; i < GUARD.arcs; i++) {
      const fade = 1 - i / GUARD.arcs;
      const spread = GUARD.spread * (0.5 + fade * 0.5);
      this.guard
        .lineStyle(
          GUARD.width * fade,
          open ? GUARD.parry : GUARD.color,
          (open ? GUARD.parryAlpha : GUARD.alpha) * fade,
        )
        .beginPath()
        .arc(x, y, GUARD.radius - i * GUARD.step, mid - spread, mid + spread)
        .strokePath();
    }
  }

  /** Chiêu đèn: luồng sáng phủ đúng vùng đánh rồi tắt dần. */
  private syncBeam(p: Player, timeS: number): void {
    const hb = p.stateName === 'lantern_cast' ? p.activeHitbox : null;
    if (hb) {
      if (timeS - this.beamStartS > BEAM.fadeS) {
        for (let i = 0; i < BEAM.motes; i++) {
          const x = hb.rect.x + (i / BEAM.motes) * hb.rect.w;
          this.effects.burst('ember', x, hb.rect.y + hb.rect.h * 0.5, 1);
        }
      }
      this.beamStartS = timeS;
      const cx = hb.rect.x + hb.rect.w * 0.5;
      const cy = hb.rect.y + hb.rect.h * 0.5;
      const [w, h] = [hb.rect.w * BEAM.wide, hb.rect.h * BEAM.tall];
      this.beam.setPosition(cx, cy).setDisplaySize(w, h);
      this.beamCore.setPosition(cx, cy).setDisplaySize(w, h * BEAM.core);
    }
    const left = 1 - (timeS - this.beamStartS) / BEAM.fadeS;
    this.beam.setVisible(left > 0).setAlpha(Math.max(0, left) * BEAM.alpha);
    this.beamCore.setVisible(left > 0).setAlpha(Math.max(0, left) * left * BEAM.alpha);
  }

  /** Bơ: đom đóm có cánh, sáng rực khi gần trang nhật ký. */
  private syncBo(bo: CompanionBo, timeS: number, dt: number): void {
    const k = 1 + bo.glow * BO.boost;
    const breathe = 1 + Math.sin(timeS * PAGE.bobRate) * LAM.limit * 0.5;
    this.boHalo
      .setAlpha(BO.haloAlpha + bo.glow * BO.haloAlpha)
      .setPosition(bo.x, bo.y)
      .setDisplaySize(BO.halo * k * breathe, BO.halo * k * breathe);
    this.boCore.setPosition(bo.x, bo.y).setDisplaySize(BO.core * k, BO.core * k);
    const flap = Math.sin(timeS * BO.flapRate);
    this.boWings.forEach((w, i) => {
      const side = i === 0 ? -1 : 1;
      w.setPosition(bo.x + side * 2, bo.y + BO.wingY)
        .setScale(side * BO.wing * k, BO.wing)
        .setRotation(side * (flap - 1) * 0.5);
    });
    this.boTrailS += dt;
    if (this.boTrailS >= BO.trailEveryS) {
      this.boTrailS = 0;
      this.effects.burst('trail', bo.x, bo.y, 1, BO.tint);
    }
  }

  private syncEnemy(en: Enemy, a: EnemyArt, timeS: number, dt: number): void {
    const state = en.stateName;
    const phase = (en.behavior as { phaseName?: string }).phaseName ?? '';
    const visible = state !== 'gone';
    const b = en.body;
    const wisp = a.actor === 'wisp';
    const cy = b.y - b.h * 0.5;
    const flash = en.flashLeftS > 0;
    const hidden = state === 'restless' && en.behavior.hidden === true;
    const alpha = hidden
      ? 0
      : state === 'dozing'
        ? dozingAlpha(en.dozingProgress, ENEMY.fadeFrom)
        : 1;
    if (state === 'dozing' && a.lastState === 'restless')
      this.effects.burst('mote', b.x, cy, ENEMY.sleepMotes);
    if (phase === 'warn' && a.lastPhase !== 'warn' && state === 'restless')
      this.effects.burst('spark', b.x + en.facing * b.w * 0.5, b.y - b.h, ENEMY.glintSparks);
    const pick = enemyClip(a.actor, {
      state,
      phase,
      flashing: flash,
      dozingProgress: en.dozingProgress,
    });
    let tint = WHITE;
    if (state === 'asleep') tint = ENEMY.asleepTint;
    else if (en.staggerLeftS > 0) tint = ENEMY.staggerTint;
    else if (pick.clip === 'stone') tint = ENEMY.stoneTint;
    else if (pick.clip === 'warn') tint = ENEMY.warnTint;
    const shake =
      en.staggerLeftS > 0 || flash ? Math.sin(timeS * ENEMY.shakeRate) * ENEMY.shakePx : 0;
    const vx = dt > 0 ? (b.x - a.lastX) / dt : 0;
    const sway = Math.sin(timeS * ENEMY.swayRate) * ENEMY.sway;
    const lean = Math.max(-WISP.leanMax, Math.min(WISP.leanMax, -vx * WISP.lean));
    if (wisp) {
      // Lúc lao, ngọn lửa kéo đuôi ngược hướng bay; còn lại chỉ nghiêng nhẹ theo đà.
      const vy = dt > 0 ? (b.y - a.lastY) / dt : 0;
      const dive = pick.clip === 'dive' && Math.hypot(vx, vy) > 1;
      const to = dive
        ? Math.max(-WISP.diveTurnMax, Math.min(WISP.diveTurnMax, Math.atan2(-vx, Math.abs(vy))))
        : lean;
      a.turn += (to - a.turn) * Math.min(1, dt * WISP.turnRate);
    }
    const flicker = 1 + Math.sin(timeS * WISP.flickerRate + en.home.x) * WISP.flicker;
    a.view.draw({
      x: b.x + shake,
      y: wisp ? cy : b.y,
      facing: en.facing,
      clip: pick.clip,
      phase: pick.phase,
      timeS,
      tint,
      flash,
      alpha,
      visible,
      rotation: wisp
        ? a.turn
        : phase === 'flung' && state === 'restless'
          ? timeS * MOTH.spin
          : a.actor === 'mushroom' && state !== 'dozing'
            ? sway
            : 0,
      scaleY: wisp ? flicker : 1,
      scaleX: wisp ? 2 - flicker : 1,
    });
    if (a.actor === 'moth')
      a.glow!.setPosition(b.x, cy)
        .setVisible(visible)
        .setAlpha(alpha * (phase === 'cling' && state === 'restless' ? MOTH.cling : MOTH.alpha));
    else if (a.glow) this.syncWispGlow(a, en, phase, visible, alpha, dt);
    if (a.spores.length > 0) this.syncSpores(a, en, phase, visible, alpha, dt);
    a.lastState = state;
    a.lastPhase = phase;
    a.lastX = b.x;
    a.lastY = b.y;
  }

  private syncWispGlow(
    a: EnemyArt,
    en: Enemy,
    phase: string,
    visible: boolean,
    alpha: number,
    dt: number,
  ): void {
    const hot = wispIsHot(en, phase);
    const cy = en.body.y - en.body.h * 0.5;
    const tint = hot ? WISP.hotTint : WISP.tint;
    a.glow!.setPosition(en.body.x, cy)
      .setTint(tint)
      .setVisible(visible)
      .setAlpha(alpha * (hot ? WISP.hotAlpha : WISP.glowAlpha));
    a.trailS += dt;
    if (visible && en.stateName !== 'dozing' && a.trailS >= WISP.trailEveryS) {
      a.trailS = 0;
      this.effects.burst('trail', en.body.x, cy, 1, tint);
    }
  }

  /** Bào tử quay quanh Nấm Dù: siết vào khi báo đòn, bung ra khi đánh (F22 FR2). */
  private syncSpores(
    a: EnemyArt,
    en: Enemy,
    phase: string,
    visible: boolean,
    alpha: number,
    dt: number,
  ): void {
    const swarm = en.behavior as SwarmBehavior;
    const base = en.data.params['ticketRadiusPx'] ?? 0;
    const reach = en.body.w * 0.5 + (en.data.params['pulseReachPx'] ?? 0);
    const goal = phase === 'warn' ? base * SPORE.tight : phase === 'pulse' ? reach : base;
    a.pulseS = a.pulseS === 0 ? base : a.pulseS;
    a.pulseS += (goal - a.pulseS) * Math.min(1, dt * SPORE.burstRate * (phase === 'pulse' ? 2 : 1));
    const offs = ticketOffsets(a.spores.length, a.pulseS, swarm.swirlAngle);
    const hot = phase === 'warn' || phase === 'pulse';
    a.spores.forEach((s, k) => {
      const o = offs[k]!;
      s.setPosition(en.body.x + o.x, en.body.y - en.body.h * 0.5 + o.y * SPORE.flat)
        .setTint(hot && en.stateName === 'restless' ? SPORE.warnTint : SPORE.tint)
        .setDepth(o.y > 0 ? DEPTH.light : DEPTH.decor)
        .setAlpha(alpha)
        .setVisible(visible);
    });
  }

  private syncPages(c: ArtContext): void {
    while (this.pages.length < c.letters.length) {
      this.pages.push({
        glow: this.glow(DEPTH.decor, BO.tint, PAGE.glow),
        page: this.scene.add.image(0, 0, 'journal_page').setDepth(DEPTH.enemy).setScale(PAGE.scale),
        collected: c.letters[this.pages.length]!.collected,
      });
    }
    c.letters.forEach((l, i) => {
      const p = this.pages[i]!;
      const y = l.y - PAGE.lift + Math.sin(c.timeS * PAGE.bobRate + i) * PAGE.bobPx;
      if (l.collected && !p.collected) this.effects.burst('mote', l.x, y, PAGE.motes);
      p.collected = l.collected;
      p.page
        .setVisible(!l.collected)
        .setPosition(l.x, y)
        .setRotation(Math.sin(c.timeS + i) * PAGE.tilt);
      p.glow.setVisible(!l.collected).setPosition(l.x, y);
    });
  }

  private syncDecor(timeS: number, dt: number): void {
    for (const n of this.npcs)
      n.view.draw({ x: n.x, y: n.y, facing: n.facing, clip: n.clip, timeS });
    for (const k of this.critters) {
      const pose = critterPose(k.x, k.rangePx, CRITTER_SPEED, timeS);
      k.view.draw({
        x: pose.x,
        y: k.y,
        facing: pose.facing,
        clip: pose.moving ? 'hop' : 'idle',
        timeS,
      });
    }
    this.emberS += dt;
    const ember = this.emberS >= CAMP.emberEveryS;
    if (ember) this.emberS = 0;
    for (const f of this.camps) {
      const j = Math.sin(timeS * CAMP.flameRate) * CAMP.flameJitter;
      const k = Math.sin(timeS * CAMP.flameRate * LAM.chestFactor + 1) * CAMP.flameJitter;
      f.flame.draw({
        x: f.x,
        y: f.y - CAMP.glowY * 0.5,
        facing: 1,
        clip: 'burn',
        timeS,
        scaleX: 1 + j,
        scaleY: 1 - j + k,
      });
      f.glow.setAlpha(CAMP.glowAlpha + j);
      if (ember) this.effects.burst('ember', f.x, f.y - CAMP.fireY, 1);
    }
  }
}
