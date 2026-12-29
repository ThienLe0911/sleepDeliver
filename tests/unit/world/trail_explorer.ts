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
import { attackRect } from '../../../src/combat/hit_resolver';
import vineJson from '../../../data/player/vine_tuning.json';
import lanternJson from '../../../data/world/lantern_tuning.json';
import { loadVineTuning } from '../../../src/data_types/vine_tuning';
import { nearestHook } from '../../../src/world/hooks';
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
const vine = loadVineTuning(vineJson);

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
  /** Bắn dây leo sau từng này tick trên không, rồi bắn tiếp mỗi khi bay lên xong; 0 là không. */
  vine: number;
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
  charms: Set<string>;
  lanterns: Set<string>;
  /** Các mặt đứng được, theo chỉ số trong `room.solids`. */
  solids: Set<number>;
  /** Chỗ đứng được mà từ đó không còn đường nào tới một cửa ra (F25 AC3). */
  stuck: string[];
}

function macros(abilities: readonly string[], canJump: boolean): Macro[] {
  const out: Macro[] = [];
  const hasWings = abilities.includes('ability_firefly_wings');
  const hasMist = abilities.includes('ability_mist_step');
  for (const dir of [1, -1] as const) {
    const m = (o: Partial<Macro>): void => {
      out.push({ dir, run: -1, second: 0, turn: 1, mist: 0, vine: 0, release: 0, ...o });
    };
    if (abilities.includes('ability_firefly_vine'))
      for (const at of [4, 16, 28]) {
        m({ run: 0, vine: at });
        m({ run: 0, vine: at, release: at + 2 });
        m({ run: 0, vine: at, second: 58 });
      }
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

const emptyReach = (): Reach => ({
  exits: new Set(),
  seeds: new Set(),
  letters: new Set(),
  relics: new Set(),
  solids: new Set(),
  charms: new Set(),
  lanterns: new Set(),
  stuck: [],
});

/** Mọi bước đi được từ một chỗ đứng. */
interface Expansion {
  ends: Node[];
  exit: boolean;
  reach: Reach;
}

/** Bước đi không phụ thuộc cửa vào, nên các lần dò cùng phòng, cùng kỹ năng dùng chung. */
const expansions = new WeakMap<RoomData, Map<string, Map<string, Expansion>>>();

function expansionsOf(room: RoomData, id: string): Map<string, Expansion> {
  const byRoom = expansions.get(room) ?? new Map<string, Map<string, Expansion>>();
  expansions.set(room, byRoom);
  const known = byRoom.get(id) ?? new Map<string, Expansion>();
  byRoom.set(id, known);
  return known;
}

function expand(
  room: RoomData,
  node: Node,
  all: readonly Macro[],
  abilities: readonly string[],
): Expansion {
  const e: Expansion = { ends: [], exit: false, reach: emptyReach() };
  const phases = node.mover >= 0 || nearMover(room, node) ? PHASES : 1;
  for (let ph = 0; ph < phases; ph++) {
    for (const m of all) {
      const out = { exit: false };
      const end = simulate(room, node, m, ph / phases, abilities, e.reach, out);
      e.exit ||= out.exit;
      if (end) e.ends.push(end);
    }
  }
  return e;
}

export function explore(
  room: RoomData,
  start: { x: number; y: number },
  abilities: readonly string[],
  opts: { jump?: boolean } = {},
): Reach {
  const reach = emptyReach();
  const known = expansionsOf(room, `${[...abilities].sort().join()}|${opts.jump !== false}`);
  /** Từ chỗ nào nhảy tới chỗ nào, đi ngược từ cửa ra để tìm chỗ kẹt. */
  const cameFrom = new Map<string, Set<string>>();
  const ok = new Set<string>();
  const all = macros(abilities, opts.jump !== false);
  const seen = new Set<string>();
  const queue: Node[] = [{ ...start, mover: -1, crumble: -1 }];
  while (queue.length > 0) {
    const node = queue.pop()!;
    const key = nodeKey(node);
    if (seen.has(key)) continue;
    seen.add(key);
    const e = known.get(key) ?? expand(room, node, all, abilities);
    known.set(key, e);
    if (e.exit) ok.add(key);
    for (const k of ['exits', 'seeds', 'letters', 'relics', 'charms', 'lanterns'] as const)
      e.reach[k].forEach((v) => reach[k].add(v));
    e.reach.solids.forEach((v) => reach.solids.add(v));
    for (const end of e.ends) {
      queue.push(end);
      const to = nodeKey(end);
      const from = cameFrom.get(to) ?? new Set<string>();
      cameFrom.set(to, from.add(key));
    }
  }
  const walk = [...ok];
  while (walk.length > 0) {
    for (const k of cameFrom.get(walk.pop()!) ?? []) {
      if (ok.has(k)) continue;
      ok.add(k);
      walk.push(k);
    }
  }
  reach.stuck = [...seen].filter((k) => !ok.has(k));
  return reach;
}

function nodeKey(n: Node): string {
  const y = n.mover < 0 ? Math.round(n.y / 10) : '';
  return `${n.mover}|${n.crumble}|${Math.round(n.x / CELL)}|${y}`;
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

/** Xa nhất một lần đi tới được: chạy hết số tick, cộng một lần Bước Sương. */
const MAX_RUN_PX =
  playerTuning.runSpeedPxS * DT * MAX_TICKS + mist.distancePx + playerTuning.bodyWidthPx;

const input = new ActionInput(validateInputMap(inputMap));

function simulate(
  room: RoomData,
  node: Node,
  m: Macro,
  phase: number,
  abilities: readonly string[],
  reach: Reach,
  out: { exit: boolean },
): Node | null {
  for (const k of ['KeyA', 'KeyD', 'Space', 'KeyU', 'KeyE']) input.setKey(k, false);
  input.tick();
  // Chỉ giữ khối trong tầm một lần đi: cùng kết quả, đỡ xét khối ở đầu kia phòng.
  const around =
    node.mover >= 0
      ? room.solids
      : room.solids.filter((s) => s.x < node.x + MAX_RUN_PX && s.x + s.w > node.x - MAX_RUN_PX);
  const world = new SolidWorld([...around]);
  const p = new Player(playerTuning, input, world, node, combat, undefined, mist, wings, vine);
  p.hookProvider = (q) => nearestHook(room.trail.hooks, q.body, q.facing, vine, q.lastHookId);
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
  const charms: string[] = [];
  const lanterns: string[] = [];
  let sincePull = -1;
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
    if (m.vine > 0) {
      sincePull = p.stateName === 'vine_pull' ? 0 : sincePull < 0 ? -1 : sincePull + 1;
      input.setKey('KeyE', air === m.vine || sincePull === 24);
    }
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
    for (const c of room.trail.charms)
      if (Math.hypot(b.x - c.x, b.y - c.y) <= trailTuning.relicRangePx) charms.push(c.id);
    for (const l of room.trail.lanterns) {
      const a = attackRect(b, p.facing, combat.attacks[0]!.reachPx, 110, 20);
      const hit =
        a.x < l.x + lanternJson.widthPx / 2 &&
        a.x + a.w > l.x - lanternJson.widthPx / 2 &&
        a.y < l.y &&
        a.y + a.h > l.y - lanternJson.heightPx;
      if (hit) lanterns.push(l.id);
    }
    for (const x of room.exits) {
      const r = x.rect;
      if (b.x >= r.x && b.x <= r.x + r.w && b.y >= r.y && b.y <= r.y + r.h) {
        exits.push(x.id);
        out.exit = true;
      }
    }
    const walked = m.run < 0 && !bounced && air === 0 && t < 9;
    if (!p.onFloor || walked || (air === 0 && t < m.run + 3)) continue;
    const support = world.supportOf(b);
    if (!support) continue;
    seeds.forEach((s) => reach.seeds.add(s));
    letters.forEach((s) => reach.letters.add(s));
    relics.forEach((s) => reach.relics.add(s));
    exits.forEach((s) => reach.exits.add(s));
    charms.forEach((s) => reach.charms.add(s));
    lanterns.forEach((s) => reach.lanterns.add(s));
    const at = room.solids.indexOf(support);
    if (at >= 0) reach.solids.add(at);
    const is = (v: { rect: Solid }): boolean => v.rect === support;
    const mover = trail.movers.findIndex(is);
    const crumble = trail.crumbles.findIndex(is);
    return { x: mover >= 0 ? b.x - support.x : b.x, y: b.y, mover, crumble };
  }
  return null;
}
