import type { EnemyData } from '../data_types/enemy_data';
import type { EnemyBehavior } from './enemy';

/** Hành vi thử: đứng yên, không đánh (F4a FR4). */
class IdleBehavior implements EnemyBehavior {
  step(e: { attackHitbox: unknown }): void {
    e.attackHitbox = null;
  }
}

type BehaviorFactory = (data: EnemyData) => EnemyBehavior;

const FACTORIES: Record<string, BehaviorFactory> = {
  idle: () => new IdleBehavior(),
};

export const BEHAVIOR_NAMES = Object.keys(FACTORIES);

export function createBehavior(data: EnemyData): EnemyBehavior {
  const factory = FACTORIES[data.behavior];
  if (!factory) throw new Error(`enemy '${data.id}': behavior '${data.behavior}' chưa đăng ký`);
  return factory(data);
}
