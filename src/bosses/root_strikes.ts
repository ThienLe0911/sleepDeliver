import type { RootCombPatternData, RootWavePatternData } from '../data_types/boss_data';
import type { AttackExecutor, BossContext } from './boss_context';
import { BossHazard } from './boss_hazard';

const EPSILON = 1e-9;

interface Strike {
  hazard: BossHazard;
  /** Chờ bao lâu sau nhịp trồi thì cột này trồi. */
  delayS: number;
  activeLeftS: number;
}

/** Phần chung: hiện vết nứt, chờ đủ nhịp, trồi rồi rút. */
abstract class RootStrikes implements AttackExecutor {
  finished = false;
  protected strikes: Strike[] = [];
  private planted = false;
  private bornTick = 0;
  private sinceRiseS = -1;
  private ids = 0;

  constructor(
    private readonly d: RootWavePatternData | RootCombPatternData,
    private readonly ownerId: string,
  ) {}

  start(_ctx: BossContext): void {}

  step(deltaS: number, ctx: BossContext): void {
    if (this.finished) return;
    if (!this.planted) {
      // Nứt đúng nhịp thì lời báo trước luôn trọn nhịp.
      if (ctx.clock.justTicked) this.plant(ctx);
      return;
    }
    if (this.sinceRiseS < 0) {
      const due = ctx.clock.tickIndex - this.bornTick >= this.d.telegraphTicks;
      if (!(ctx.clock.justTicked && due)) return;
      this.sinceRiseS = 0;
    } else this.sinceRiseS += deltaS;
    for (const s of this.strikes) {
      const h = s.hazard;
      if (h.expired) continue;
      if (h.active) {
        s.activeLeftS -= deltaS;
        if (s.activeLeftS <= 0) h.expire();
      } else if (this.sinceRiseS + EPSILON >= s.delayS) h.activate();
    }
    if (!this.strikes.every((s) => s.hazard.expired)) return;
    if (this.hasMore()) this.planted = false;
    else this.finished = true;
  }

  abort(): void {
    for (const s of this.strikes) s.hazard.expire();
    this.finished = true;
  }

  protected abstract layout(ctx: BossContext): { x: number; delayS: number }[];
  protected abstract hasMore(): boolean;

  private plant(ctx: BossContext): void {
    const d = this.d;
    this.planted = true;
    this.bornTick = ctx.clock.tickIndex;
    this.sinceRiseS = -1;
    this.strikes = this.layout(ctx).map(({ x, delayS }) => {
      const hazard = new BossHazard(`${this.ownerId}_root_${this.ids++}`, {
        body: { x, y: ctx.groundY, w: d.widthPx, h: d.heightPx },
        ownerId: this.ownerId,
        damage: d.damage,
        knockbackPxS: d.knockbackPxS,
        hitStopS: d.hitStopS,
        shakeStrength: d.shakeStrength,
      });
      ctx.spawn(hazard);
      return { hazard, delayS, activeLeftS: d.activeS };
    });
  }
}

/** Sóng Rễ (F31 FR4). */
export class RootWaveExecutor extends RootStrikes {
  constructor(
    private readonly wave: RootWavePatternData,
    ownerId: string,
  ) {
    super(wave, ownerId);
  }

  protected layout(ctx: BossContext): { x: number; delayS: number }[] {
    const w = this.wave;
    return Array.from({ length: w.count }, (_, i) => {
      const off = w.startPx + i * w.pitchPx;
      return [-1, 1].map((side) => ({ x: ctx.boss.x + side * off, delayS: i * w.staggerS }));
    }).flat();
  }

  protected hasMore(): boolean {
    return false;
  }
}

/** Răng Lược (F31 FR4): lượt chẵn, lượt lẻ, xen kẽ. */
export class RootCombExecutor extends RootStrikes {
  private round = 0;

  constructor(
    private readonly comb: RootCombPatternData,
    ownerId: string,
  ) {
    super(comb, ownerId);
  }

  protected layout(ctx: BossContext): { x: number; delayS: number }[] {
    const c = this.comb;
    const stride = c.pitchPx + c.pitchPx;
    const from = ctx.boss.x - c.halfSpanPx + (this.round % (1 + 1)) * c.pitchPx;
    const out: { x: number; delayS: number }[] = [];
    for (let x = from; x <= ctx.boss.x + c.halfSpanPx; x += stride) out.push({ x, delayS: 0 });
    this.round += 1;
    return out;
  }

  protected hasMore(): boolean {
    return this.round < this.comb.rounds;
  }
}
