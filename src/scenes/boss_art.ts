import Phaser from 'phaser';
import type { Boss } from '../bosses/boss';
import type { BossFight } from '../bosses/boss_fight';
import type { BossHazard } from '../bosses/boss_hazard';
import { bossClip } from '../visuals/actor_clips';
import { SpriteActorView, spriteActors } from './sprite_actor_view';
import { Effects } from './effects';

const DEPTH = { golem: 3, rune: 4, hazard: 6, wind: 7 };
const WHITE = 0xffffff;
const GOLEM = {
  impact: 0.54,
  impactDust: 14,
  spreadPx: 150,
  coreX: 12,
  coreY: 172,
  corePx: 190,
  coreTint: 0xffa53a,
  coreAlpha: 0.3,
  coreRate: 3,
  hotAlpha: 0.6,
  sleepS: 3.2,
  sleepEveryS: 0.05,
  flashMs: 800,
  shakeMs: 520,
  shakeAmp: 0.006,
};
const FLASH = { r: 255, g: 206, b: 140 };
const RUNE = {
  flat: 0.2,
  warn: 0xffc25a,
  hot: 0xff6a3a,
  line: 5,
  thin: 2,
  marks: 8,
  spin: 0.7,
  fill: 0.2,
  inner: 0.72,
  blastPx: 360,
  blastRise: 0.44,
  moteEveryS: 0.06,
};
const HAZARD = { crystalScale: 0.95, logScale: 1.08, spin: 0.05, rate: 9, trailEveryS: 0.05 };
const WIND = {
  count: 22,
  minLen: 160,
  varLen: 420,
  thick: 5,
  alpha: 0.32,
  slow: 0.6,
  step: 0.618,
  tint: 0xffe2c8,
};

interface HazardArt {
  kind: 'ring' | 'pole' | 'bridge';
  image: Phaser.GameObjects.Image | null;
  wasActive: boolean;
}

/** Thạch Vệ, vòng rune, tinh thể, thân cây và gió của trận trùm (F22 FR2). Chỉ đọc mô phỏng. */
export class BossArt {
  readonly golem: SpriteActorView;
  private readonly effects: Effects;
  private readonly core: Phaser.GameObjects.Image;
  private readonly runes: Phaser.GameObjects.Graphics;
  private readonly winds: Phaser.GameObjects.Image[];
  private readonly hazards = new Map<string, HazardArt>();
  private lastTick = 0;
  private lastPhase = 0;
  private lastTimeS = 0;
  private emitS = 0;
  private defeatedS = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly boss: Boss,
    private readonly fight: BossFight,
    private readonly secondS: number,
    lit: boolean,
  ) {
    const set = spriteActors();
    this.effects = new Effects(scene, set);
    this.golem = new SpriteActorView(scene, set, 'golem', DEPTH.golem);
    this.golem.sprite.setLighting(lit);
    this.core = this.glow(DEPTH.rune, GOLEM.coreTint).setDisplaySize(GOLEM.corePx, GOLEM.corePx);
    this.runes = scene.add.graphics().setDepth(DEPTH.rune).setBlendMode(Phaser.BlendModes.ADD);
    this.winds = Array.from({ length: WIND.count }, (_, i) =>
      this.glow(DEPTH.wind, WIND.tint)
        .setDisplaySize(WIND.minLen + ((i * WIND.step) % 1) * WIND.varLen, WIND.thick)
        .setAlpha(WIND.alpha)
        .setVisible(false),
    );
  }

  private glow(depth: number, tint: number): Phaser.GameObjects.Image {
    return this.scene.add
      .image(0, 0, 'glow')
      .setDepth(depth)
      .setTint(tint)
      .setBlendMode(Phaser.BlendModes.ADD);
  }

  update(timeS: number, scrollSpeedPxS: number): void {
    const dt = Math.max(0, timeS - this.lastTimeS);
    this.lastTimeS = timeS;
    const b = this.boss.body;
    const clock = this.fight.clock;
    const attacking = this.fight.hazards.length > 0;
    const pick = bossClip({
      defeated: this.boss.defeated,
      fighting: this.fight.state === 'fighting',
      attacking,
      raging: this.fight.runner.phaseIndex > 0,
      elapsedS: clock.elapsedS,
      secondS: this.secondS,
      impact: GOLEM.impact,
    });
    this.golem.draw({
      x: b.x,
      y: b.y,
      facing: -1,
      clip: pick.clip,
      phase: pick.phase,
      timeS,
      flash: this.boss.flashLeftS > 0,
    });
    if (clock.tickIndex !== this.lastTick) {
      this.lastTick = clock.tickIndex;
      if (attacking) {
        for (const side of [-1, 0])
          this.effects.burst('dust', b.x + side * GOLEM.spreadPx, b.y, GOLEM.impactDust);
      }
    }
    const phase = this.fight.runner.phaseIndex;
    if (phase > this.lastPhase) {
      this.scene.cameras.main.flash(GOLEM.flashMs, FLASH.r, FLASH.g, FLASH.b);
    }
    this.lastPhase = phase;
    const pulse = Math.sin(timeS * GOLEM.coreRate);
    this.core
      .setPosition(b.x - GOLEM.coreX, b.y - GOLEM.coreY)
      .setVisible(!this.boss.defeated)
      .setAlpha(attacking ? GOLEM.hotAlpha : GOLEM.coreAlpha + GOLEM.coreAlpha * 0.5 * pulse);
    if (this.boss.defeated) this.releaseMotes(dt, b);
    this.syncHazards(timeS, dt);
    this.syncWind(timeS, scrollSpeedPxS, phase > 0 && this.fight.state === 'fighting');
    this.effects.sync(timeS);
  }

  /** Trùm ngủ: giấc mơ bị giữ trăm năm bay lên. */
  private releaseMotes(dt: number, b: { x: number; y: number; w: number; h: number }): void {
    if (this.defeatedS === 0)
      this.scene.cameras.main.flash(GOLEM.flashMs, FLASH.r, FLASH.g, FLASH.b);
    this.defeatedS += dt;
    this.emitS += dt;
    if (this.defeatedS > GOLEM.sleepS || this.emitS < GOLEM.sleepEveryS) return;
    this.emitS = 0;
    const u = Math.sin(this.defeatedS * GOLEM.spreadPx);
    this.effects.burst('mote', b.x + u * b.w, b.y - b.h * 0.5 * (1 + u), 2);
  }

  private syncHazards(timeS: number, dt: number): void {
    const alive = new Set<string>();
    this.runes.clear();
    this.emitS += dt;
    const emit = this.emitS >= RUNE.moteEveryS;
    if (emit && this.fight.hazards.length > 0) this.emitS = 0;
    for (const h of this.fight.hazards) {
      alive.add(h.id);
      const art = this.hazards.get(h.id) ?? this.addHazard(h);
      if (art.kind === 'ring') this.drawRune(h, art, timeS, emit);
      else this.moveObstacle(h, art, timeS, emit);
      art.wasActive = h.active;
    }
    for (const [id, a] of this.hazards) {
      if (alive.has(id)) continue;
      a.image?.destroy();
      this.hazards.delete(id);
    }
  }

  private addHazard(h: BossHazard): HazardArt {
    const kind = h.id.includes('_pole_') ? 'pole' : h.id.includes('_bridge_') ? 'bridge' : 'ring';
    const image =
      kind === 'ring'
        ? null
        : this.scene.add
            .image(0, 0, kind === 'pole' ? 'hazard_crystal' : 'hazard_log')
            .setOrigin(0.5, kind === 'pole' ? 1 : 0.5)
            .setScale(kind === 'pole' ? HAZARD.crystalScale : HAZARD.logScale)
            .setDepth(DEPTH.hazard);
    const art: HazardArt = { kind, image, wasActive: false };
    this.hazards.set(h.id, art);
    return art;
  }

  /** Vòng rune trên đất: siết lại theo nhịp rồi nổ khi gây hại. */
  private drawRune(h: BossHazard, art: HazardArt, timeS: number, emit: boolean): void {
    const { x, y, w } = h.body;
    if (h.active && !art.wasActive) {
      const scale = w / RUNE.blastPx;
      this.effects.play('blast', x, y - RUNE.blastPx * scale * RUNE.blastRise, timeS, { scale });
      this.effects.burst('spark', x, y - h.body.h * 0.5, GOLEM.impactDust);
      this.scene.cameras.main.shake(GOLEM.shakeMs * 0.5, GOLEM.shakeAmp);
    }
    if (h.expired) return;
    const beat = (this.fight.clock.elapsedS / this.secondS) % 1;
    const color = h.active ? RUNE.hot : RUNE.warn;
    const g = this.runes;
    const flat = w * RUNE.flat;
    g.fillStyle(color, RUNE.fill * (1 + beat)).fillEllipse(x, y, w, flat);
    g.lineStyle(RUNE.line, color, 1).strokeEllipse(x, y, w, flat);
    const inner = 1 - beat * RUNE.inner;
    g.lineStyle(RUNE.thin, WHITE, beat).strokeEllipse(x, y, w * inner, flat * inner);
    for (let i = 0; i < RUNE.marks; i++) {
      const a = (i / RUNE.marks) * Math.PI * 2 + timeS * RUNE.spin;
      const [c, s] = [Math.cos(a) * w * 0.5, Math.sin(a) * flat * 0.5];
      g.lineStyle(RUNE.thin, color, 1).lineBetween(
        x + c * RUNE.inner,
        y + s * RUNE.inner,
        x + c,
        y + s,
      );
    }
    if (emit) this.effects.burst('ember', x + Math.sin(timeS * RUNE.blastPx) * w * 0.5, y, 1);
  }

  private moveObstacle(h: BossHazard, art: HazardArt, timeS: number, emit: boolean): void {
    const { x, y, w } = h.body;
    const pole = art.kind === 'pole';
    const cy = pole ? y : y - h.body.h * 0.5;
    art.image!.setPosition(x, cy).setRotation(Math.sin(timeS * HAZARD.rate) * HAZARD.spin);
    if (emit) this.effects.burst(pole ? 'ember' : 'dust', x + w * 0.5, cy, 1);
  }

  /** Vệt gió khi đảo trôi lao đi ở nửa sau. */
  private syncWind(timeS: number, speed: number, on: boolean): void {
    const view = this.scene.cameras.main.worldView;
    this.winds.forEach((w, i) => {
      w.setVisible(on);
      if (!on) return;
      const u = (i * WIND.step) % 1;
      const span = view.width + (WIND.minLen + WIND.varLen) * 2;
      const run = (u * span + timeS * speed * (WIND.slow + u)) % span;
      w.setPosition(
        view.right + WIND.minLen + WIND.varLen - run,
        view.y + ((i + 0.5) / WIND.count) * view.height,
      );
    });
  }
}
