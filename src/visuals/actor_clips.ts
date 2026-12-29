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

/** Id quái (kỹ thuật) → diễn viên sprite (F22 FR1). */
export const ENEMY_ACTOR: Record<string, string> = {
  crow: 'wisp',
  ticket_swarm: 'mushroom',
  passenger: 'goblin',
  yawn_cap: 'yawncap',
  rot_stag: 'stag',
  oil_moth: 'moth',
};

/** Clip của quái theo trạng thái mô phỏng (F22 FR2). */
export function enemyClip(actor: string, p: EnemyPose): ClipPick {
  if (actor === 'wisp') {
    if (p.state === 'dozing') return { clip: 'burst', phase: p.dozingProgress };
    return { clip: (p.state === 'restless' && WISP[p.phase]) || 'fly' };
  }
  if (p.state === 'dozing') return { clip: 'death', phase: p.dozingProgress };
  if (actor === 'moth') {
    return { clip: p.state === 'restless' && p.phase === 'cling' ? 'cling' : 'fly' };
  }
  if (p.flashing) return { clip: 'hurt' };
  if (actor === 'yawncap') {
    return { clip: (p.state === 'restless' && YAWNCAP[p.phase]) || 'nod' };
  }
  if (actor === 'stag') return { clip: (p.state === 'restless' && STAG[p.phase]) || 'walk' };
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
  elapsedS: number;
  secondS: number;
  impact: number;
}): ClipPick {
  if (p.defeated) return { clip: 'death' };
  if (p.fighting && p.attacking)
    return { clip: 'slam', phase: slamPhase(p.elapsedS, p.secondS, p.impact) };
  return { clip: 'idle' };
}

/** Khung theo pha 0..1 của clip. */
export function frameAtPhase(clip: SpriteClip, phase: number): number {
  const p = Math.min(1, Math.max(0, phase));
  return clip.from + Math.min(clip.count - 1, Math.floor(p * clip.count));
}
