import Phaser from 'phaser';
import type { Boss } from '../bosses/boss';
import type { BossFight } from '../bosses/boss_fight';
import type { BossHazard } from '../bosses/boss_hazard';
import { Effects } from './effects';
import { spriteActors } from './sprite_actor_view';

/** Khung xương Mẹ Rễ (F31), đơn vị ảnh gốc của `tools/make_moss_art.py`; gốc ở chân. */
const RIG = {
  scale: 0.92,
  waistY: -236,
  torsoOrigin: { x: 0.5, y: 0.97 },
  neckY: -224,
  headOrigin: { x: 0.5, y: 0.9 },
  shoulderX: 74,
  shoulderY: -178,
  armOrigin: { x: 0.75, y: 0.11 },
  lapPx: 24,
  trunkScale: 1.32,
  strandY: -176,
};
/** Tóc liễu: x từ giữa đầu, độ dài, vẽ sau hay trước thân. */
const STRANDS = [
  { x: -106, k: 1.2, back: true },
  { x: -84, k: 1.32, back: true },
  { x: 84, k: 1.3, back: true },
  { x: 106, k: 1.18, back: true },
  { x: -98, k: 0.86, back: false },
  { x: 98, k: 0.88, back: false },
];
const DEPTH = { trunk: -1, back: 0, base: 1, body: 2, box: 3, arm: 4, glow: 4, root: 6, crack: 5 };
const MOVE = {
  breathe: 1.15,
  breath: 0.016,
  lean: 0.03,
  leanRate: 0.55,
  headTilt: 0.05,
  sway: 0.07,
  swayRate: 0.9,
  ease: 5,
  flinchTilt: 0.2,
  flinchDrop: 16,
  sleepTilt: 0.16,
  sleepDrop: 26,
  callTilt: -0.07,
  strandGap: 1.3,
  strandFollow: 0.4,
};
const BOX = {
  tint: 0xffc470,
  px: 460,
  alpha: 0.4,
  beat: 0.4,
  motes: 2,
  noteEveryS: 0.45,
  swell: 0.2,
  glowUp: 0.55,
};
const EYES = { ease: 6 };
const ROOT = {
  w: 0.78,
  riseS: 0.1,
  fallMs: 260,
  overshoot: 0.14,
  tall: 1.1,
  sinkPx: 8,
  imageW: 200,
  imageH: 280,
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
  private readonly base: Img;
  private readonly torso: Img;
  private readonly head: Img;
  private readonly eyes: Img;
  private readonly arms: Img[];
  private readonly box: Img;
  private readonly boxGlow: Img;
  private readonly strands: Img[];
  private readonly cracks: Phaser.GameObjects.Graphics;
  private readonly roots = new Map<string, { image: Img; sinceS: number }>();
  private lastTimeS = 0;
  private tilt = 0;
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
    const part = (key: string, depth: number, o: { x: number; y: number }): Img =>
      scene.add.image(x, y, key).setOrigin(o.x, o.y).setDepth(depth).setLighting(lit);
    part('mr_trunk', DEPTH.trunk, { x: 0.5, y: 0.985 }).setScale(RIG.trunkScale);
    this.strands = STRANDS.map((s) =>
      part('mr_strand', s.back ? DEPTH.back : DEPTH.arm, { x: 0.5, y: 0 }),
    );
    this.base = part('mr_base', DEPTH.base, { x: 0.5, y: 0.975 }).setScale(RIG.scale);
    this.torso = part('mr_torso', DEPTH.body, RIG.torsoOrigin);
    this.head = part('mr_head', DEPTH.box, RIG.headOrigin);
    this.eyes = scene.add
      .image(x, y, 'mr_eyes')
      .setOrigin(RIG.headOrigin.x, RIG.headOrigin.y)
      .setDepth(DEPTH.box);
    this.box = part('mr_box', DEPTH.box, { x: 0.5, y: 0.97 });
    this.boxGlow = scene.add
      .image(x, y, 'glow')
      .setTint(BOX.tint)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.glow);
    this.arms = [1, -1].map((side) =>
      part('mr_arm', DEPTH.arm, {
        x: side > 0 ? RIG.armOrigin.x : 1 - RIG.armOrigin.x,
        y: RIG.armOrigin.y,
      }).setFlipX(side < 0),
    );
    this.cracks = scene.add.graphics().setDepth(DEPTH.crack).setBlendMode(Phaser.BlendModes.ADD);
  }

  update(timeS: number): void {
    const dt = Math.max(0, timeS - this.lastTimeS);
    this.lastTimeS = timeS;
    const asleep = this.boss.defeated;
    const flinch = this.boss.flashLeftS > 0;
    const calling = this.fight.hazards.length > 0;
    const k = Math.min(1, dt * MOVE.ease);
    const tilt = asleep
      ? MOVE.sleepTilt
      : flinch
        ? MOVE.flinchTilt
        : calling
          ? MOVE.callTilt
          : MOVE.headTilt;
    this.tilt += (tilt - this.tilt) * k;
    this.drop += ((asleep ? MOVE.sleepDrop : flinch ? MOVE.flinchDrop : 0) - this.drop) * k;
    const awake = !asleep && this.fight.state === 'fighting' && !flinch;
    this.open += ((awake ? 1 : 0) - this.open) * Math.min(1, dt * EYES.ease);
    this.pose(timeS, asleep, calling);
    this.glowBox(timeS, dt, asleep);
    const phase = this.fight.runner.phaseIndex;
    if (phase > this.lastPhase) this.bloom();
    this.lastPhase = phase;
    if (asleep) this.dream(dt);
    this.syncRoots(timeS);
    this.effects.sync(timeS);
  }

  /** Hông → thân → đầu, tay, tóc; mỗi khúc kế thừa góc của khúc trước. */
  private pose(timeS: number, asleep: boolean, calling: boolean): void {
    const S = RIG.scale;
    const { x: ox, y: oy } = this.boss.home;
    const breath = 1 + Math.sin(timeS * MOVE.breathe) * MOVE.breath * (asleep ? 2 : 1);
    const lean =
      Math.sin(timeS * MOVE.leanRate) * MOVE.lean + (calling ? Math.sin(timeS * 2) * MOVE.lean : 0);
    const waist = { x: ox, y: oy + RIG.waistY * S };
    const at = (px: number, py: number): { x: number; y: number } => ({
      x: waist.x + (px * Math.cos(lean) - py * breath * Math.sin(lean)) * S,
      y: waist.y + (px * Math.sin(lean) + py * breath * Math.cos(lean)) * S,
    });
    this.base.setPosition(ox, oy).setScale(S, S * (1 + (breath - 1) * 0.5));
    this.torso
      .setPosition(waist.x, waist.y)
      .setRotation(lean)
      .setScale(S, S * breath);
    const neck = at(0, RIG.neckY + this.drop);
    const turn = lean + this.tilt + Math.sin(timeS * MOVE.leanRate * 2) * MOVE.headTilt * 0.5;
    for (const h of [this.head, this.eyes])
      h.setPosition(neck.x, neck.y).setRotation(turn).setScale(S);
    this.eyes.setAlpha(this.open);
    const hug = this.drop / MOVE.sleepDrop;
    this.arms.forEach((a, i) => {
      const side = i === 0 ? 1 : -1;
      const s = at(side * RIG.shoulderX, RIG.shoulderY);
      a.setPosition(s.x, s.y)
        .setScale(S)
        .setRotation(lean + side * (hug * MOVE.sway + (breath - 1) * 2));
    });
    this.box.setPosition(waist.x, waist.y + RIG.lapPx * S).setScale(S);
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    this.strands.forEach((v, i) => {
      const d = STRANDS[i]!;
      v.setPosition(
        neck.x + (d.x * c - RIG.strandY * s) * S,
        neck.y + (d.x * s + RIG.strandY * c) * S,
      )
        .setScale(S, S * d.k)
        .setRotation(
          Math.sin(timeS * MOVE.swayRate + i * MOVE.strandGap) * MOVE.sway -
            this.tilt * MOVE.strandFollow +
            lean * 2,
        );
    });
  }

  private glowBox(timeS: number, dt: number, asleep: boolean): void {
    const beat = (this.fight.clock.elapsedS / this.secondS) % 1;
    const hot = this.fight.state === 'fighting' ? 1 - beat : 0.5 + 0.5 * Math.sin(timeS * 2);
    const px = BOX.px * (1 + hot * BOX.swell);
    const y = this.box.y - this.box.displayHeight * BOX.glowUp;
    this.boxGlow
      .setPosition(this.box.x, y)
      .setDisplaySize(px, px)
      .setAlpha(BOX.alpha + BOX.beat * hot);
    this.noteS += dt;
    if (this.noteS < BOX.noteEveryS || asleep) return;
    this.noteS = 0;
    this.effects.burst('mote', this.box.x, y, BOX.motes, BOX.tint);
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
      .image(this.box.x, this.box.y, 'glow')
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
