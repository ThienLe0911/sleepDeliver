import type { PlayerView } from '../../combat/combat_target';
import type { Enemy, EnemyBehavior, Influence } from '../enemy';
import { checkParams } from './params';

const YAWN_PARAMS = [
  'wakeRangePx',
  'inhaleS',
  'cloudRadiusPx',
  'cloudLiftPx',
  'growS',
  'cloudS',
  'cooldownS',
] as const;
export type YawnCapParams = Record<(typeof YAWN_PARAMS)[number], number>;
export const validateYawnCapParams = (p: Record<string, number>): string[] =>
  checkParams(p, YAWN_PARAMS, ['cloudLiftPx']);

type Phase = 'nod' | 'inhale' | 'yawn' | 'recover';

/** Nấm Ngáp (F30 FR4): Lam tới gần thì hít vào rồi ngáp ra một đám bào tử buồn ngủ. */
export class YawnCapBehavior implements EnemyBehavior {
  private phase: Phase = 'nod';
  private phaseS = 0;
  private cloud: { x: number; y: number; radiusPx: number } | null = null;

  constructor(private readonly p: YawnCapParams) {}

  get phaseName(): Phase {
    return this.phase;
  }

  /** Bao lâu trong pha hiện tại (để vẽ). */
  get phaseElapsedS(): number {
    return this.phaseS;
  }

  get influence(): Influence | null {
    return this.cloud ? { cloud: this.cloud } : null;
  }

  reset(): void {
    this.go('nod');
    this.cloud = null;
  }

  onStaggered(): void {
    this.go('recover');
    this.cloud = null;
  }

  onDozing(): void {
    this.cloud = null;
  }

  step(e: Enemy, deltaS: number, player: PlayerView | undefined): void {
    this.phaseS += deltaS;
    switch (this.phase) {
      case 'nod': {
        if (!player) return;
        e.facing = player.x < e.body.x ? -1 : 1;
        const near = Math.hypot(player.x - e.body.x, player.y - e.body.y) <= this.p.wakeRangePx;
        if (near) this.go('inhale');
        return;
      }
      case 'inhale':
        if (this.phaseS >= this.p.inhaleS) this.go('yawn');
        return;
      case 'yawn':
        this.cloud = {
          x: e.body.x,
          y: e.body.y - this.p.cloudLiftPx,
          radiusPx: this.p.cloudRadiusPx * Math.min(1, this.phaseS / this.p.growS),
        };
        if (this.phaseS < this.p.cloudS) return;
        this.cloud = null;
        this.go('recover');
        return;
      case 'recover':
        if (this.phaseS >= this.p.cooldownS) this.go('nod');
    }
  }

  private go(next: Phase): void {
    this.phase = next;
    this.phaseS = 0;
  }
}
