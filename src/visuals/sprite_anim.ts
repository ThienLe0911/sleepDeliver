import type { SpriteClip } from '../data_types/sprite_actor_data';

/** Khung cần vẽ của một clip sau `elapsedS` giây (F21 FR2). */
export function frameAt(clip: SpriteClip, elapsedS: number): number {
  const t = Math.max(0, elapsedS);
  if (clip.loop) return clip.from + (Math.floor(t * (clip.fps ?? 0)) % clip.count);
  const step = Math.floor((t / (clip.durationS ?? 1)) * clip.count);
  return clip.from + Math.min(clip.count - 1, step);
}

const LAM_CLIP: Record<string, string> = {
  run: 'run',
  mist_step: 'dash',
  vine_pull: 'dash',
  sit_bench: 'rest',
  dozing_bench: 'rest',
  attack_1: 'attack_1',
  attack_2: 'attack_2',
  attack_3: 'attack_3',
  guard: 'guard',
  parry_success: 'guard',
  lantern_cast: 'cast',
  hurt: 'hurt',
  dead: 'death',
};

/** Tên clip của Lam theo trạng thái máy trạng thái; `vy` phân biệt đang lên hay đang rơi. */
export function lamClip(state: string, vy: number): string {
  if (state === 'jump' || state === 'fall') return vy < 0 ? 'jump' : 'fall';
  return LAM_CLIP[state] ?? 'idle';
}
