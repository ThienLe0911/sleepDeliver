import Phaser from 'phaser';
import type { SpriteActorSet } from '../data_types/sprite_actor_data';
import { SpriteActorView } from './sprite_actor_view';

const DEPTH_FX = 8;
const DEPTH_DUST = 6;
const WHITE = 0xffffff;
const EASE_POWER = 3;
const FADE_GAIN = 1.8;

type EmitterId = 'dust' | 'mote' | 'spark' | 'mist' | 'ember' | 'trail';

/** Cấu hình hạt; số ở đây chỉ là cảm giác hình ảnh, không ảnh hưởng mô phỏng. */
const EMITTERS: Record<EmitterId, Phaser.Types.GameObjects.Particles.ParticleEmitterConfig> = {
  dust: {
    lifespan: { min: 320, max: 620 },
    speedX: { min: -90, max: 90 },
    speedY: { min: -70, max: -10 },
    scale: { start: 0.28, end: 0.75 },
    alpha: { start: 0.42, end: 0 },
    rotate: { min: 0, max: 360 },
    tint: 0xb9c4a4,
  },
  mote: {
    lifespan: { min: 900, max: 1900 },
    speedX: { min: -60, max: 60 },
    speedY: { min: -190, max: -50 },
    scale: { start: 0.24, end: 0 },
    alpha: { start: 1, end: 0 },
    tint: 0xffe08a,
    blendMode: 'ADD',
  },
  spark: {
    lifespan: { min: 180, max: 380 },
    speed: { min: 180, max: 520 },
    scale: { start: 0.2, end: 0 },
    alpha: { start: 1, end: 0 },
    tint: 0xfff0b8,
    blendMode: 'ADD',
  },
  mist: {
    lifespan: { min: 380, max: 760 },
    speed: { min: 10, max: 70 },
    scale: { start: 0.5, end: 1.3 },
    alpha: { start: 0.4, end: 0 },
    rotate: { min: 0, max: 360 },
    tint: 0x9fe8ff,
  },
  ember: {
    lifespan: { min: 700, max: 1500 },
    speedX: { min: -26, max: 26 },
    speedY: { min: -150, max: -60 },
    scale: { start: 0.12, end: 0 },
    alpha: { start: 1, end: 0 },
    tint: 0xffa04a,
    blendMode: 'ADD',
  },
  trail: {
    lifespan: { min: 220, max: 460 },
    speed: { min: 4, max: 24 },
    scale: { start: 0.34, end: 0 },
    alpha: { start: 0.3, end: 0 },
    blendMode: 'ADD',
  },
};
const PUFF: EmitterId[] = ['dust', 'mist'];

/** Một ảnh nở/quay/tan theo thời gian mô phỏng (vệt chém, tia va chạm). */
export interface PulseSpec {
  texture: 'slash_arc' | 'hit_burst';
  durS: number;
  delayS?: number;
  sizePx: number;
  /** Tỉ lệ cỡ và góc quay lúc đầu → lúc cuối. */
  grow: { from: number; to: number };
  spin: { from: number; to: number };
  tint?: number | undefined;
  /** Lật theo hướng đánh và theo chiều chém. */
  flipX?: boolean;
  flipY?: boolean;
  /** Bóp dọc: lưỡi chém nằm nghiêng trong không gian. */
  squashY?: number;
}

interface Pulse {
  image: Phaser.GameObjects.Image;
  spec: PulseSpec;
  startS: number;
}

interface OneShot {
  view: SpriteActorView;
  x: number;
  y: number;
  facing: 1 | -1;
  startS: number;
  scale: number;
  rotation: number;
  flipY: boolean;
}

export interface OneShotOptions {
  facing?: 1 | -1;
  delayS?: number;
  scale?: number;
  rotation?: number;
  flipY?: boolean;
}

/** Hạt và hiệu ứng một lần dùng chung cho Lam, quái và trùm (F22 FR3). */
export class Effects {
  private readonly emitters = {} as Record<EmitterId, Phaser.GameObjects.Particles.ParticleEmitter>;
  private readonly pulses: Pulse[] = [];
  private readonly pool = new Map<string, OneShot[]>();

  constructor(
    readonly scene: Phaser.Scene,
    private readonly set: SpriteActorSet,
  ) {
    for (const id of Object.keys(EMITTERS) as EmitterId[]) {
      const texture = PUFF.includes(id) ? 'puff' : 'glow';
      this.emitters[id] = scene.add
        .particles(0, 0, texture, { ...EMITTERS[id], emitting: false })
        .setDepth(id === 'dust' ? DEPTH_DUST : DEPTH_FX);
    }
  }

  burst(id: EmitterId, x: number, y: number, count: number, tint?: number): void {
    const e = this.emitters[id];
    if (tint !== undefined) e.setParticleTint(tint);
    e.emitParticleAt(x, y, count);
  }

  play(actor: string, x: number, y: number, timeS: number, o: OneShotOptions = {}): void {
    const list = this.pool.get(actor) ?? [];
    this.pool.set(actor, list);
    let shot = list.find((s) => this.done(s, timeS));
    if (!shot) {
      const view = new SpriteActorView(this.scene, this.set, actor, DEPTH_FX);
      shot = { view, x, y, facing: 1, startS: 0, scale: 1, rotation: 0, flipY: false };
      list.push(shot);
    }
    Object.assign(shot, {
      x,
      y,
      facing: o.facing ?? 1,
      startS: timeS + (o.delayS ?? 0),
      scale: o.scale ?? 1,
      rotation: o.rotation ?? 0,
      flipY: o.flipY ?? false,
    });
    shot.view.restart();
  }

  pulse(spec: PulseSpec, x: number, y: number, timeS: number): void {
    let p = this.pulses.find((q) => timeS >= q.startS + q.spec.durS);
    if (!p) {
      const image = this.scene.add
        .image(0, 0, spec.texture)
        .setBlendMode(Phaser.BlendModes.SCREEN)
        .setDepth(DEPTH_FX);
      p = { image, spec, startS: 0 };
      this.pulses.push(p);
    }
    p.spec = spec;
    p.startS = timeS + (spec.delayS ?? 0);
    p.image
      .setTexture(spec.texture)
      .setPosition(x, y)
      .setTint(spec.tint ?? WHITE);
  }

  private syncPulses(timeS: number): void {
    for (const { image, spec, startS } of this.pulses) {
      const u = (timeS - startS) / spec.durS;
      image.setVisible(u >= 0 && u < 1);
      if (!image.visible) continue;
      // Vung nhanh rồi hãm: phần lớn chuyển động nằm ở đầu nhịp.
      const e = 1 - (1 - u) ** EASE_POWER;
      const size = spec.sizePx * (spec.grow.from + (spec.grow.to - spec.grow.from) * e);
      const sx = spec.flipX ? -1 : 1;
      const sy = spec.flipY ? -1 : 1;
      const angle = spec.spin.from + (spec.spin.to - spec.spin.from) * e;
      image
        .setDisplaySize(size, size * (spec.squashY ?? 1))
        .setFlip(sx < 0, sy < 0)
        .setRotation(angle * sx * sy)
        .setAlpha(Math.min(1, (1 - u) * FADE_GAIN));
    }
  }

  private done(s: OneShot, timeS: number): boolean {
    return timeS >= s.startS + s.view.durationS('play');
  }

  sync(timeS: number): void {
    this.syncPulses(timeS);
    for (const list of this.pool.values()) {
      for (const s of list) {
        s.view.draw({
          x: s.x,
          y: s.y,
          facing: s.facing,
          clip: 'play',
          timeS,
          visible: timeS >= s.startS && !this.done(s, timeS),
          scaleX: s.scale,
          scaleY: s.scale,
          rotation: s.rotation,
          flipY: s.flipY,
        });
      }
    }
  }
}
