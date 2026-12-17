import type { ObstacleWavePatternData } from '../data_types/boss_data';
import type { AttackExecutor, BossContext } from './boss_context';
import { BossHazard } from './boss_hazard';

const HALF = 0.5;

interface Moving {
  hazard: BossHazard;
}

/**
 * Đợt chướng ngại trên đoàn tàu (F7b FR4): cột tín hiệu (nhảy qua) và gầm cầu (đừng nhảy) lao từ
 * phía boss về phía Lam. Mỗi chướng ngại luôn gây hại, ra khỏi đuôi tàu thì hết hạn.
 */
export class ObstacleWaveExecutor implements AttackExecutor {
  finished = false;
  private elapsedS = 0;
  private spawned = 0;
  private nextAtS = 0;
  private readonly moving: Moving[] = [];
  private idCounter = 0;

  constructor(
    private readonly data: ObstacleWavePatternData,
    private readonly ownerId: string,
  ) {
    this.nextAtS = data.waves[0]?.delayS ?? 0;
  }

  start(_ctx: BossContext): void {}

  step(deltaS: number, ctx: BossContext): void {
    if (this.finished) return;
    const train = ctx.train;
    if (!train) {
      this.finished = true;
      return;
    }
    this.elapsedS += deltaS;
    while (this.spawned < this.data.waves.length && this.elapsedS >= this.nextAtS) {
      this.spawn(ctx, this.data.waves[this.spawned]!.kind);
      this.spawned += 1;
      const next = this.data.waves[this.spawned];
      if (next) this.nextAtS += next.delayS;
    }
    for (const m of this.moving) {
      if (m.hazard.expired) continue;
      m.hazard.body.x -= this.data.speedPxS * deltaS;
      if (m.hazard.body.x + m.hazard.body.w * HALF < train.leftX) m.hazard.expire();
    }
    if (this.spawned >= this.data.waves.length && this.moving.every((m) => m.hazard.expired)) {
      this.finished = true;
    }
  }

  abort(_ctx: BossContext): void {
    for (const m of this.moving) m.hazard.expire();
    this.finished = true;
  }

  private spawn(ctx: BossContext, kind: 'pole' | 'bridge'): void {
    const train = ctx.train!;
    const shape = train.data.obstacles[kind];
    const hazard = new BossHazard(`${this.ownerId}_${kind}_${this.idCounter++}`, {
      body: {
        x: ctx.boss.x - (ctx.boss.w + shape.widthPx) * HALF,
        y: train.data.floorY - shape.bottomAboveFloorPx,
        w: shape.widthPx,
        h: shape.heightPx,
      },
      ownerId: this.ownerId,
      damage: this.data.damage,
      knockbackPxS: this.data.knockbackPxS,
      hitStopS: this.data.hitStopS,
      shakeStrength: this.data.shakeStrength,
    });
    hazard.activate();
    this.moving.push({ hazard });
    ctx.spawn(hazard);
  }
}
