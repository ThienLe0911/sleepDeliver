import type { Facing, Player } from '../player/player';
import { PLAYER_ID } from '../player/player';
import type { CombatTuning } from '../data_types/combat_tuning';
import type { FeedbackDirector } from './feedback_director';
import { bodyRect, HitResolver, type Hitbox, type Hurtbox } from './hit_resolver';
import type { TrainingDummy } from './training_dummy';

const HALF = 0.5;

/**
 * Một tick chiến đấu (F3a): hit-stop, bước Lam và hình nộm, phân xử va chạm, áp sát thương và
 * phản hồi (hit-stop, rung). Mô phỏng thuần; `MainScene` chỉ gọi `step` và vẽ.
 */
export class CombatWorld {
  /** Hệ số sát thương Lam nhận vào (Đêm Nhẹ 0,5, F3c). */
  damageTakenFactor = 1;
  private readonly resolver = new HitResolver();
  private readonly lastSwing = new Map<string, number>();

  constructor(
    private readonly player: Player,
    private readonly dummies: TrainingDummy[],
    private readonly combat: CombatTuning,
    private readonly feedback: FeedbackDirector,
  ) {}

  step(deltaS: number): void {
    const frozen = !this.feedback.step(deltaS);
    this.player.step(deltaS, frozen);
    if (frozen) return;
    for (const d of this.dummies) d.step(deltaS, this.player.body.x);

    const hitboxes: Hitbox[] = [];
    if (this.player.activeHitbox) hitboxes.push(this.player.activeHitbox);
    for (const d of this.dummies) if (d.hitbox) hitboxes.push(d.hitbox);
    const hurtboxes: Hurtbox[] = [];
    if (this.player.health && !this.player.health.isDead) {
      hurtboxes.push({ id: PLAYER_ID, faction: 'player', rect: bodyRect(this.player.body) });
    }
    for (const d of this.dummies) if (d.hurtbox) hurtboxes.push(d.hurtbox);

    for (const e of this.resolver.resolve(hitboxes, hurtboxes)) {
      const info = e.hitbox.info;
      const centerX = e.hitbox.rect.x + e.hitbox.rect.w * HALF;
      let lost = 0;
      if (e.hurtbox.id === PLAYER_ID) {
        const dir: Facing = this.player.body.x >= centerX ? 1 : -1;
        lost = this.player.takeHit(info, dir, this.damageTakenFactor);
      } else {
        const target = this.dummies.find((d) => d.id === e.hurtbox.id);
        if (target) lost = target.takeHit(info, target.body.x >= this.player.body.x ? 1 : -1);
      }
      if (lost > 0)
        this.feedback.onHit(info.hitStopS, info.shakeStrength, this.combat.shakeDurationS);
    }
    this.releaseEndedSwings(PLAYER_ID, this.player.activeHitbox);
    for (const d of this.dummies) this.releaseEndedSwings(d.id, d.hitbox);
  }

  /** Lần vung kết thúc (hitbox biến mất hoặc đổi sang lần vung khác): quên các mục tiêu đã trúng. */
  private releaseEndedSwings(owner: string, current: Hitbox | null): void {
    const previous = this.lastSwing.get(owner);
    const now = current?.info.swingId;
    if (previous !== undefined && previous !== now) this.resolver.endSwing(previous);
    if (now === undefined) this.lastSwing.delete(owner);
    else this.lastSwing.set(owner, now);
  }
}
