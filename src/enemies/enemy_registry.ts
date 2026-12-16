import crowJson from '../../data/enemies/crow.json';
import idleTestJson from '../../data/enemies/idle_test.json';
import { loadEnemyData, type EnemyData } from '../data_types/enemy_data';
import { createBehavior } from './behavior_registry';
import { Enemy } from './enemy';
import type { Flock } from './flock';

const DATA: Record<string, EnemyData> = {};
for (const [file, raw] of [
  ['idle_test.json', idleTestJson],
  ['crow.json', crowJson],
] as const) {
  const d = loadEnemyData(raw, file);
  DATA[d.id] = d;
}

export const ENEMY_KINDS = Object.keys(DATA);

/** Dựng một quái theo `kind` (id quái trong `data/enemies/`). */
export function createEnemy(id: string, kind: string, x: number, y: number, flock?: Flock): Enemy {
  const data = DATA[kind];
  if (!data) throw new Error(`enemy '${id}': kind '${kind}' không có trong data/enemies/`);
  return new Enemy(id, data, createBehavior(data, { id, ...(flock ? { flock } : {}) }), x, y);
}
