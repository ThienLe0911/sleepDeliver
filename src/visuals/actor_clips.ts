import type { SpriteClip } from '../data_types/sprite_actor_data';

export interface ClipPick {
  clip: string;
  /** Vị trí trong clip 0..1; vắng thì clip tự chạy theo thời gian. */
  phase?: number;
}

export interface EnemyPose {
  /** Trạng thái máy trạng thái: restless, asleep, dozing, gone. */
  state: string;
  /** Pha hành vi (`phaseName`), rỗng nếu không có. */
  phase: string;
  flashing: boolean;
  dozingProgress: number;
}

/** Báo lao và lao: ngọn lửa đổi sang cam. */
const WISP: Record<string, string> = { telegraph: 'warn', dive: 'dive' };
const GOBLIN: Record<string, string> = {
  creep: 'walk',
  warn: 'warn',
  strike: 'strike',
  recover: 'recover',
};

const YAWNCAP: Record<string, string> = { inhale: 'inhale', yawn: 'yawn' };
const STAG: Record<string, string> = { paw: 'paw', charge: 'charge', pant: 'pant' };

const FISH: Record<string, string> = { leap: 'leap' };
const HAT: Record<string, string> = { tilt: 'tilt', fly: 'fly', dizzy: 'dizzy' };
const BOAT: Record<string, string> = { paw: 'back', charge: 'ram', pant: 'idle' };

/** Quái có một clip nghỉ và vài clip theo pha; vắng mặt ở đây thì có luật riêng bên dưới. */
const BY_PHASE: Record<string, { phases: Record<string, string>; rest: string }> = {
  yawncap: { phases: YAWNCAP, rest: 'nod' },
  stag: { phases: STAG, rest: 'walk' },
  coinfish: { phases: FISH, rest: 'swim' },
  leafhat: { phases: HAT, rest: 'hover' },
  ghostboat: { phases: BOAT, rest: 'drift' },
};

/** Id quái (kỹ thuật) → diễn viên sprite (F22 FR1). */
export const ENEMY_ACTOR: Record<string, string> = {
  crow: 'wisp',
  ticket_swarm: 'mushroom',
  passenger: 'goblin',
  yawn_cap: 'yawncap',
  rot_stag: 'stag',
  oil_moth: 'moth',
  haggle_fish: 'coinfish',
  leaf_hat: 'leafhat',
  ghost_boat: 'ghostboat',
};

/** Clip của quái theo trạng thái mô phỏng (F22 FR2). */
export function enemyClip(actor: string, p: EnemyPose): ClipPick {
  if (actor === 'wisp') {
    if (p.state === 'dozing') return { clip: 'burst', phase: p.dozingProgress };
    if (p.state !== 'restless') return { clip: 'sleep' };
    return { clip: WISP[p.phase] ?? 'fly' };
  }
  if (p.state === 'dozing') return { clip: 'death', phase: p.dozingProgress };
  if (actor === 'moth') {
    return { clip: p.state === 'restless' && p.phase === 'cling' ? 'cling' : 'fly' };
  }
  if (p.flashing) return { clip: 'hurt' };
  const own = BY_PHASE[actor];
  if (own) return { clip: (p.state === 'restless' && own.phases[p.phase]) || own.rest };
  if (actor === 'mushroom') {
    if (p.state !== 'restless') return { clip: 'drift' };
    return { clip: p.phase === 'warn' || p.phase === 'pulse' ? p.phase : 'float' };
  }
  if (p.state !== 'restless') return { clip: 'walk' };
  return { clip: GOBLIN[p.phase] ?? 'stone' };
}

/** Phần cuối của lúc ngủ thiếp mới mờ dần, để thấy trọn động tác ngã. */
export function dozingAlpha(progress: number, fadeFrom: number): number {
  return Math.min(1, Math.max(0, (1 - progress) / (1 - fadeFrom)));
}

/**
 * Pha của cú nện (F22 FR2): khung chạm đất `impact` (0..1 của clip) rơi đúng vào nhịp đồng hồ,
 * nên vòng sát thương nổ cùng lúc nắm đấm chạm đất.
 */
export function slamPhase(elapsedS: number, secondS: number, impact: number): number {
  const beat = (elapsedS / secondS) % 1;
  return (beat + impact) % 1;
}

export function bossClip(p: {
  defeated: boolean;
  fighting: boolean;
  attacking: boolean;
  /** Nửa sau của trận: Thạch Vệ nứt lửa (F40 FR2). */
  raging?: boolean;
  elapsedS: number;
  secondS: number;
  impact: number;
}): ClipPick {
  if (p.defeated) return { clip: 'death' };
  if (p.fighting && p.attacking)
    return { clip: 'slam', phase: slamPhase(p.elapsedS, p.secondS, p.impact) };
  return { clip: p.fighting && p.raging ? 'rage' : 'idle' };
}

/** Khung theo pha 0..1 của clip. */
export function frameAtPhase(clip: SpriteClip, phase: number): number {
  const p = Math.min(1, Math.max(0, phase));
  return clip.from + Math.min(clip.count - 1, Math.floor(p * clip.count));
}
