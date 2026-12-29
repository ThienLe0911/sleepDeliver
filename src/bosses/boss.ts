import type { AttackInfo } from '../combat/attack_info';
import type { CombatTarget } from '../combat/combat_target';
import { Health } from '../combat/health';
import { bodyRect, type Hitbox, type Hurtbox } from '../combat/hit_resolver';
import type { Body } from '../core/physics/solid_world';
import type { BossData } from '../data_types/boss_data';

/** Boss (F7a FR7): mục tiêu chiến đấu nặng, không bị đẩy lùi. Chỉ nhận đòn khi `vulnerable`. */
export class Boss implements CombatTarget {
  readonly id: string;
  readonly body: Body;
  readonly health: Health;
  flashLeftS = 0;
  /** Boss đang trong trận (đánh được). `BossFight` điều khiển. */
  vulnerable = false;
  defeated = false;
  /** Trùm lặn (F34 FR2): dưới nước, đang sủi bọt trồi lên, hay đã nổi hẳn. */
  depth: 'under' | 'warning' | 'rising' | 'up' = 'up';
  /** Gọi khi Lam hồi sinh và `CombatWorld.resetTargets` chạy (BossFight nối vào). */
  onReset: () => void = () => {};
  onFlinched: () => void = () => {};
  readonly hitbox: Hitbox | null = null;
  readonly home: { x: number; y: number };

  constructor(
    readonly data: BossData,
    x: number,
    y: number,
  ) {
    this.id = data.id;
    this.home = { x, y };
    this.body = { x, y, w: data.bodyWidthPx, h: data.bodyHeightPx };
    this.health = new Health(data.maxHealth);
    this.sink();
  }

  /** Về chỗ chờ: trùm lặn thì ở dưới nước. */
  private sink(): void {
    this.depth = this.data.dives ? 'under' : 'up';
  }

  get exposed(): boolean {
    return this.vulnerable && this.depth === 'up';
  }

  get healthFraction(): number {
    return this.health.current / this.health.max;
  }

  get hurtbox(): Hurtbox | null {
    if (!this.exposed) return null;
    return { id: this.id, faction: 'enemy', rect: bodyRect(this.body) };
  }

  get blocksPlayer(): boolean {
    return this.vulnerable && this.data.defeat === 'health' && !this.data.dives;
  }

  /** Một ngọn đèn vừa cháy: nỗi buồn vơi đi một phần (F31 FR2). */
  soothe(): void {
    this.health.damage(1, 1, 0);
  }

  takeHit(info: AttackInfo, _dir: 1 | -1): number {
    if (!this.exposed) return 0;
    if (this.data.defeat === 'lanterns') {
      // Đánh là sai (F31 FR3): chỉ co mình lại.
      this.flashLeftS = this.data.flashS;
      this.onFlinched();
      return 0;
    }
    const lost = this.health.damage(info.damage, 1, 0);
    if (lost > 0) this.flashLeftS = this.data.flashS;
    return lost;
  }

  stagger(): void {}

  step(deltaS: number): void {
    this.flashLeftS = Math.max(0, this.flashLeftS - deltaS);
  }

  reset(): void {
    this.onReset();
  }

  /** Hồi đầy máu về trạng thái chờ; boss đã thua thì giữ nguyên thua. */
  restore(): void {
    if (this.defeated) return;
    this.health.restoreFull(0);
    this.flashLeftS = 0;
    this.vulnerable = false;
    this.body.x = this.home.x;
    this.body.y = this.home.y;
    this.sink();
  }
}
