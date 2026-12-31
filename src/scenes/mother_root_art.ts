import Phaser from 'phaser';
import type { Boss } from '../bosses/boss';
import type { BossFight } from '../bosses/boss_fight';
import type { BossHazard } from '../bosses/boss_hazard';
import { BendMesh } from './bend_mesh';
import { Effects } from './effects';
import { spriteActors } from './sprite_actor_view';

/** Hình cây liền khối của `tools/make_user_bosses.py`; điểm ảnh, gốc ở chân. */
const TREE = {
  size: { w: 960, h: 1060, cols: 12, rows: 18 },
  foot: { x: 465, y: 1016 },
  scale: 0.94,
  eyes: { x: 32, y: -512 },
  box: { x: 60, y: -290 },
  /** Thân phồng khi thở: tâm và bề dày vùng ngực. */
  chestY: -358,
  chestPx: 170,
  /** Tán bắt đầu rung từ độ cao này. */
  crownY: -588,
  crownPx: 420,
  /** Nửa phải của tay quay hộp nhạc. */
  hand: { x: 175, y: -313, px: 95 },
};
const LAMPS = [
  { x: -262, y: -600, len: 128, k: 0.95 },
  { x: -176, y: -622, len: 74, k: 0.7 },
  { x: 214, y: -600, len: 96, k: 0.8 },
  { x: 282, y: -606, len: 142, k: 0.95 },
];
const LAMP = {
  tint: 0xffc470,
  glow: 210,
  alpha: 0.42,
  line: 0x2c2a1c,
  thick: 3,
  sway: 0.09,
  rate: 1.1,
  gap: 1.7,
};
const DEPTH = { lamp: 1, tree: 2, eyes: 3, glow: 4, crack: 5, root: 6 };
const MOVE = {
  breathe: 1.15,
  breath: 0.022,
  lean: 26,
  leanRate: 0.55,
  rustle: 7,
  rustleRate: 1.7,
  rustleWave: 0.011,
  crank: 9,
  ease: 5,
  flinchLean: 60,
  flinchDrop: 0.035,
  sleepLean: 34,
  sleepDrop: 0.045,
  callLean: -30,
  tall: 900,
};
const BOX = {
  tint: 0xffc470,
  px: 380,
  alpha: 0.25,
  beat: 0.35,
  motes: 2,
  noteEveryS: 0.45,
  swell: 0.2,
};
const EYES = { ease: 6 };
const ROOT = {
  w: 0.78,
  riseS: 0.1,
  fallMs: 260,
  overshoot: 0.14,
  tall: 1.1,
  sinkPx: 8,
  imageW: 240,
  imageH: 330,
  dust: 7,
  shakeMs: 130,
  shakeAmp: 0.0032,
};
const CRACK = {
  warn: 0xffc25a,
  core: 0xffffff,
  steps: 9,
  jag: 13,
  line: 5,
  thin: 2,
  flat: 0.16,
  fill: 0.24,
  reach: 0.6,
};
const BLOOM = { ms: 1500, alpha: 0.5, from: 300, to: 3200 };
const SLEEP = { s: 5, everyS: 0.05, spreadPx: 520, risePx: 560 };

type Img = Phaser.GameObjects.Image;

/** Mẹ Rễ, rễ trồi và vết nứt báo trước (F31 FR1, FR4). Chỉ đọc mô phỏng. */
export class MotherRootArt {
  private readonly effects: Effects;
  private readonly tree: BendMesh;
  private readonly eyes: Img;
  private readonly boxGlow: Img;
  private readonly lamps: { image: Img; glow: Img }[];
  private readonly cords: Phaser.GameObjects.Graphics;
  private readonly cracks: Phaser.GameObjects.Graphics;
  private readonly roots = new Map<string, { image: Img; sinceS: number }>();
  private lastTimeS = 0;
  private lean = 0;
  private drop = 0;
  private open = 0;
  private lastPhase = 0;
  private noteS = 0;
  private sleptS = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly boss: Boss,
    private readonly fight: BossFight,
    private readonly secondS: number,
    private readonly lit: boolean,
  ) {
    this.effects = new Effects(scene, spriteActors());
    const { x, y } = boss.home;
    this.tree = new BendMesh(scene, 'mr_tree', TREE.size, TREE.foot);
    this.tree.mesh.setPosition(x, y).setScale(TREE.scale).setDepth(DEPTH.tree).setLighting(lit);
    this.eyes = scene.add.image(x, y, 'mr_eyes').setScale(TREE.scale).setDepth(DEPTH.eyes);
    this.boxGlow = this.glow(BOX.tint, DEPTH.glow);
    this.cords = scene.add.graphics().setDepth(DEPTH.lamp);
    this.lamps = LAMPS.map((l) => ({
      glow: this.glow(LAMP.tint, DEPTH.lamp).setDisplaySize(LAMP.glow * l.k, LAMP.glow * l.k),
      image: scene.add.image(x, y, 'mr_lamp').setOrigin(0.5, 0).setScale(l.k).setDepth(DEPTH.lamp),
    }));
    this.cracks = scene.add.graphics().setDepth(DEPTH.crack).setBlendMode(Phaser.BlendModes.ADD);
  }

  private glow(tint: number, depth: number): Img {
    return this.scene.add
      .image(0, 0, 'glow')
      .setTint(tint)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(depth);
  }

  update(timeS: number): void {
    const dt = Math.max(0, timeS - this.lastTimeS);
    this.lastTimeS = timeS;
    const asleep = this.boss.defeated;
    const flinch = this.boss.flashLeftS > 0;
    const calling = this.fight.hazards.length > 0;
    const k = Math.min(1, dt * MOVE.ease);
    const lean = asleep ? MOVE.sleepLean : flinch ? MOVE.flinchLean : calling ? MOVE.callLean : 0;
    this.lean += (lean - this.lean) * k;
    this.drop += ((asleep ? MOVE.sleepDrop : flinch ? MOVE.flinchDrop : 0) - this.drop) * k;
    const awake = !asleep && this.fight.state === 'fighting' && !flinch;
    this.open += ((awake ? 1 : 0) - this.open) * Math.min(1, dt * EYES.ease);
    this.pose(timeS, asleep);
    this.glowBox(timeS, dt, asleep);
    const phase = this.fight.runner.phaseIndex;
    if (phase > this.lastPhase) this.bloom();
    this.lastPhase = phase;
    if (asleep) this.dream(dt);
    this.syncRoots(timeS);
    this.effects.sync(timeS);
  }

  /** Rễ bám đất, càng lên cao càng đung đưa; ngực phồng theo hơi thở, lá rung, tay quay hộp nhạc. */
  private bendAt(x: number, y: number, timeS: number, asleep: boolean): { x: number; y: number } {
    const up = Math.max(0, -y / MOVE.tall);
    const sway = (Math.sin(timeS * MOVE.leanRate) * MOVE.lean + this.lean) * up * up;
    const chest = Math.exp(-(((y - TREE.chestY) / TREE.chestPx) ** 2));
    const breath = Math.sin(timeS * MOVE.breathe) * MOVE.breath * (asleep ? 2 : 1);
    const crown = Math.max(0, Math.min(1, (TREE.crownY - y) / TREE.crownPx + 0.5));
    const wind = timeS * MOVE.rustleRate + (x + y * 0.5) * MOVE.rustleWave;
    const hand = Math.exp(
      -(((x - TREE.hand.x) / TREE.hand.px) ** 2) - ((y - TREE.hand.y) / TREE.hand.px) ** 2,
    );
    const crank = asleep ? 0 : hand * MOVE.crank;
    const turn = timeS * 2;
    return {
      x:
        x * (1 + breath * chest) +
        sway +
        crown * MOVE.rustle * Math.sin(wind) +
        crank * Math.cos(turn),
      y:
        y * (1 - this.drop * up) -
        breath * up * TREE.chestPx * 0.5 +
        crown * MOVE.rustle * 0.5 * Math.cos(wind * 2) +
        crank * Math.sin(turn),
    };
  }

  private worldAt(p: { x: number; y: number }, timeS: number): { x: number; y: number } {
    const at = this.bendAt(p.x, p.y, timeS, this.boss.defeated);
    return {
      x: this.boss.home.x + at.x * TREE.scale,
      y: this.boss.home.y + at.y * TREE.scale,
    };
  }

  private pose(timeS: number, asleep: boolean): void {
    this.tree.bend((x, y) => this.bendAt(x, y, timeS, asleep));
    const eyes = this.worldAt(TREE.eyes, timeS);
    this.eyes.setPosition(eyes.x, eyes.y).setAlpha(this.open);
    this.cords.clear().lineStyle(LAMP.thick, LAMP.line, 1);
    this.lamps.forEach((lamp, i) => {
      const d = LAMPS[i]!;
      const hook = this.worldAt(d, timeS);
      const a = Math.sin(timeS * LAMP.rate + i * LAMP.gap) * LAMP.sway;
      const x = hook.x - Math.sin(a) * d.len;
      const y = hook.y + Math.cos(a) * d.len;
      this.cords.lineBetween(hook.x, hook.y, x, y);
      lamp.image.setPosition(x, y).setRotation(a);
      lamp.glow
        .setPosition(x, y + lamp.image.displayHeight * 0.5)
        .setAlpha(LAMP.alpha * (1 + Math.sin(timeS * LAMP.gap * 2 + i) * LAMP.sway * 2));
    });
  }

  private glowBox(timeS: number, dt: number, asleep: boolean): void {
    const beat = (this.fight.clock.elapsedS / this.secondS) % 1;
    const hot = this.fight.state === 'fighting' ? 1 - beat : 0.5 + 0.5 * Math.sin(timeS * 2);
    const px = BOX.px * (1 + hot * BOX.swell);
    const { x, y } = this.worldAt(TREE.box, timeS);
    this.boxGlow
      .setPosition(x, y)
      .setDisplaySize(px, px)
      .setAlpha(BOX.alpha + BOX.beat * hot);
    this.noteS += dt;
    if (this.noteS < BOX.noteEveryS || asleep) return;
    this.noteS = 0;
    this.effects.burst('mote', x, y, BOX.motes, BOX.tint);
  }

  /** Bà ngủ: giấc mơ bay lên khắp sân. */
  private dream(dt: number): void {
    if (this.sleptS === 0) this.bloom();
    this.sleptS += dt;
    this.noteS += dt;
    if (this.sleptS > SLEEP.s || this.noteS < SLEEP.everyS) return;
    this.noteS = 0;
    const u = Math.sin(this.sleptS * SLEEP.spreadPx);
    const { x, y } = this.boss.home;
    this.effects.burst('mote', x + u * SLEEP.spreadPx, y - Math.abs(u) * SLEEP.risePx, 2, BOX.tint);
  }

  /** Vầng sáng ấm nở ra từ hộp nhạc khi sang pha, thay chớp trắng cả màn hình. */
  private bloom(): void {
    const g = this.scene.add
      .image(this.boxGlow.x, this.boxGlow.y, 'glow')
      .setTint(BOX.tint)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.root)
      .setAlpha(BLOOM.alpha)
      .setDisplaySize(BLOOM.from, BLOOM.from);
    this.scene.tweens.add({
      targets: g,
      displayWidth: BLOOM.to,
      displayHeight: BLOOM.to,
      alpha: 0,
      duration: BLOOM.ms,
      ease: 'Cubic.Out',
      onComplete: () => g.destroy(),
    });
  }

  private syncRoots(timeS: number): void {
    this.cracks.clear();
    const alive = new Set<string>();
    for (const h of this.fight.hazards) {
      if (h.expired) continue;
      alive.add(h.id);
      if (h.active) this.raise(h, timeS);
      else this.crack(h);
    }
    for (const [id, r] of this.roots) {
      if (alive.has(id)) continue;
      this.roots.delete(id);
      this.scene.tweens.add({
        targets: r.image,
        scaleY: 0,
        alpha: 0,
        duration: ROOT.fallMs,
        ease: 'Quad.In',
        onComplete: () => r.image.destroy(),
      });
    }
  }

  /** Vết nứt lan ra từ giữa, sáng dần cho tới nhịp trồi. */
  private crack(h: BossHazard): void {
    const { x, y, w } = h.body;
    const beat = (this.fight.clock.elapsedS / this.secondS) % 1;
    const g = this.cracks;
    g.fillStyle(CRACK.warn, CRACK.fill * (0.5 + beat)).fillEllipse(x, y, w, w * CRACK.flat);
    const span = w * CRACK.reach * (0.5 + beat * 0.5);
    for (const line of [CRACK.line, CRACK.thin]) {
      g.lineStyle(
        line * (0.5 + beat),
        line === CRACK.line ? CRACK.warn : CRACK.core,
        0.5 + beat * 0.5,
      );
      g.beginPath().moveTo(x - span, y);
      for (let i = 1; i <= CRACK.steps; i++) {
        const u = i / CRACK.steps;
        const j = Math.sin(i * CRACK.jag + x) * CRACK.jag * Math.sin(u * Math.PI);
        g.lineTo(x - span + u * span * 2, y + j);
      }
      g.strokePath();
    }
  }

  private raise(h: BossHazard, timeS: number): void {
    const { x, y, w } = h.body;
    let r = this.roots.get(h.id);
    if (!r) {
      const image = this.scene.add
        .image(x, y + ROOT.sinkPx, 'root_spike')
        .setOrigin(0.5, 1)
        .setFlipX(Math.sin(x) > 0)
        .setDepth(DEPTH.root)
        .setLighting(this.lit);
      r = { image, sinceS: timeS };
      this.roots.set(h.id, r);
      this.effects.burst('dust', x, y, ROOT.dust);
      this.effects.burst('ember', x, y, ROOT.dust);
      this.scene.cameras.main.shake(ROOT.shakeMs, ROOT.shakeAmp);
    }
    const u = Math.min(1, (timeS - r.sinceS) / ROOT.riseS);
    const pop =
      u < 1
        ? u * (1 + ROOT.overshoot)
        : 1 + ROOT.overshoot * Math.exp(-(timeS - r.sinceS) * EYES.ease * 2);
    r.image.setScale(w / (ROOT.imageW * ROOT.w), ((h.body.h * ROOT.tall) / ROOT.imageH) * pop);
  }
}
