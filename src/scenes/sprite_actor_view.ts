import Phaser from 'phaser';
import actorsJson from '../../data/visuals/sprite_actors.json';
import { loadSpriteActors } from '../data_types/sprite_actor_data';
import type { SpriteActor, SpriteActorSet, SpriteClip } from '../data_types/sprite_actor_data';
import { frameAtPhase } from '../visuals/actor_clips';
import { frameAt } from '../visuals/sprite_anim';

const WHITE = 0xffffff;
const FLASH_TINT = 0x7a6448;

let cache: SpriteActorSet | null = null;

export function spriteActors(): SpriteActorSet {
  cache ??= loadSpriteActors(actorsJson, 'sprite_actors.json');
  return cache;
}

export function loadSpriteActorAssets(
  scene: Phaser.Scene,
  set: SpriteActorSet,
  zoneId: string,
): void {
  for (const [key, s] of Object.entries(set.sheets)) {
    if (scene.textures.exists(key) || (s.zone !== undefined && s.zone !== zoneId)) continue;
    // Phaser nhận cặp [albedo, normal] như `load.image`, nhưng kiểu khai báo chỉ ghi `string`.
    scene.load.spritesheet(key, [s.albedo, s.normal] as unknown as string, {
      frameWidth: s.frameWidth,
      frameHeight: s.frameHeight,
    });
  }
}

export interface SpriteDraw {
  x: number;
  y: number;
  facing: 1 | -1;
  clip: string;
  timeS: number;
  /** Vị trí trong clip 0..1 thay cho đồng hồ riêng. */
  phase?: number | undefined;
  tint?: number;
  /** Rực sáng lên (nháy trúng đòn), vẫn thấy nét. */
  flash?: boolean;
  alpha?: number;
  visible?: boolean;
  rotation?: number;
  scaleX?: number;
  scaleY?: number;
  flipY?: boolean;
}

/** Một nhân vật vẽ bằng sprite sheet (F21 FR3, F22); chỉ đọc trạng thái, không đụng mô phỏng. */
export class SpriteActorView {
  readonly sprite: Phaser.GameObjects.Sprite;
  clipName = '';
  private startedAt = 0;
  private readonly actor: SpriteActor;

  constructor(
    scene: Phaser.Scene,
    private readonly set: SpriteActorSet,
    actorId: string,
    depth: number,
  ) {
    this.actor = set.actors[actorId]!;
    const first: SpriteClip = Object.values(this.actor.clips)[0]!;
    this.sprite = scene.add.sprite(0, 0, first.sheet, first.from).setDepth(depth).setVisible(false);
  }

  durationS(clip: string): number {
    return this.actor.clips[clip]?.durationS ?? 0;
  }

  /** Chạy lại clip hiện tại từ đầu ở lần vẽ tới. */
  restart(): void {
    this.clipName = '';
  }

  draw(d: SpriteDraw): void {
    const visible = d.visible ?? true;
    this.sprite.setVisible(visible);
    if (!visible) return;
    const name = this.actor.clips[d.clip] ? d.clip : Object.keys(this.actor.clips)[0]!;
    if (name !== this.clipName) {
      this.clipName = name;
      this.startedAt = d.timeS;
    }
    const clip = this.actor.clips[name]!;
    const sheet = this.set.sheets[clip.sheet]!;
    const flip = d.facing < 0 !== this.actor.facesLeft;
    const [px, py] = sheet.pivot;
    const frame =
      d.phase === undefined ? frameAt(clip, d.timeS - this.startedAt) : frameAtPhase(clip, d.phase);
    this.sprite
      .setTexture(clip.sheet, frame)
      .setOrigin(flip ? 1 - px : px, d.flipY ? 1 - py : py)
      .setFlip(flip, d.flipY ?? false)
      .setPosition(d.x, d.y)
      .setRotation(d.rotation ?? 0)
      .setScale(this.actor.scale * (d.scaleX ?? 1), this.actor.scale * (d.scaleY ?? 1))
      .setAlpha(d.alpha ?? 1)
      .setTint(d.flash ? FLASH_TINT : (d.tint ?? WHITE))
      .setTintMode(d.flash ? Phaser.TintModes.ADD : Phaser.TintModes.MULTIPLY);
  }
}
