import type { RingPatternData } from '../data_types/boss_data';
import type { AttackExecutor, BossContext } from './boss_context';
import { BossHazard } from './boss_hazard';

const DIAMETER_FACTOR = 2;

interface Ring {
  hazard: BossHazard;
  createdTick: number;
  activeLeftS: number;
}

/**
 * Đòn đục vé (F7a FR4): mỗi nhịp kim giây boss đục một vòng ở chỗ Lam đang đứng (khóa x); vòng
 * gây sát thương đúng nhịp thứ `telegraphTicks` sau khi tạo, trong `activeS`.
 */
export class TicketPunchRingExecutor implements AttackExecutor {
  finished = false;
  private started = false;
  private spawned = 0;
  private readonly rings: Ring[] = [];
  private idCounter = 0;

  constructor(
    private readonly data: RingPatternData,
    private readonly ownerId: string,
  ) {}

  start(_ctx: BossContext): void {
    this.started = true;
  }

  step(deltaS: number, ctx: BossContext): void {
    if (!this.started || this.finished) return;
    const clock = ctx.clock;
    if (clock.justTicked) {
      if (this.spawned < this.data.ringCount) this.spawnRing(ctx);
      for (const r of this.rings) {
        if (
          !r.hazard.expired &&
          !r.hazard.active &&
          clock.tickIndex - r.createdTick >= this.data.telegraphTicks
        ) {
          r.hazard.activate();
          r.activeLeftS = this.data.activeS;
        }
      }
    }
    for (const r of this.rings) {
      if (!r.hazard.active) continue;
      r.activeLeftS -= deltaS;
      if (r.activeLeftS <= 0) r.hazard.expire();
    }
    if (this.spawned >= this.data.ringCount && this.rings.every((r) => r.hazard.expired)) {
      this.finished = true;
    }
  }

  abort(_ctx: BossContext): void {
    for (const r of this.rings) r.hazard.expire();
    this.finished = true;
  }

  private spawnRing(ctx: BossContext): void {
    const d = this.data;
    const hazard = new BossHazard(`${this.ownerId}_ring_${this.idCounter++}`, {
      body: {
        x: ctx.player.x,
        y: ctx.floorUnderPlayer?.() ?? ctx.groundY,
        w: d.ringRadiusPx * DIAMETER_FACTOR,
        h: d.ringHeightPx,
      },
      ownerId: this.ownerId,
      damage: d.damage,
      knockbackPxS: d.knockbackPxS,
      hitStopS: d.hitStopS,
      shakeStrength: d.shakeStrength,
    });
    this.rings.push({ hazard, createdTick: ctx.clock.tickIndex, activeLeftS: 0 });
    this.spawned += 1;
    ctx.spawn(hazard);
  }
}
