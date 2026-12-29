import crowJson from '../../data/enemies/crow.json';
import swarmJson from '../../data/enemies/ticket_swarm.json';
import passengerJson from '../../data/enemies/passenger.json';
import mothJson from '../../data/enemies/oil_moth.json';
import stagJson from '../../data/enemies/rot_stag.json';
import yawnJson from '../../data/enemies/yawn_cap.json';
import fishJson from '../../data/enemies/haggle_fish.json';
import boatJson from '../../data/enemies/ghost_boat.json';
import hatJson from '../../data/enemies/leaf_hat.json';
import idleTestJson from '../../data/enemies/idle_test.json';
import { loadEnemyData, type EnemyData } from '../data_types/enemy_data';
import { createBehavior } from './behavior_registry';
import { Enemy } from './enemy';
import type { Flock } from './flock';

const DATA: Record<string, EnemyData> = {};
for (const [file, raw] of [
  ['idle_test.json', idleTestJson],
  ['crow.json', crowJson],
  ['passenger.json', passengerJson],
  ['ticket_swarm.json', swarmJson],
  ['yawn_cap.json', yawnJson],
  ['rot_stag.json', stagJson],
  ['oil_moth.json', mothJson],
  ['haggle_fish.json', fishJson],
  ['leaf_hat.json', hatJson],
  ['ghost_boat.json', boatJson],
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
