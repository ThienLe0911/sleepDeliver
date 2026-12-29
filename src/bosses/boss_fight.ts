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
import type { LanternTrial } from './lantern_trial';
import type { TrainPoint, TrainSet } from './train_set';

export type FightState = 'waiting' | 'intro' | 'transition' | 'fighting' | 'defeated';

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
  /** Đèn lồng phải thắp để thắng (F31). */
  trial?: LanternTrial;
  floorUnderPlayer?(): number;
  /** Đoàn tàu của pha 2 (F7b); không có thì phòng không có pha tàu. */
  train?: TrainSet;
  /** Đặt Lam ở điểm cho trước (lên tàu, về toa sau khi rơi). */
  placePlayer?(p: TrainPoint): void;
  /** Lam rơi khỏi tàu: mất `damage` ô máu (Đêm Nhẹ, bất khả xâm phạm do người cài). */
  fallPlayer?(damage: number): void;
}

const HALF = 0.5;

/** Cho đòn của trùm chỉnh độ sâu mà không biết tới `Boss` (kiến trúc §8). */
function diveOf(boss: Boss): NonNullable<BossContext['dive']> {
  return {
    homeX: boss.home.x,
    get depth() {
      return boss.depth;
    },
    set depth(v) {
      boss.depth = v;
    },
  };
}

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
  private transitionLeftS = 0;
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
      ...(d.data.dives ? { dive: diveOf(d.boss) } : {}),
      player: { x: 0, y: 0, facing: 1, w: 0, h: 0, onFloor: true },
      clock: this.clock,
      groundY: d.groundY,
      train: null,
      ...(d.floorUnderPlayer ? { floorUnderPlayer: d.floorUnderPlayer } : {}),
      spawn: (h) => {
        this.hazards.push(h);
        d.world.addTarget(h);
      },
      clearHazards: () => this.clearHazards(),
    };
    this.runner.onPhaseChanged = (id) => {
      this.onPhaseChanged(id);
      d.trial?.wake(this.runner.phaseIndex);
      const phase = d.data.phases.find((p) => p.id === id);
      if (phase?.arena === 'train' && d.train) this.beginTransition(d.train);
    };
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
      case 'transition':
        this.transitionLeftS -= deltaS;
        if (this.transitionLeftS <= 0) this.endTransition();
        break;
      case 'fighting':
        this.clock.step(deltaS);
        this.runner.step(deltaS, this.ctx);
        this.sweepExpired();
        if (this.state === 'fighting') this.checkFall(player);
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
    if (this.state === 'transition') this.cancelTransition();
    this.ctx.train = null;
    this.d.train?.reset();
    this.d.trial?.reset();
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

  private beginTransition(train: TrainSet): void {
    this.state = 'transition';
    this.transitionLeftS = train.data.transitionLockS;
    this.clearHazards();
    this.sweepExpired();
    this.d.boss.vulnerable = false;
    this.d.lockInput(true);
    this.d.bus.emit('letterboxRequested', true);
    train.reset();
    this.ctx.train = train;
    const bp = train.bossPoint();
    this.d.boss.body.x = bp.x;
    this.d.boss.body.y = bp.y;
    this.d.placePlayer?.(train.entryPoint());
  }

  private endTransition(): void {
    this.d.bus.emit('letterboxRequested', false);
    this.d.lockInput(false);
    this.d.boss.vulnerable = true;
    this.state = 'fighting';
  }

  private cancelTransition(): void {
    this.d.bus.emit('letterboxRequested', false);
    this.d.lockInput(false);
  }

  private checkFall(player: PlayerView): void {
    const train = this.ctx.train;
    if (!train) return;
    const point = train.update(player);
    if (!point) return;
    this.d.placePlayer?.(point);
    this.d.fallPlayer?.(train.data.fallDamage);
  }

  private startFighting(): void {
    this.state = 'fighting';
    this.d.boss.vulnerable = true;
    this.clock.reset();
    this.runner.restart();
    this.d.trial?.wake(0);
    this.onFightingChanged(true);
  }

  private handleDefeated(): void {
    this.state = 'defeated';
    this.d.boss.defeated = true;
    this.d.boss.vulnerable = false;
    this.clock.frozen = true;
    this.sweepExpired();
    this.d.trial?.finish();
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
