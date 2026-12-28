import doubleJumpJson from '../../../data/player/double_jump_tuning.json';
import combatJson from '../../../data/combat/combat_tuning.json';
import inputMap from '../../../data/input_map.json';
import letterTuningJson from '../../../data/letters/letter_tuning.json';
import mistJson from '../../../data/player/mist_step_tuning.json';
import playerJson from '../../../data/player/player_tuning.json';
import trailJson from '../../../data/world/trail_tuning.json';
import { ActionInput } from '../../../src/core/input/actions';
import { SolidWorld, type Solid } from '../../../src/core/physics/solid_world';
import { loadCombatTuning } from '../../../src/data_types/combat_tuning';
import { loadDoubleJumpTuning } from '../../../src/data_types/double_jump_tuning';
import { validateInputMap } from '../../../src/data_types/input_map';
import { loadMistStepTuning } from '../../../src/data_types/mist_step_tuning';
import { loadPlayerTuning } from '../../../src/data_types/player_tuning';
import type { RoomData } from '../../../src/data_types/room';
import { loadTrailTuning } from '../../../src/data_types/trail_tuning';
import { Player } from '../../../src/player/player';
import { TrailWorld } from '../../../src/world/trail_world';

/**
 * Người máy thử đường (F23 AC4, AC5): chạy đúng `Player` và `TrailWorld` với thông số thật, tìm loang
 * mọi chỗ đứng được từ một điểm vào. Không gian phím nhỏ hơn người thật, nên "tới được" là chắc chắn;
 * "không tới được" là theo bộ động tác này.
 */

const DT = 1 / 60;
const MAX_TICKS = 260;
const CELL = 70;
const PHASES = 6;
const playerTuning = loadPlayerTuning(playerJson);
const combat = loadCombatTuning(combatJson);
const mist = loadMistStepTuning(mistJson);
const wings = loadDoubleJumpTuning(doubleJumpJson);
const trailTuning = loadTrailTuning(trailJson);

interface Macro {
  dir: 1 | -1;
  /** Tick chạy đà trước khi nhảy; -1 là không nhảy. */
  run: number;
  /** Tick (từ lúc rời đất) bấm nhảy lần hai; 0 là không. */
  second: number;
  /** Hướng sau cú nhảy hai. */
  turn: 1 | -1;
  /** Bước Sương sau từng này tick; 0 là không. */
  mist: number;
  /** Thả phím hướng sau từng này tick; 0 là giữ suốt. */
  release: number;
}

interface Node {
  x: number;
  y: number;
  /** Đứng trên đảo trôi số mấy; -1 là đất. */
  mover: number;
  /** Chỗ đứng là bệ mục nào; -1 là không. */
  crumble: number;
}

export interface Reach {
  exits: Set<string>;
  seeds: Set<string>;
  letters: Set<string>;
  relics: Set<string>;
  /** Các mặt đứng được, theo chỉ số trong `room.solids`. */
  solids: Set<number>;
}

function macros(abilities: readonly string[], canJump: boolean): Macro[] {
  const out: Macro[] = [];
  const hasWings = abilities.includes('ability_firefly_wings');
  const hasMist = abilities.includes('ability_mist_step');
  for (const dir of [1, -1] as const) {
    const m = (o: Partial<Macro>): void => {
      out.push({ dir, run: -1, second: 0, turn: 1, mist: 0, release: 0, ...o });
    };
    m({ release: 9 });
    m({});
    if (!canJump) continue;
    for (const run of [0, 7]) {
      for (const release of [0, 14, 26, 38]) m({ run, release });
      if (hasWings) {
        for (const second of [22, 34, 42]) {
          for (const release of [0, 40, 60]) m({ run, second, release });
          m({ run, second, turn: -1 });
        }
      }
    }
    if (hasMist) {
      for (const at of [20, 32]) m({ run: 7, mist: at });
      if (hasWings) for (const at of [40, 52, 64]) m({ run: 7, second: 26, mist: at });
    }
  }
  return out;
}

export function explore(
  room: RoomData,
  start: { x: number; y: number },
  abilities: readonly string[],
  opts: { jump?: boolean } = {},
): Reach {
  const reach: Reach = {
    exits: new Set(),
    seeds: new Set(),
    letters: new Set(),
    relics: new Set(),
    solids: new Set(),
  };
  const all = macros(abilities, opts.jump !== false);
  const seen = new Set<string>();
  const queue: Node[] = [{ ...start, mover: -1, crumble: -1 }];
  while (queue.length > 0) {
    const node = queue.pop()!;
    const key = `${node.mover}|${node.crumble}|${Math.round(node.x / CELL)}|${node.mover < 0 ? Math.round(node.y / 10) : ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const phases = node.mover >= 0 || nearMover(room, node) ? PHASES : 1;
    for (let ph = 0; ph < phases; ph++) {
      for (const m of all) {
        const end = simulate(room, node, m, ph / phases, abilities, reach);
        if (end) queue.push(end);
      }
    }
  }
  return reach;
}

function nearMover(room: RoomData, n: Node): boolean {
  return room.trail.movers.some(
    (m) =>
      n.x > Math.min(m.from.x, m.to.x) - 750 &&
      n.x < Math.max(m.from.x, m.to.x) + m.w + 750 &&
      Math.min(m.from.y, m.to.y) < n.y + 700 &&
      Math.max(m.from.y, m.to.y) > n.y - 700,
  );
}

const input = new ActionInput(validateInputMap(inputMap));

function simulate(
  room: RoomData,
  node: Node,
  m: Macro,
  phase: number,
  abilities: readonly string[],
  reach: Reach,
): Node | null {
  for (const k of ['KeyA', 'KeyD', 'Space', 'KeyU']) input.setKey(k, false);
  input.tick();
  const world = new SolidWorld([...room.solids]);
  const p = new Player(playerTuning, input, world, node, combat, undefined, mist, wings);
  p.abilityProvider = (id) => abilities.includes(id);
  const startS = phase * (room.trail.movers[Math.max(0, node.mover)]?.periodS ?? 0);
  const trail = new TrailWorld(room.trail, world, trailTuning, room.heightPx, p, startS);
  if (node.mover >= 0) {
    // `node.x` là độ lệch so với mép trái đảo.
    const r = trail.movers[node.mover]!.rect;
    p.body.x = r.x + node.x;
    p.body.y = r.y;
  }
  if (node.crumble >= 0) trail.crumbles[node.crumble]!.state = 'shaking';
  let failed = false;
  let bounced = false;
  trail.onHazard = () => (failed = true);
  trail.onSpring = () => (bounced = true);
  const seeds: string[] = [];
  const letters: string[] = [];
  const relics: string[] = [];
  const exits: string[] = [];
  const dirKey = (d: number): string => (d > 0 ? 'KeyD' : 'KeyA');
  let dir: number = m.dir;
  input.setKey(dirKey(dir), true);
  let air = 0;
  for (let t = 0; t < MAX_TICKS; t++) {
    if (t === m.run) input.setKey('Space', true);
    if (m.second > 0 && air === m.second - 2) input.setKey('Space', false);
    if (m.second > 0 && air === m.second) {
      input.setKey('Space', true);
      if (m.turn < 0) {
        input.setKey(dirKey(dir), false);
        dir = -dir;
        input.setKey(dirKey(dir), true);
      }
    }
    if (m.mist > 0 && air === m.mist) input.setKey('KeyU', true);
    if (m.release > 0 && t === m.release) input.setKey(dirKey(dir), false);
    trail.before(DT);
    p.step(DT);
    trail.after();
    if (failed) return null;
    const b = p.body;
    if (!p.onFloor) air += 1;
    for (const s of room.trail.seeds)
      if (Math.hypot(b.x - s.x, b.y - b.h / 2 - s.y) <= trailTuning.seedRangePx) seeds.push(s.id);
    for (const l of room.letters)
      if (Math.hypot(b.x - l.x, b.y - l.y) <= letterTuningJson.pickupRangePx)
        letters.push(l.pickupId);
    for (const r of room.trail.relics)
      if (Math.hypot(b.x - r.x, b.y - r.y) <= trailTuning.relicRangePx) relics.push(r.ability);
    for (const x of room.exits) {
      const r = x.rect;
      if (b.x >= r.x && b.x <= r.x + r.w && b.y >= r.y && b.y <= r.y + r.h) exits.push(x.id);
    }
    const walked = m.run < 0 && !bounced && air === 0 && t < 9;
    if (!p.onFloor || walked || (air === 0 && t < m.run + 3)) continue;
    const support = world.supportOf(b);
    if (!support) continue;
    seeds.forEach((s) => reach.seeds.add(s));
    letters.forEach((s) => reach.letters.add(s));
    relics.forEach((s) => reach.relics.add(s));
    exits.forEach((s) => reach.exits.add(s));
    const at = room.solids.indexOf(support);
    if (at >= 0) reach.solids.add(at);
    const is = (v: { rect: Solid }): boolean => v.rect === support;
    const mover = trail.movers.findIndex(is);
    const crumble = trail.crumbles.findIndex(is);
    return { x: mover >= 0 ? b.x - support.x : b.x, y: b.y, mover, crumble };
  }
  return null;
}
