import type { Player } from '../player/player';
import { PLAYER_ID } from '../player/player';
import type { CombatTuning } from '../data_types/combat_tuning';
import type { FeedbackDirector } from './feedback_director';
import { bodyRect, HitResolver, type Hitbox, type Hurtbox } from './hit_resolver';
import type { CombatTarget, PlayerView } from './combat_target';

const HALF = 0.5;
const SHAKING_STATES: ReadonlySet<string> = new Set([
  'attack_1',
  'attack_2',
  'attack_3',
  'guard',
  'parry_success',
  'lantern_cast',
  'mist_step',
  'hurt',
]);

/** Thành phần thêm đòn cho Lam ngoài lần vung chính (F26, ADR 014). */
export interface CombatExtra {
  step(deltaS: number): void;
  hitboxes(): Hitbox[];
}

/**
 * Một tick chiến đấu (F3a): hit-stop, bước Lam và hình nộm, phân xử va chạm, áp sát thương và
 * phản hồi (hit-stop, rung). Mô phỏng thuần; `MainScene` chỉ gọi `step` và vẽ.
 */
export class CombatWorld {
  /** Hệ số sát thương Lam nhận vào (Đêm Nhẹ 0,5, F3c). */
  damageTakenFactor = 1;
  extra: CombatExtra | null = null;
  /** Bùa làm thứ bám người không bám được (F30 FR7). */
  warded: () => boolean = () => false;
  /** Lam hồi sinh: mọi mục tiêu hồi lại (khu còn Mất ngủ, kiến trúc §7). */
  resetTargets(): void {
    for (const d of this.dummies) d.reset();
  }

  private playerView(): PlayerView {
    const p = this.player;
    return {
      x: p.body.x,
      y: p.body.y,
      facing: p.facing,
      w: p.body.w,
      h: p.body.h,
      onFloor: p.onFloor,
      shaking: this.warded() || SHAKING_STATES.has(p.stateName),
    };
  }

  /** Thêm mục tiêu lúc chạy (vật nguy hiểm của boss, F7a). */
  addTarget(t: CombatTarget): void {
    this.dummies.push(t);
  }

  removeTarget(t: CombatTarget): void {
    const i = this.dummies.indexOf(t);
    if (i >= 0) this.dummies.splice(i, 1);
    this.lastSwing.delete(t.id);
  }

  /** Bật/tắt Đêm Nhẹ: đặt hệ số sát thương nhận vào theo data (F3c AC4). */
  setGentleNight(on: boolean): void {
    this.damageTakenFactor = on ? this.combat.gentleNightDamageFactor : 1;
  }

  /** Gọi khi Lam parry thành công (`MainScene` phát `parrySucceeded`). */
  onParried: (attacker: CombatTarget) => void = () => {};
  /** Đòn của Lam trúng một mục tiêu (F12 phát tiếng trúng đòn). */
  onTargetHit: () => void = () => {};
  private readonly resolver = new HitResolver();
  private readonly lastSwing = new Map<string, number>();

  constructor(
    private readonly player: Player,
    private readonly dummies: CombatTarget[],
    private readonly combat: CombatTuning,
    private readonly feedback: FeedbackDirector,
  ) {
    this.player.onRespawned = () => this.resetTargets();
  }

  step(deltaS: number): void {
    const frozen = !this.feedback.step(deltaS);
    this.player.step(deltaS, frozen);
    if (frozen) return;
    this.extra?.step(deltaS);
    const view = this.playerView();
    for (const d of this.dummies) d.step(deltaS, this.player.body.x, view);

    const hitboxes: Hitbox[] = [];
    if (this.player.activeHitbox) hitboxes.push(this.player.activeHitbox);
    hitboxes.push(...(this.extra?.hitboxes() ?? []));
    for (const d of this.dummies) if (d.hitbox) hitboxes.push(d.hitbox);
    const hurtboxes: Hurtbox[] = [];
    if (this.player.health && !this.player.health.isDead) {
      hurtboxes.push({ id: PLAYER_ID, faction: 'player', rect: bodyRect(this.player.body) });
    }
    for (const d of this.dummies) if (d.hurtbox) hurtboxes.push(d.hurtbox);

    for (const e of this.resolver.resolve(hitboxes, hurtboxes)) {
      const info = e.hitbox.info;
      const centerX = e.hitbox.rect.x + e.hitbox.rect.w * HALF;
      if (e.hurtbox.id === PLAYER_ID) {
        // Trước/sau tính theo vị trí kẻ đánh (thân), không theo tâm hitbox vì hitbox có thể vươn qua Lam.
        const attacker = this.dummies.find((d) => d.id === info.ownerId);
        const sourceX = attacker ? attacker.body.x : centerX;
        const res = this.player.resolveHit(info, sourceX, this.damageTakenFactor);
        if (res.kind === 'parried') {
          attacker?.stagger();
          if (attacker) this.onParried(attacker);
          const g = this.combat.guard;
          this.feedback.onHit(g.parryHitStopS, g.parryShakeStrength, this.combat.shakeDurationS);
        } else if (res.lost > 0) {
          this.feedback.onHit(info.hitStopS, info.shakeStrength, this.combat.shakeDurationS);
        }
      } else {
        const target = this.dummies.find((d) => d.id === e.hurtbox.id);
        const lost = target
          ? target.takeHit(info, target.body.x >= this.player.body.x ? 1 : -1)
          : 0;
        if (lost > 0) {
          this.player.lungeStopped = true;
          this.onTargetHit();
          if (info.grantsOil) this.player.oil?.gain(this.combat.lantern.oilGainPerHit);
          this.feedback.onHit(info.hitStopS, info.shakeStrength, this.combat.shakeDurationS);
        }
      }
    }
    this.separatePlayerFromTargets();
    this.releaseEndedSwings(PLAYER_ID, this.player.activeHitbox);
    for (const d of this.dummies) this.releaseEndedSwings(d.id, d.hitbox);
  }

  /**
   * Quái chặn Lam (F3e FR1): thân chồng nhau thì đẩy Lam ra phía chồng ít hơn, qua `SolidWorld`
   * để không xuyên tường; phần tường chặn thì quái nhường lại.
   */
  private separatePlayerFromTargets(): void {
    const p = this.player;
    for (const t of this.dummies) {
      if (!t.blocksPlayer) continue;
      const a = bodyRect(p.body);
      const b = bodyRect(t.body);
      const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (overlapX <= 0 || overlapY <= 0) continue;
      const dir = a.x + a.w * HALF < b.x + b.w * HALF ? -1 : 1;
      const before = p.body.x;
      p.world.moveX(p.body, dir * overlapX);
      const rest = dir * overlapX - (p.body.x - before);
      t.body.x -= rest;
    }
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
