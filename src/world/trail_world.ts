import { newSwingId } from '../combat/attack_info';
import type { Solid, SolidWorld } from '../core/physics/solid_world';
import type { RoomTrailData, SpringData, ThornData, WaterData } from '../data_types/room_trail';
import type { TrailTuning } from '../data_types/trail_tuning';
import type { Player } from '../player/player';

const HALF = 0.5;
const STAND_EPSILON = 1;
const FULL_TURN = Math.PI + Math.PI;
const IMMOBILE_STATES: readonly string[] = ['dead', 'sit_bench', 'dozing_bench'];

export interface MoverView {
  rect: Solid;
}

export type CrumbleState = 'idle' | 'shaking' | 'gone';

export interface CrumbleView {
  rect: Solid;
  state: CrumbleState;
  /** Thời gian đã ở trạng thái hiện tại. */
  elapsedS: number;
}

export interface SpringView {
  data: SpringData;
  /** Thời gian từ lần nảy gần nhất. */
  sinceS: number;
}

export type HazardKind = 'pit' | 'thorn' | 'water';

/** Kỹ năng cho phép đứng trên nước (F35, ADR 016). */
export const PAPER_BOAT_ABILITY = 'ability_paper_boat';
/** Chỉ cần mặt trên đỡ chân: bệ nước mỏng, phía dưới là nước. */
const WATER_DECK_PX = 12;

/**
 * Vật cản dọc đường (F23, ADR 013): đảo trôi, bệ mục, nấm nảy, hố và gai. Mô phỏng thuần.
 * `before` chạy trước Lam trong tick (bệ chở Lam đi), `after` chạy sau (phân xử va chạm).
 */
export class TrailWorld {
  readonly movers: MoverView[];
  readonly crumbles: CrumbleView[];
  readonly springs: SpringView[];
  readonly thorns: readonly ThornData[];
  readonly waters: readonly WaterData[];
  /** Lam đang đứng trên mặt nước nào; null khi không. */
  surfing: WaterData | null = null;
  /** Chỗ đứng an toàn gần nhất: rơi hố hoặc chạm gai thì về đây. */
  safe: { x: number; y: number };
  /** Hệ số sát thương nhận vào (Đêm Nhẹ). */
  damageFactor: () => number = () => 1;
  /** Trả true thì lần này không mất tim (bùa Vỏ Cây, F26). */
  ward: (kind: HazardKind) => boolean = () => false;
  onHazard: (kind: HazardKind, at: { x: number; y: number }) => void = () => {};
  onSpring: (spring: SpringData) => void = () => {};
  onCrumble: (rect: Solid) => void = () => {};
  private timeS: number;
  private wasDead = false;
  /** Bệ không dùng làm chỗ an toàn vì chúng có thể đi hoặc mất. */
  private readonly unstable = new Set<Solid>();
  /** Bệ nước, chỉ có khi đã nhận Ghe Giấy. */
  private readonly decks = new Map<Solid, WaterData>();

  constructor(
    private readonly data: RoomTrailData,
    private readonly world: SolidWorld,
    private readonly tuning: TrailTuning,
    private readonly roomHeightPx: number,
    private readonly player: Player,
    startS = 0,
  ) {
    this.timeS = startS;
    const h = tuning.platformThicknessPx;
    this.movers = data.movers.map((m, i) => {
      const at = this.moverAt(i);
      return { rect: { x: at.x, y: at.y, w: m.w, h, oneWay: true } };
    });
    this.crumbles = data.crumbles.map((c) => ({
      rect: { x: c.x, y: c.y, w: c.w, h, oneWay: true },
      state: 'idle',
      elapsedS: 0,
    }));
    this.springs = data.springs.map((s) => ({ data: s, sinceS: Number.POSITIVE_INFINITY }));
    this.thorns = data.thorns;
    this.waters = data.waters;
    for (const v of [...this.movers, ...this.crumbles]) {
      this.unstable.add(v.rect);
      world.solids.push(v.rect);
    }
    this.safe = { x: player.body.x, y: player.body.y };
    this.openWater();
  }

  before(deltaS: number): void {
    this.timeS += deltaS;
    this.openWater();
    this.movers.forEach((m, i) => this.moveMover(m.rect, this.moverAt(i)));
    for (const c of this.crumbles) this.stepCrumble(c, deltaS);
    for (const s of this.springs) s.sinceS += deltaS;
  }

  after(): void {
    const p = this.player;
    const dead = p.health?.isDead === true;
    if (this.wasDead && !dead) this.safe = { x: p.body.x, y: p.body.y };
    this.wasDead = dead;
    if (IMMOBILE_STATES.includes(p.stateName)) return;
    const support = p.onFloor ? this.world.supportOf(p.body) : null;
    this.surfing = (support && this.decks.get(support)) ?? null;
    // Rời mặt nước thì giữ đà tới khi chạm đất (F35 FR2).
    if (support !== null) p.surfFactor = this.surfing ? this.tuning.surfPace : 1;
    const crumble = this.crumbles.find((c) => c.rect === support);
    if (crumble?.state === 'idle') {
      crumble.state = 'shaking';
      crumble.elapsedS = 0;
      this.onCrumble(crumble.rect);
    }
    if (support !== null) this.rememberSafe(support);
    const spring = this.touchedSpring();
    if (spring) {
      spring.sinceS = 0;
      p.launch(this.tuning.springApexPx);
      this.onSpring(spring.data);
      return;
    }
    const kind = this.hazardAt();
    if (kind !== null) this.punish(kind);
  }

  /** Có Ghe Giấy thì mặt nước thành sàn, kể cả khi vừa nhận giữa phòng (F35 BR2). */
  private openWater(): void {
    if (this.decks.size > 0 || this.waters.length === 0) return;
    if (!this.player.abilityProvider(PAPER_BOAT_ABILITY)) return;
    for (const w of this.waters) {
      const deck: Solid = { x: w.x, y: w.y, w: w.w, h: WATER_DECK_PX, oneWay: true };
      this.decks.set(deck, w);
      this.unstable.add(deck);
      this.world.solids.push(deck);
    }
    const sunk = this.waterOver(0);
    if (sunk) this.player.body.y = sunk.y;
  }

  /** Mặt nước mà chân Lam đã chìm quá `depthPx`. */
  private waterOver(depthPx: number): WaterData | null {
    const b = this.player.body;
    return (
      this.waters.find((w) => b.x >= w.x && b.x <= w.x + w.w && b.y > w.y + depthPx) ?? null
    );
  }

  private moverAt(i: number): { x: number; y: number } {
    const m = this.data.movers[i]!;
    const u = HALF - HALF * Math.cos((this.timeS / m.periodS + m.phase) * FULL_TURN);
    return { x: m.from.x + (m.to.x - m.from.x) * u, y: m.from.y + (m.to.y - m.from.y) * u };
  }

  private moveMover(rect: Solid, to: { x: number; y: number }): void {
    const p = this.player;
    const b = p.body;
    const riding = p.onFloor && this.standsOn(rect);
    const wasAbove = b.y <= rect.y + STAND_EPSILON;
    const dx = to.x - rect.x;
    rect.x = to.x;
    rect.y = to.y;
    if (riding) {
      this.world.moveX(b, dx);
      b.y = rect.y;
    } else if (wasAbove && p.vy >= 0 && b.y > rect.y && this.overlapsX(rect)) {
      // Bệ đi lên bắt kịp chân đang rơi: đỡ lấy, không để lọt qua.
      b.y = rect.y;
    }
  }

  private overlapsX(r: Solid): boolean {
    const b = this.player.body;
    return b.x - b.w * HALF < r.x + r.w && b.x + b.w * HALF > r.x;
  }

  private standsOn(r: Solid): boolean {
    return Math.abs(this.player.body.y - r.y) <= STAND_EPSILON && this.overlapsX(r);
  }

  private stepCrumble(c: CrumbleView, deltaS: number): void {
    if (c.state === 'idle') return;
    c.elapsedS += deltaS;
    if (c.state === 'shaking' && c.elapsedS >= this.tuning.crumbleShakeS) {
      c.state = 'gone';
      c.elapsedS = 0;
      const i = this.world.solids.indexOf(c.rect);
      if (i >= 0) this.world.solids.splice(i, 1);
    } else if (c.state === 'gone' && c.elapsedS >= this.tuning.crumbleGoneS) {
      c.state = 'idle';
      c.elapsedS = 0;
      this.world.solids.push(c.rect);
    }
  }

  private touchedSpring(): SpringView | null {
    const p = this.player;
    if (p.vy < 0) return null;
    const t = this.tuning;
    return (
      this.springs.find(
        ({ data: s }) =>
          Math.abs(p.body.x - s.x) <= t.springHalfWidthPx &&
          p.body.y >= s.y - t.springCapHeightPx &&
          p.body.y <= s.y + STAND_EPSILON,
      ) ?? null
    );
  }

  private rememberSafe(support: Solid): void {
    const t = this.tuning;
    const b = this.player.body;
    if (this.unstable.has(support)) return;
    const edge = Math.min(t.safeEdgePx, support.w * HALF);
    const x = Math.min(support.x + support.w - edge, Math.max(support.x + edge, b.x));
    const nearThorn = this.thorns.some(
      ({ rect: r }) =>
        x > r.x - t.safeThornPx &&
        x < r.x + r.w + t.safeThornPx &&
        support.y > r.y - b.h &&
        support.y < r.y + r.h + b.h,
    );
    if (!nearThorn) this.safe = { x, y: support.y };
  }

  private hazardAt(): HazardKind | null {
    const b = this.player.body;
    if (this.waterOver(this.tuning.waterSinkPx)) return 'water';
    if (b.y > this.roomHeightPx) return 'pit';
    const tooDeep = b.y > this.safe.y + this.tuning.fallLimitPx;
    if (tooDeep && !this.data.softFall && !this.player.onFloor) return 'pit';
    const inset = this.tuning.hazardInsetPx;
    const half = b.w * HALF - inset;
    const hit = this.thorns.some(
      ({ rect: r }) =>
        b.x - half < r.x + r.w &&
        b.x + half > r.x &&
        b.y > r.y + inset &&
        b.y - b.h + inset < r.y + r.h,
    );
    return hit ? 'thorn' : null;
  }

  private punish(kind: HazardKind): void {
    const p = this.player;
    const at = { x: p.body.x, y: p.body.y };
    const hit = !this.ward(kind);
    if (hit)
      p.takeHit(
        {
          damage: this.tuning.hazardDamage,
          knockbackPxS: 0,
          hitStopS: 0,
          shakeStrength: 0,
          parryable: false,
          grantsOil: false,
          ownerId: kind,
          faction: 'enemy',
          swingId: newSwingId(),
        },
        1,
        this.damageFactor(),
      );
    p.body.x = this.safe.x;
    p.body.y = this.safe.y;
    p.vx = 0;
    p.vy = 0;
    p.surfFactor = 1;
    this.onHazard(kind, at);
  }
}
