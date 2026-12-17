import type { EventBus } from '../autoload/event_bus';
import type { CinematicDirector, CameraPose } from '../camera/cinematic_director';
import type { CombatTarget, PlayerView } from '../combat/combat_target';
import type { Rect } from '../core/physics/solid_world';
import type { BossData } from '../data_types/boss_data';
import type { ShotData } from '../data_types/cinematic_shots';
import type { Boss } from './boss';
import { BossClock } from './boss_clock';
import type { BossContext } from './boss_context';
import type { BossHazard } from './boss_hazard';
import { BossRunner } from './boss_runner';

export type FightState = 'waiting' | 'intro' | 'fighting' | 'defeated';

export interface FightDeps {
  data: BossData;
  boss: Boss;
  shot: ShotData;
  director: CinematicDirector;
  bus: EventBus;
  world: { addTarget(t: CombatTarget): void; removeTarget(t: CombatTarget): void };
  lockInput(on: boolean): void;
  /** Vùng Lam bước vào thì trận bắt đầu. */
  trigger: Rect;
  groundY: number;
}

const HALF = 0.5;

/**
 * Điều phối một trận boss (F7a FR8): chờ → cú máy giới thiệu → đánh → thua. Mô phỏng thuần;
 * `MainScene` chỉ gọi `step` mỗi tick và vẽ.
 */
export class BossFight {
  state: FightState = 'waiting';
  readonly clock: BossClock;
  readonly runner: BossRunner;
  /** Các vật nguy hiểm đang sống (để vẽ). */
  readonly hazards: BossHazard[] = [];
  /** Bật/tắt nhạc căng và HUD boss khi vào/ra trận. */
  onFightingChanged: (on: boolean) => void = () => {};
  onPhaseChanged: (phaseId: string) => void = () => {};
  onDefeated: () => void = () => {};
  private introPlayed = false;
  private readonly ctx: BossContext;
  private readonly lastPlayer: { view: PlayerView | null } = { view: null };

  get boss(): Boss {
    return this.d.boss;
  }

  constructor(private readonly d: FightDeps) {
    this.clock = new BossClock(d.data.secondS);
    this.runner = new BossRunner(d.data, d.boss);
    this.ctx = {
      boss: d.boss.body,
      player: { x: 0, y: 0, facing: 1, w: 0, h: 0, onFloor: true },
      clock: this.clock,
      groundY: d.groundY,
      spawn: (h) => {
        this.hazards.push(h);
        d.world.addTarget(h);
      },
      clearHazards: () => this.clearHazards(),
    };
    this.runner.onPhaseChanged = (id) => this.onPhaseChanged(id);
    this.runner.onDefeated = () => this.handleDefeated();
    d.boss.onReset = () => this.reset();
  }

  /** Góc nhìn do cú máy đặt; null nếu không có (camera bám Lam). */
  cameraPose(): CameraPose | null {
    return this.d.director.pose();
  }

  step(deltaS: number, player: PlayerView): void {
    Object.assign(this.ctx.player, player);
    this.d.boss.step(deltaS);
    switch (this.state) {
      case 'waiting':
        if (this.insideTrigger(player)) this.begin();
        break;
      case 'intro':
        this.d.director.step(deltaS);
        if (this.d.director.finished) this.endIntro();
        break;
      case 'fighting':
        this.clock.step(deltaS);
        this.runner.step(deltaS, this.ctx);
        this.sweepExpired();
        break;
      case 'defeated':
        break;
    }
  }

  /** Lam hồi sinh: dọn mọi thứ, boss đầy máu, về chờ (cú máy không phát lại, Q6). */
  reset(): void {
    if (this.state === 'defeated') return;
    const wasFighting = this.state === 'fighting';
    if (this.state === 'intro') this.cancelIntro();
    this.clearHazards();
    this.sweepExpired();
    this.d.boss.restore();
    this.runner.restart();
    this.clock.reset();
    this.state = 'waiting';
    if (wasFighting) this.onFightingChanged(false);
  }

  private insideTrigger(p: PlayerView): boolean {
    const t = this.d.trigger;
    return p.x >= t.x && p.x <= t.x + t.w && p.y >= t.y && p.y <= t.y + t.h;
  }

  private begin(): void {
    if (this.introPlayed) {
      this.startFighting();
      return;
    }
    this.introPlayed = true;
    this.state = 'intro';
    const b = this.d.boss.body;
    this.d.lockInput(true);
    this.d.bus.emit('letterboxRequested', true);
    this.d.bus.emit('cinematicRequested', this.d.data.introShot);
    this.d.director.start(this.d.shot, { x: b.x, y: b.y - b.h * HALF });
  }

  private endIntro(): void {
    this.d.director.stop();
    this.d.bus.emit('letterboxRequested', false);
    this.d.lockInput(false);
    this.startFighting();
  }

  private cancelIntro(): void {
    this.d.director.stop();
    this.d.bus.emit('letterboxRequested', false);
    this.d.lockInput(false);
    this.introPlayed = false;
  }

  private startFighting(): void {
    this.state = 'fighting';
    this.d.boss.vulnerable = true;
    this.clock.reset();
    this.runner.restart();
    this.onFightingChanged(true);
  }

  private handleDefeated(): void {
    this.state = 'defeated';
    this.d.boss.defeated = true;
    this.d.boss.vulnerable = false;
    this.clock.frozen = true;
    this.sweepExpired();
    this.onFightingChanged(false);
    this.onDefeated();
  }

  private clearHazards(): void {
    for (const h of this.hazards) h.expire();
  }

  private sweepExpired(): void {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i]!;
      if (!h.expired) continue;
      this.d.world.removeTarget(h);
      this.hazards.splice(i, 1);
    }
  }
}
