import type { AttackInfo } from '../combat/attack_info';
import type { CombatTarget } from '../combat/combat_target';
import { bodyRect, type Hitbox, type Hurtbox } from '../combat/hit_resolver';
import type { Body } from '../core/physics/solid_world';
import type { LanternData } from '../data_types/room_trail';
import type { LanternTuning } from '../data_types/lantern_tuning';

/**
 * Đèn lồng tắt (F30 FR3, F31 FR2): chém thì cháy. Đèn dọc đường cháy ngay; đèn của trận trùm cần
 * vài nhát, hoặc một chiêu đèn, và chỉ khi đang thức. Mô phỏng thuần.
 */
export class Lantern implements CombatTarget {
  readonly id: string;
  readonly body: Body;
  readonly hitbox: Hitbox | null = null;
  readonly blocksPlayer = false;
  lit: boolean;
  /** Nhận đòn được; đèn của trận trùm chỉ thức ở pha của nó. */
  awake: boolean;
  hits = 0;
  flashLeftS = 0;
  onKindled: (l: Lantern) => void = () => {};
  readonly hitsToLight: number;

  constructor(
    readonly data: LanternData,
    private readonly tuning: LanternTuning,
    lit: boolean,
  ) {
    this.id = data.id;
    this.body = { x: data.x, y: data.y, w: tuning.widthPx, h: tuning.heightPx };
    this.lit = lit;
    this.awake = data.phase === undefined;
    this.hitsToLight = data.phase === undefined ? 1 : tuning.trialHits;
  }

  /** 0 tắt hẳn, 1 cháy; giữa chừng là số nhát đã nhận. */
  get warmth(): number {
    return this.lit ? 1 : this.hits / this.hitsToLight;
  }

  get hurtbox(): Hurtbox | null {
    if (this.lit || !this.awake) return null;
    return { id: this.id, faction: 'enemy', rect: bodyRect(this.body) };
  }

  takeHit(info: AttackInfo): number {
    if (this.lit || !this.awake) return 0;
    this.hits = info.kindles === true ? this.hitsToLight : this.hits + 1;
    this.flashLeftS = this.tuning.flashS;
    if (this.hits >= this.hitsToLight) this.kindle();
    return 1;
  }

  kindle(): void {
    if (this.lit) return;
    this.lit = true;
    this.onKindled(this);
  }

  /** Tắt lại (trận trùm bắt đầu lại, F31 BR1). */
  douse(): void {
    this.lit = false;
    this.awake = false;
    this.hits = 0;
  }

  stagger(): void {}

  step(deltaS: number): void {
    this.flashLeftS = Math.max(0, this.flashLeftS - deltaS);
  }

  /** Đèn dọc đường không tắt lại khi Lam ngã. */
  reset(): void {}
}
