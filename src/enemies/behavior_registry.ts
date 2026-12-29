import type { EnemyData } from '../data_types/enemy_data';
import { CrowBehavior, validateCrowParams, type CrowParams } from './behaviors/crow';
import { SwarmBehavior, validateSwarmParams, type SwarmParams } from './behaviors/ticket_swarm';
import {
  PassengerBehavior,
  validatePassengerParams,
  type PassengerParams,
} from './behaviors/passenger';
import { HaggleFishBehavior, validateFishParams, type FishParams } from './behaviors/haggle_fish';
import { LeafHatBehavior, validateHatParams, type HatParams } from './behaviors/leaf_hat';
import { OilMothBehavior, validateOilMothParams, type OilMothParams } from './behaviors/oil_moth';
import { RotStagBehavior, validateRotStagParams, type RotStagParams } from './behaviors/rot_stag';
import { validateYawnCapParams, YawnCapBehavior, type YawnCapParams } from './behaviors/yawn_cap';
import type { EnemyBehavior } from './enemy';
import type { Flock } from './flock';

/** Hành vi thử: đứng yên, không đánh (F4a FR4). */
class IdleBehavior implements EnemyBehavior {
  step(e: { attackHitbox: unknown }): void {
    e.attackHitbox = null;
  }
}

export interface BehaviorContext {
  /** Id của quái đang dựng. */
  id: string;
  flock?: Flock;
}

type BehaviorFactory = (data: EnemyData, ctx: BehaviorContext) => EnemyBehavior;

const FACTORIES: Record<string, BehaviorFactory> = {
  idle: () => new IdleBehavior(),
  ticket_swarm: (data) => {
    const errors = validateSwarmParams(data.params);
    if (errors.length > 0) throw new Error(`enemy '${data.id}': ${errors.join('; ')}`);
    return new SwarmBehavior(data.params as SwarmParams);
  },
  passenger: (data) => {
    const errors = validatePassengerParams(data.params);
    if (errors.length > 0) throw new Error(`enemy '${data.id}': ${errors.join('; ')}`);
    return new PassengerBehavior(data.params as PassengerParams);
  },
  crow: (data, ctx) => {
    const errors = validateCrowParams(data.params);
    if (errors.length > 0) throw new Error(`enemy '${data.id}': ${errors.join('; ')}`);
    return new CrowBehavior(ctx.id, data.params as CrowParams, ctx.flock);
  },
  yawn_cap: (data) => {
    const errors = validateYawnCapParams(data.params);
    if (errors.length > 0) throw new Error(`enemy '${data.id}': ${errors.join('; ')}`);
    return new YawnCapBehavior(data.params as YawnCapParams);
  },
  rot_stag: (data) => {
    const errors = validateRotStagParams(data.params);
    if (errors.length > 0) throw new Error(`enemy '${data.id}': ${errors.join('; ')}`);
    return new RotStagBehavior(data.params as RotStagParams);
  },
  haggle_fish: (data) => {
    const errors = validateFishParams(data.params);
    if (errors.length > 0) throw new Error(`enemy '${data.id}': ${errors.join('; ')}`);
    return new HaggleFishBehavior(data.params as FishParams);
  },
  leaf_hat: (data) => {
    const errors = validateHatParams(data.params);
    if (errors.length > 0) throw new Error(`enemy '${data.id}': ${errors.join('; ')}`);
    return new LeafHatBehavior(data.params as HatParams);
  },
  oil_moth: (data) => {
    const errors = validateOilMothParams(data.params);
    if (errors.length > 0) throw new Error(`enemy '${data.id}': ${errors.join('; ')}`);
    return new OilMothBehavior(data.params as OilMothParams);
  },
};

export const BEHAVIOR_NAMES = Object.keys(FACTORIES);

export function createBehavior(data: EnemyData, ctx: BehaviorContext): EnemyBehavior {
  const factory = FACTORIES[data.behavior];
  if (!factory) throw new Error(`enemy '${data.id}': behavior '${data.behavior}' chưa đăng ký`);
  return factory(data, ctx);
}
