import { newSwingId, type AttackInfo } from '../combat/attack_info';
import type { CombatTarget } from '../combat/combat_target';
import { bodyRect, type Hitbox, type Hurtbox } from '../combat/hit_resolver';
import type { Body } from '../core/physics/solid_world';

export interface HazardParams {
  /** Tâm x, y mặt đất, rộng, cao. */
  body: Body;
  ownerId: string;
  damage: number;
  knockbackPxS: number;
  hitStopS: number;
  shakeStrength: number;
}

/**
 * Vật nguy hiểm do boss sinh ra (vòng đục vé, chướng ngại; F7a FR5). Là `CombatTarget` để đi qua
 * `CombatWorld` như mọi va chạm khác, nhưng không nhận đòn.
 */
export class BossHazard implements CombatTarget {
  readonly hurtbox: Hurtbox | null = null;
  readonly blocksPlayer = false;
  readonly body: Body;
  /** Hiện báo, chưa gây hại. */
  telegraphing = true;
  /** Đang gây hại. */
  active = false;
  /** Hết hạn: sẽ bị dọn. */
  expired = false;
  private readonly info: AttackInfo;

  constructor(
    readonly id: string,
    p: HazardParams,
  ) {
    this.body = { ...p.body };
    this.info = {
      damage: p.damage,
      knockbackPxS: p.knockbackPxS,
      hitStopS: p.hitStopS,
      shakeStrength: p.shakeStrength,
      parryable: false,
      grantsOil: false,
      ownerId: p.ownerId,
      faction: 'enemy',
      swingId: newSwingId(),
    };
  }

  get hitbox(): Hitbox | null {
    return this.active ? { rect: bodyRect(this.body), info: this.info } : null;
  }

  activate(): void {
    this.telegraphing = false;
    this.active = true;
  }

  expire(): void {
    this.telegraphing = false;
    this.active = false;
    this.expired = true;
  }

  takeHit(): number {
    return 0;
  }

  stagger(): void {}

  step(): void {}

  reset(): void {}
}
