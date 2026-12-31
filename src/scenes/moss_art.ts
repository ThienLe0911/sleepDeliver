import Phaser from 'phaser';
import type { Solid } from '../core/physics/solid_world';
import type { HookData } from '../data_types/room_trail';
import type { Enemy } from '../enemies/enemy';
import type { Player } from '../player/player';
import { floorBelow } from '../world/ground';
import type { Lantern } from '../world/lantern';
import type { ZoneSkin } from '../visuals/zone_skin';
import type { Effects } from './effects';

/** Hình học ảnh, khớp `tools/make_moss_art.py`. */
const LAMP = {
  scale: 1.12,
  bodyBottom: 0.765,
  bodyMidPx: 62,
  cordPx: 146,
  crookH: 330,
  crookLiftPx: 304,
  crookFootX: 0.2,
  crookMouthPx: 76,
  crookMaxPx: 250,
  ropePx: 700,
  ropeColor: 0x1c3226,
  ropeW: 5,
  sway: 0.045,
  rate: 1.25,
  hitSway: 0.32,
  hitDecay: 3.2,
  hitRate: 13,
};
const GLOW = {
  tint: 0xffb55a,
  haloPx: 560,
  corePx: 210,
  halo: 0.42,
  core: 0.55,
  flicker: 0.07,
  rate: 7,
  poolW: 620,
  poolH: 90,
  pool: 0.3,
  riseS: 0.7,
};
const CALL = { tint: 0xffe08a, px: 260, alpha: 0.55, rate: 4.2, ringPx: 96, ringGrow: 46, line: 4 };
const KINDLE = { motes: 30, sparks: 14, ms: 620, from: 120, to: 980 };
const BUD = {
  originY: 0.5,
  vinePx: 520,
  vineTopPx: 34,
  vineColor: 0x2f6a38,
  vineW: 6,
  sway: 0.05,
  rate: 1.1,
  open: 1.2,
  glowPx: 300,
  glow: 0xffc9a0,
  lockedAlpha: 0.22,
  glowAlpha: 0.5,
  readyAlpha: 0.85,
  ringPx: 74,
  ringRate: 1.5,
  ringGrow: 40,
};
const ROPE = {
  hand: { ahead: 0.9, up: 0.9 },
  points: 14,
  wave: 16,
  waves: 2.4,
  w: 8,
  color: 0x7fd86a,
  core: 0xeaffb0,
  coreW: 3,
};
const SPORE = {
  puffs: 22,
  step: 2.39996,
  px: 190,
  spin: 0.16,
  alpha: 0.34,
  fadeS: 0.8,
  tints: { a: 0xb9a0ff, b: 0x9fe0b8 },
  motePx: 14,
  moteOut: 0.7,
  moteEveryS: 0.09,
};
const DEPTH = { crook: 2, rope: 2, lamp: 3, glow: 3, bud: 3, ring: 6, vine: 4, spore: 7 };
const TURN = Math.PI * 2;

type Img = Phaser.GameObjects.Image;

interface LampView {
  lamp: Lantern;
  image: Img;
  halo: Img;
  core: Img;
  pool: Img | null;
  topY: number;
  litAtS: number;
  lastHits: number;
  hitAtS: number;
  wasLit: boolean;
}

/** Đèn lồng, nụ dây leo, đám bào tử của Khu 2 (F30–F32). Chỉ đọc mô phỏng. */
export class MossArt {
  private readonly lamps: LampView[];
  private readonly buds: { data: HookData; image: Img; glow: Img; size: number }[];
  private readonly clouds: { enemy: Enemy; puffs: Img[]; alpha: number; r: number; at: Spot }[];
  private readonly lines: Phaser.GameObjects.Graphics;
  private readonly lit: { setLighting(on: boolean): unknown }[] = [];
  private lastTimeS = 0;
  private moteS = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    lanterns: readonly Lantern[],
    hooks: readonly HookData[],
    enemies: readonly Enemy[],
    private readonly solids: readonly Solid[],
    private readonly effects: Effects,
    private readonly skin: ZoneSkin,
  ) {
    this.lamps = lanterns.map((l) => this.buildLamp(l));
    this.buds = hooks.map((data) => {
      this.hang(data.x, data.y - BUD.vineTopPx, BUD.vinePx, BUD.vineColor, BUD.vineW);
      return {
        data,
        size: 1,
        glow: this.glow(BUD.glow, BUD.glowPx).setPosition(data.x, data.y),
        image: scene.add
          .image(data.x, data.y, 'vine_bud')
          .setOrigin(0.5, BUD.originY)
          .setDepth(DEPTH.bud),
      };
    });
    this.clouds = enemies
      .filter((e) => e.data.id === 'yawn_cap')
      .map((enemy) => ({
        enemy,
        alpha: 0,
        r: 0,
        at: { x: 0, y: 0 },
        puffs: Array.from({ length: SPORE.puffs }, (_, i) =>
          scene.add
            .image(0, 0, 'puff')
            .setDepth(DEPTH.spore)
            .setTint(i % 2 === 0 ? SPORE.tints.a : SPORE.tints.b)
            .setVisible(false),
        ),
      }));
    this.lines = scene.add.graphics().setDepth(DEPTH.ring).setBlendMode(Phaser.BlendModes.ADD);
  }

  private glow(tint: number, px: number): Img {
    return this.scene.add
      .image(0, 0, 'glow')
      .setDisplaySize(px, px)
      .setTint(tint)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.glow);
  }

  /** Sợi dây treo tan dần lên vòm lá. */
  private hang(x: number, y: number, len: number, color: number, w: number): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.rope);
    g.fillGradientStyle(color, color, color, color, 0, 0, 1, 1).fillRect(
      x - w * 0.5,
      y - len,
      w,
      len,
    );
  }

  private buildLamp(lamp: Lantern): LampView {
    const { x, y } = lamp.body;
    const topY = y - LAMP.cordPx;
    const floor = floorBelow(this.solids, x, y);
    // Đèn gần đất thì treo trên cành uốn cắm xuống; ở cao thì thả dây từ vòm lá.
    const near = floor !== null && floor - y < LAMP.crookMaxPx;
    if (near) {
      const k = (floor - topY) / LAMP.crookLiftPx;
      const reach = LAMP.crookMouthPx * k;
      const side = floorBelow(this.solids, x - reach, y) === floor ? 1 : -1;
      this.lit.push(
        this.scene.add
          .image(x - side * reach, floor, this.skin.crook)
          .setOrigin(side > 0 ? LAMP.crookFootX : 1 - LAMP.crookFootX, 1)
          .setFlipX(side < 0)
          .setScale(k)
          .setDepth(DEPTH.crook),
      );
    } else this.hang(x, topY + 2, LAMP.ropePx, LAMP.ropeColor, LAMP.ropeW);
    const pool =
      floor !== null && near
        ? this.glow(GLOW.tint, 1).setPosition(x, floor).setDisplaySize(GLOW.poolW, GLOW.poolH)
        : null;
    return {
      lamp,
      topY,
      pool,
      halo: this.glow(GLOW.tint, GLOW.haloPx),
      image: this.scene.add
        .image(x, topY, this.skin.lanternOff)
        .setOrigin(0.5, 0)
        .setScale(LAMP.scale)
        .setDepth(DEPTH.lamp),
      core: this.glow(GLOW.tint, GLOW.corePx),
      litAtS: Number.NEGATIVE_INFINITY,
      hitAtS: Number.NEGATIVE_INFINITY,
      lastHits: lamp.hits,
      wasLit: lamp.lit,
    };
  }

  setLighting(on: boolean): void {
    for (const o of this.lit) o.setLighting(on);
  }

  sync(timeS: number, player: Player, ready: { id: string } | null, owned: boolean): void {
    const dt = Math.max(0, timeS - this.lastTimeS);
    this.lastTimeS = timeS;
    this.lines.clear();
    this.lamps.forEach((v, i) => this.syncLamp(v, i, timeS));
    this.buds.forEach((b, i) => {
      const on = ready?.id === b.data.id;
      b.size += ((on ? BUD.open : 1) - b.size) * Math.min(1, dt * GLOW.rate * 2);
      b.image
        .setTexture(on ? 'vine_bud_open' : 'vine_bud')
        .setRotation(Math.sin(timeS * BUD.rate + i) * BUD.sway)
        .setScale(b.size);
      b.glow.setAlpha(on ? BUD.readyAlpha : owned ? BUD.glowAlpha : BUD.lockedAlpha);
      if (!on) return;
      const u = (timeS * BUD.ringRate) % 1;
      this.lines
        .lineStyle(CALL.line, BUD.glow, 1 - u)
        .strokeCircle(b.data.x, b.data.y, BUD.ringPx + u * BUD.ringGrow);
    });
    this.syncRope(timeS, player);
    this.moteS += dt;
    for (const c of this.clouds) this.syncCloud(c, timeS, dt);
  }

  private syncLamp(v: LampView, i: number, timeS: number): void {
    const l = v.lamp;
    if (l.hits > v.lastHits) v.hitAtS = timeS;
    v.lastHits = l.hits;
    if (l.lit && !v.wasLit) {
      v.litAtS = timeS;
      this.onKindled(l.body.x, l.body.y - LAMP.bodyMidPx);
    }
    v.wasLit = l.lit;
    const since = timeS - v.hitAtS;
    const swing =
      Math.sin(timeS * LAMP.rate + i * 2) * LAMP.sway +
      (since < LAMP.hitDecay
        ? LAMP.hitSway * Math.exp(-since * LAMP.hitDecay) * Math.sin(since * LAMP.hitRate)
        : 0);
    v.image.setTexture(l.lit ? this.skin.lanternOn : this.skin.lanternOff).setRotation(swing);
    const arm = LAMP.cordPx - LAMP.bodyMidPx;
    const x = l.body.x - Math.sin(swing) * arm;
    const y = v.topY + Math.cos(swing) * arm;
    const rise = l.lit ? Math.min(1, (timeS - v.litAtS) / GLOW.riseS) : l.warmth * 0.5;
    const flick = 1 + Math.sin(timeS * GLOW.rate + i) * GLOW.flicker;
    v.halo.setPosition(x, y).setAlpha(GLOW.halo * rise * flick);
    v.core.setPosition(x, y).setAlpha(GLOW.core * rise * flick);
    v.pool?.setAlpha(GLOW.pool * rise * flick);
    if (l.lit || l.data.phase === undefined || !l.awake) return;
    // Đèn của trận trùm đang thức: gọi người chơi lại gần.
    const beat = 0.5 + 0.5 * Math.sin(timeS * CALL.rate);
    v.halo.setAlpha(Math.max(v.halo.alpha, CALL.alpha * beat));
    const u = (timeS * 0.5 * BUD.ringRate) % 1;
    this.lines
      .lineStyle(CALL.line, CALL.tint, 1 - u)
      .strokeCircle(x, y, CALL.ringPx + u * CALL.ringGrow);
  }

  private onKindled(x: number, y: number): void {
    this.effects.burst('mote', x, y, KINDLE.motes, GLOW.tint);
    this.effects.burst('spark', x, y, KINDLE.sparks);
    const wave = this.glow(GLOW.tint, KINDLE.from).setPosition(x, y).setAlpha(GLOW.core);
    this.scene.tweens.add({
      targets: wave,
      displayWidth: KINDLE.to,
      displayHeight: KINDLE.to,
      alpha: 0,
      duration: KINDLE.ms,
      ease: 'Cubic.Out',
      onComplete: () => wave.destroy(),
    });
  }

  /** Dây đang kéo Lam: cong lượn rồi căng dần khi tới gần. */
  private syncRope(timeS: number, p: Player): void {
    if (p.stateName !== 'vine_pull') return;
    const hook = this.buds.find((b) => b.data.id === p.lastHookId)?.data;
    if (!hook) return;
    const from = {
      x: p.body.x + p.facing * p.body.w * ROPE.hand.ahead,
      y: p.body.y - p.body.h * ROPE.hand.up,
    };
    const dx = hook.x - from.x;
    const dy = hook.y - from.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const wave = Math.min(1, len / BUD.vinePx) * ROPE.wave;
    const pts = Array.from({ length: ROPE.points + 1 }, (_, i) => {
      const u = i / ROPE.points;
      const s = Math.sin(u * ROPE.waves * TURN + timeS * LAMP.hitRate * 2) * wave * (1 - u);
      return { x: from.x + dx * u - (dy / len) * s, y: from.y + dy * u + (dx / len) * s };
    });
    const draw = (w: number, color: number): void => {
      this.lines.lineStyle(w, color, 1).beginPath().moveTo(pts[0]!.x, pts[0]!.y);
      for (const q of pts.slice(1)) this.lines.lineTo(q.x, q.y);
      this.lines.strokePath();
    };
    draw(ROPE.w, ROPE.color);
    draw(ROPE.coreW, ROPE.core);
    this.effects.burst('trail', from.x, from.y, 1, ROPE.color);
  }

  private syncCloud(c: MossArt['clouds'][number], timeS: number, dt: number): void {
    const cloud = c.enemy.stateName === 'restless' ? c.enemy.behavior.influence?.cloud : undefined;
    if (cloud) {
      c.at = { x: cloud.x, y: cloud.y };
      c.r = cloud.radiusPx;
    }
    c.alpha = Math.min(1, Math.max(0, c.alpha + (dt / SPORE.fadeS) * (cloud ? 2 : -1)));
    const n = c.puffs.length;
    c.puffs.forEach((p, i) => {
      p.setVisible(c.alpha > 0);
      if (c.alpha === 0) return;
      const u = Math.sqrt((i + 0.5) / n);
      const a = i * SPORE.step + timeS * SPORE.spin * (i % 2 === 0 ? 1 : -1);
      const px = SPORE.px * (1 + (1 - u) * 0.5) * Math.min(1, 0.5 + c.r / BUD.vinePx);
      p.setPosition(c.at.x + Math.cos(a) * u * c.r, c.at.y + Math.sin(a) * u * c.r)
        .setDisplaySize(px, px)
        .setRotation(a)
        .setAlpha(SPORE.alpha * c.alpha * (1 - u * 0.5));
    });
    if (cloud && this.moteS >= SPORE.moteEveryS) {
      this.moteS = 0;
      const a = timeS * SPORE.step * SPORE.motePx;
      const x = c.at.x + Math.cos(a) * c.r * SPORE.moteOut;
      this.effects.burst('mote', x, c.at.y + Math.sin(a) * c.r * 0.5, 1, SPORE.tints.a);
    }
  }
}

interface Spot {
  x: number;
  y: number;
}
