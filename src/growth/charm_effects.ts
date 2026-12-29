import { newSwingId } from '../combat/attack_info';
import type { HazardKind } from '../world/trail_world';
import type { CombatTarget } from '../combat/combat_target';
import type { CombatExtra } from '../combat/combat_world';
import type { Hitbox } from '../combat/hit_resolver';
import { CHARM, type CharmEffectTuning } from '../data_types/growth_data';
import { PLAYER_ID, type Facing, type Player } from '../player/player';

const HALF = 0.5;
const FINISHER = 'attack_3';

export interface MoonBlade {
  x: number;
  y: number;
  dir: Facing;
  travelledPx: number;
  swingId: number;
}

/** Bùa có hành vi theo thời gian (F26 FR1, ADR 014). Mô phỏng thuần, bước cùng `CombatWorld`. */
export class CharmEffects implements CombatExtra {
  readonly blades: MoonBlade[] = [];
  onHealed: () => void = () => {};
  onBlade: () => void = () => {};
  onWarded: () => void = () => {};
  private stillS = 0;
  private napWaitS = 0;
  private barkWaitS = 0;
  private lastFinisher: Hitbox['info']['swingId'] | null = null;

  constructor(
    private readonly tuning: CharmEffectTuning,
    private readonly player: Player,
    private readonly wears: (id: string) => boolean,
  ) {}

  step(deltaS: number): void {
    this.napWaitS = Math.max(0, this.napWaitS - deltaS);
    this.barkWaitS = Math.max(0, this.barkWaitS - deltaS);
    this.stepNap(deltaS);
    this.stepMoon(deltaS);
  }

  /** Mèo Ngủ: đứng yên đủ lâu thì hồi tim. */
  private stepNap(deltaS: number): void {
    const p = this.player;
    this.stillS = p.stateName === 'idle' && p.vx === 0 ? this.stillS + deltaS : 0;
    const hp = p.health;
    if (!hp || hp.isDead || hp.current >= hp.max || !this.wears(CHARM.nap)) return;
    if (this.stillS < this.tuning.napStillS || this.napWaitS > 0) return;
    hp.heal(this.tuning.napHeal);
    this.napWaitS = this.tuning.napCooldownS;
    this.onHealed();
  }

  /** Trăng Khuyết: đầy tim thì đòn thứ ba phóng một lưỡi sáng bay thẳng. */
  private stepMoon(deltaS: number): void {
    const t = this.tuning;
    const p = this.player;
    for (const b of this.blades) {
      b.x += b.dir * t.moonSpeedPxS * deltaS;
      b.travelledPx += t.moonSpeedPxS * deltaS;
    }
    for (let i = this.blades.length - 1; i >= 0; i--)
      if (this.blades[i]!.travelledPx >= t.moonRangePx) this.blades.splice(i, 1);
    const swing = p.stateName === FINISHER ? p.activeHitbox?.info.swingId : undefined;
    if (swing === undefined || swing === this.lastFinisher) return;
    this.lastFinisher = swing;
    const full = p.health !== null && p.health.current >= p.health.max;
    if (!full || !this.wears(CHARM.moon)) return;
    this.blades.push({
      x: p.body.x + p.facing * p.body.w,
      y: p.body.y - t.moonLiftPx,
      dir: p.facing,
      travelledPx: 0,
      swingId: newSwingId(),
    });
    this.onBlade();
  }

  hitboxes(): Hitbox[] {
    const t = this.tuning;
    return this.blades.map((b) => ({
      rect: {
        x: b.x - t.moonWidthPx * HALF,
        y: b.y - t.moonHeightPx,
        w: t.moonWidthPx,
        h: t.moonHeightPx,
      },
      info: this.info(t.moonDamage, b.swingId),
    }));
  }

  /** Gương Suối: đỡ đúng nhịp thì kẻ đánh trúng lại đòn của chính nó. */
  onParried(attacker: CombatTarget): void {
    if (!this.wears(CHARM.mirror)) return;
    const dir = attacker.body.x >= this.player.body.x ? 1 : -1;
    attacker.takeHit(this.info(this.tuning.mirrorDamage, newSwingId()), dir);
    this.player.oil?.gain(this.tuning.mirrorOil);
  }

  /** Áo Bào Tử: không buồn ngủ, đom đóm không bám (F30 FR7). */
  get sporeProof(): boolean {
    return this.wears(CHARM.spore);
  }

  /** Vảy Mặc Cả: cá không lấy được dầu, ngã nước không mất tim (F33 FR7). */
  get fishProof(): boolean {
    return this.wears(CHARM.scale);
  }

  /** Hạc Giấy: ru ngủ một con quái thì hồi dầu (F33 FR7). */
  onSlept(): void {
    if (this.wears(CHARM.crane)) this.player.oil?.gain(this.tuning.craneOil);
  }

  /** Vỏ Cây: trả true nếu lần ngã hố hoặc chạm gai này được đỡ hộ. */
  ward(kind: HazardKind): boolean {
    if (kind === 'water' && this.wears(CHARM.scale)) {
      this.onWarded();
      return true;
    }
    if (!this.wears(CHARM.bark) || this.barkWaitS > 0) return false;
    this.barkWaitS = this.tuning.barkCooldownS;
    this.onWarded();
    return true;
  }

  private info(damage: number, swingId: number): Hitbox['info'] {
    return {
      damage,
      knockbackPxS: 0,
      hitStopS: 0,
      shakeStrength: 0,
      parryable: false,
      grantsOil: false,
      ownerId: PLAYER_ID,
      faction: 'player',
      swingId,
    };
  }
}
