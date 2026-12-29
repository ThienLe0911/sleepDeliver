import type { PageRainPatternData } from '../data_types/boss_data';
import type { AttackExecutor, BossContext } from './boss_context';
import { BossHazard } from './boss_hazard';

/** Tỉ lệ vàng: rải đều mà không lặp, không cần ngẫu nhiên. */
const GOLDEN = 0.61803;
const HALF = 0.5;

/** Mưa Giấy (F34 FR4): trang treo trên cao báo chỗ rồi rơi thẳng; trang đầu mỗi ba trang nhắm Lam. */
export class PageRainExecutor implements AttackExecutor {
  finished = false;
  private made = 0;
  private untilNextS = 0;
  private readonly pages: { h: BossHazard; warnLeftS: number }[] = [];

  constructor(
    private readonly d: PageRainPatternData,
    private readonly ownerId: string,
  ) {}

  start(_ctx: BossContext): void {}

  step(deltaS: number, ctx: BossContext): void {
    if (this.finished) return;
    this.untilNextS -= deltaS;
    if (this.made < this.d.count && this.untilNextS <= 0) {
      this.untilNextS += this.d.gapS;
      this.drop(ctx);
    }
    for (const p of this.pages) {
      if (p.h.expired) continue;
      if (!p.h.active) {
        p.warnLeftS -= deltaS;
        if (p.warnLeftS <= 0) p.h.activate();
        continue;
      }
      p.h.body.y += this.d.fallPxS * deltaS;
      if (p.h.body.y >= ctx.groundY) p.h.expire();
    }
    this.finished = this.made >= this.d.count && this.pages.every((p) => p.h.expired);
  }

  abort(): void {
    for (const p of this.pages) p.h.expire();
    this.finished = true;
  }

  private drop(ctx: BossContext): void {
    const d = this.d;
    const aimed = this.made % (1 + 1 + 1) === 0;
    const off = aimed ? 0 : (((this.made * GOLDEN) % 1) - HALF) * d.spreadPx;
    const h = new BossHazard(`${this.ownerId}_page_${this.made}`, {
      body: { x: ctx.player.x + off, y: ctx.groundY - d.fromPx, w: d.widthPx, h: d.heightPx },
      ownerId: this.ownerId,
      damage: d.damage,
      knockbackPxS: d.knockbackPxS,
      hitStopS: d.hitStopS,
      shakeStrength: d.shakeStrength,
    });
    this.made += 1;
    this.pages.push({ h, warnLeftS: d.warnS });
    ctx.spawn(h);
  }
}
