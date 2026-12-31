import Phaser from 'phaser';
import type { Boss } from '../bosses/boss';
import type { BossFight } from '../bosses/boss_fight';
import type { BossHazard } from '../bosses/boss_hazard';
import { Effects } from './effects';
import { spriteActors } from './sprite_actor_view';
import { WhaleFigure } from './whale_figure';

const DEPTH = { tail: 1, water: 6, page: 6, mark: 8, crane: 9 };
const RISE = { under: 0, warning: 0.1, rising: 1, up: 1 };
const EASE = { rise: 4.2, sink: 2.4, lid: 5, tail: 4 };
const EYE = { everyS: 3.7, blinkS: 0.16, snap: 4 };
const FOAM = { tint: 0xffe6cc, everyS: 0.05, spreadPx: 250, burst: 3, surface: 22 };
const SPOUT = {
  w: 330,
  h: 430,
  wide: 1.7,
  tall: 1.12,
  riseS: 0.13,
  fallMs: 320,
  over: 0.12,
  sway: 5,
};
const WAVE = { w: 210, h: 210, wide: 1.5, tall: 1.25 };
const PAGE = { w: 100, h: 100, grow: 1.25, sway: 0.35, rate: 5, spin: 1.6, fadeMs: 260 };
const TAIL = { h: 330, outPx: 300, sway: 0.13, rate: 5, slap: 0.35 };
const MARK = {
  warm: 0xffc25a,
  hot: 0xff5a4a,
  rings: 3,
  flat: 0.22,
  line: 4,
  rate: 1.3,
  dash: 26,
  fill: 0.2,
  glow: 0.6,
};
const CRANES = {
  count: 46,
  ms: 5200,
  everyMs: 70,
  risePx: 1100,
  spreadPx: 1500,
  scale: 0.9,
  bornMs: 520,
  goneMs: 1300,
};
const BLOOM = { ms: 1500, alpha: 0.5, from: 300, to: 3000 };
const TURN = Math.PI * 2;
const GOLDEN = 0.61803;

type Img = Phaser.GameObjects.Image;
type Kind = 'spout' | 'wave' | 'page';

const kindOf = (h: BossHazard): Kind =>
  h.id.includes('_page_') ? 'page' : h.id.includes('_ring_') ? 'spout' : 'wave';

/** Kình Ngư, cột nước, sóng đuôi, trang sổ rơi (F34 FR2–FR5). Chỉ đọc mô phỏng. */
export class DebtWhaleArt {
  private readonly effects: Effects;
  private readonly whale: WhaleFigure;
  private readonly tail: Img;
  private readonly marks: Phaser.GameObjects.Graphics;
  private readonly shown = new Map<string, { image: Img; kind: Kind; sinceS: number }>();
  private lastTimeS = 0;
  private rise = 0;
  private lid = 0;
  private ink = 1;
  private tailUp = 0;
  private foamS = 0;
  private lastPhase = 0;
  private slept = false;
  private x: number;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly boss: Boss,
    private readonly fight: BossFight,
    _secondS: number,
    private readonly lit: boolean,
  ) {
    this.effects = new Effects(scene, spriteActors());
    this.whale = new WhaleFigure(scene, lit);
    this.x = boss.home.x;
    this.tail = scene.add
      .image(0, 0, 'dw_tail')
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.tail)
      .setLighting(lit)
      .setVisible(false);
    this.marks = scene.add.graphics().setDepth(DEPTH.mark).setBlendMode(Phaser.BlendModes.ADD);
  }

  update(timeS: number): void {
    const dt = Math.max(0, timeS - this.lastTimeS);
    this.lastTimeS = timeS;
    const { boss } = this;
    const intro = this.fight.state === 'intro';
    const asleep = boss.defeated;
    const goal = asleep || intro ? 1 : RISE[boss.depth];
    // Lặn hẳn rồi mới dời chỗ, để không thấy con cá trượt ngang.
    if (boss.depth !== 'under' || this.rise < RISE.warning) this.x = boss.body.x;
    this.rise += (goal - this.rise) * Math.min(1, dt * (goal > this.rise ? EASE.rise : EASE.sink));
    const blink = timeS % EYE.everyS < EYE.blinkS;
    this.lid +=
      ((asleep || blink ? 1 : 0) - this.lid) * Math.min(1, dt * EASE.lid * (blink ? EYE.snap : 1));
    this.ink += ((asleep ? 0 : boss.healthFraction) - this.ink) * Math.min(1, dt * EASE.lid * 0.5);
    this.whale.draw({
      x: this.x,
      waterY: boss.home.y,
      rise: this.rise,
      ink: asleep && this.ink < RISE.warning ? 0 : this.ink,
      lid: this.lid,
      flinch: boss.flashLeftS > 0,
      timeS,
    });
    const moving = Math.abs(goal - this.rise) > RISE.warning || boss.depth === 'warning';
    if (moving) this.foam(dt, timeS);
    this.marks.clear();
    if (boss.depth === 'warning') this.rings(this.x, boss.home.y, boss.body.w, timeS, MARK.warm);
    this.syncTail(dt, timeS);
    this.syncHazards(timeS);
    const phase = this.fight.runner.phaseIndex;
    if (phase > this.lastPhase) this.bloom();
    this.lastPhase = phase;
    if (asleep && !this.slept) this.release();
    this.slept = asleep;
    this.effects.sync(timeS);
  }

  private foam(dt: number, timeS: number): void {
    this.foamS += dt;
    if (this.foamS < FOAM.everyS) return;
    this.foamS = 0;
    const u = Math.sin(timeS * FOAM.spreadPx);
    const at = this.x + u * FOAM.spreadPx;
    this.effects.burst('mist', at, this.boss.home.y, 1, FOAM.tint);
    this.effects.burst('mote', at, this.boss.home.y, FOAM.burst, FOAM.tint);
  }

  /** Vòng sóng loang trên mặt nước báo chỗ sắp có chuyện. */
  private rings(x: number, y: number, w: number, timeS: number, color: number): void {
    for (let i = 0; i < MARK.rings; i++) {
      const u = (timeS * MARK.rate + i / MARK.rings) % 1;
      this.marks
        .lineStyle(MARK.line, color, 1 - u)
        .strokeEllipse(x, y, w * (0.5 + u), w * (0.5 + u) * MARK.flat);
    }
    this.marks.fillStyle(color, MARK.fill).fillEllipse(x, y, w, w * MARK.flat);
  }

  private syncTail(dt: number, timeS: number): void {
    // Lúc cá đang nổi thì đuôi thật của nó đã ở trên mặt nước, không thêm đuôi thứ hai.
    const on =
      this.rise < 0.5 && this.fight.hazards.some((h) => !h.expired && kindOf(h) === 'wave');
    this.tailUp += ((on ? 1 : 0) - this.tailUp) * Math.min(1, dt * EASE.tail);
    this.tail
      .setVisible(this.tailUp > RISE.warning * 0.5)
      .setPosition(this.boss.body.x, this.boss.home.y + FOAM.surface + (1 - this.tailUp) * TAIL.h)
      .setRotation(Math.sin(timeS * TAIL.rate) * TAIL.sway)
      .setScale(1, 1 - TAIL.slap * Math.max(0, Math.sin(timeS * TAIL.rate)) * this.tailUp * 0.5);
  }

  private syncHazards(timeS: number): void {
    const alive = new Set<string>();
    for (const h of this.fight.hazards) {
      if (h.expired) continue;
      alive.add(h.id);
      const kind = kindOf(h);
      if (kind === 'page') this.page(h, timeS);
      else if (h.active) this.water(h, kind, timeS);
      else {
        const { x, y, w } = h.body;
        this.rings(x, y, w, timeS, MARK.hot);
        this.effects.burst('mote', x + Math.sin(timeS * w) * w * 0.5, y, 1, FOAM.tint);
      }
    }
    for (const [id, v] of this.shown) if (!alive.has(id)) this.drop(id, v);
  }

  private spawn(h: BossHazard, kind: Kind, key: string, timeS: number): Img {
    const { x, y } = h.body;
    const image = this.scene.add
      .image(x, y, key)
      .setOrigin(0.5, 1)
      .setDepth(kind === 'page' ? DEPTH.page : DEPTH.water);
    this.shown.set(h.id, { image, kind, sinceS: timeS });
    return image;
  }

  /** Cột nước và ngọn sóng: bật lên, đung đưa rồi đổ xuống. */
  private water(h: BossHazard, kind: 'spout' | 'wave', timeS: number): void {
    const { x, y, w } = h.body;
    const art = kind === 'spout' ? SPOUT : WAVE;
    let v = this.shown.get(h.id);
    if (!v) {
      const image = this.spawn(h, kind, `dw_${kind}`, timeS);
      if (kind === 'wave') image.setFlipX(x < this.boss.body.x);
      v = this.shown.get(h.id)!;
      this.effects.burst('mist', x, y, FOAM.burst * 2, FOAM.tint);
      this.effects.burst('mote', x, y, FOAM.surface, FOAM.tint);
    }
    const age = timeS - v.sinceS;
    const u = Math.min(1, age / SPOUT.riseS);
    const pop =
      u * (1 + SPOUT.over * Math.exp(-age * SPOUT.sway) * Math.cos(age * SPOUT.sway * TURN));
    v.image
      .setPosition(x, y + FOAM.surface * 0.5)
      .setScale((w * art.wide) / art.w, ((h.body.h * art.tall) / art.h) * pop)
      .setAlpha(1);
  }

  /** Trang sổ: chao tại chỗ kèm vạch rơi, rồi lao xuống. */
  private page(h: BossHazard, timeS: number): void {
    const { x, y, w } = h.body;
    const v = this.shown.get(h.id) ?? {
      image: this.spawn(h, 'page', 'dw_page', timeS).setOrigin(0.5),
      sinceS: timeS,
    };
    const age = timeS - v.sinceS;
    v.image
      .setPosition(x, y - h.body.h * 0.5)
      .setScale(((w * PAGE.grow) / PAGE.w) * Math.min(1, age * PAGE.rate))
      .setRotation(Math.sin(timeS * PAGE.rate + x) * PAGE.sway * (h.active ? PAGE.spin : 1));
    const ground = this.boss.home.y;
    const color = h.active ? MARK.hot : MARK.warm;
    this.marks.lineStyle(MARK.line * 0.5, color, MARK.glow);
    for (let at = y; at < ground; at += MARK.dash * 2)
      this.marks.lineBetween(x, at, x, Math.min(ground, at + MARK.dash));
    this.rings(x, ground, w, timeS, color);
  }

  private drop(id: string, v: { image: Img; kind: Kind }): void {
    this.shown.delete(id);
    const page = v.kind === 'page';
    if (page)
      this.effects.burst('mist', v.image.x, v.image.y + v.image.displayHeight * 0.5, 2, FOAM.tint);
    this.scene.tweens.add({
      targets: v.image,
      alpha: 0,
      ...(page ? {} : { scaleY: 0 }),
      duration: page ? PAGE.fadeMs : SPOUT.fallMs,
      ease: 'Quad.In',
      onComplete: () => v.image.destroy(),
    });
  }

  /** Sổ nợ tan thành đàn hạc giấy bay về phía mặt trời (F34 FR6). */
  private release(): void {
    this.bloom();
    const { x, y } = this.boss.home;
    for (let i = 0; i < CRANES.count; i++) {
      const u = (i * GOLDEN) % 1;
      const from = this.boss.body.x + (u - 0.5) * this.boss.body.w;
      const crane = this.scene.add
        .image(from, y - this.boss.body.h * u, 'dw_crane')
        .setDepth(DEPTH.crane)
        .setScale(0)
        .setFlipX(u < 0.5);
      const size = CRANES.scale * (0.5 + u * 0.5);
      this.scene.tweens.add({
        targets: crane,
        scale: size,
        duration: CRANES.bornMs,
        delay: i * CRANES.everyMs,
        ease: 'Back.Out',
      });
      this.scene.tweens.add({
        targets: crane,
        x: x + (u - 0.5) * CRANES.spreadPx * 2,
        y: y - CRANES.risePx * (0.5 + 0.5 * ((i * GOLDEN * 2) % 1)),
        rotation: (u - 0.5) * PAGE.sway * 2,
        duration: CRANES.ms,
        delay: i * CRANES.everyMs,
        ease: 'Sine.InOut',
      });
      this.scene.tweens.add({
        targets: crane,
        alpha: 0,
        duration: CRANES.goneMs,
        delay: i * CRANES.everyMs + CRANES.ms - CRANES.goneMs,
        onComplete: () => crane.destroy(),
      });
    }
  }

  /** Quầng chiều nở ra khi sang pha hoặc khi cá ngủ. */
  private bloom(): void {
    const g = this.scene.add
      .image(this.boss.body.x, this.boss.home.y - this.boss.body.h * 0.5, 'glow')
      .setTint(MARK.warm)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.mark)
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
}
