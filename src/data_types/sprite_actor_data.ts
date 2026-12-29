export interface SpriteSheet {
  albedo: string;
  normal: string;
  frameWidth: number;
  frameHeight: number;
  frames: number;
  /** Điểm chân, chuẩn hóa theo ô khung, theo hướng nhìn gốc của sheet. */
  pivot: [number, number];
  /** Chỉ nạp khi vào khu này (F30); vắng là dùng chung. */
  zone?: string;
}

export interface SpriteClip {
  sheet: string;
  from: number;
  count: number;
  loop: boolean;
  /** Clip lặp: khung/giây. */
  fps?: number;
  /** Clip một lần: cả đoạn dài bấy nhiêu giây, khớp thời lượng trạng thái. */
  durationS?: number;
}

export interface SpriteActor {
  scale: number;
  /** Sheet gốc vẽ nhân vật nhìn sang trái. */
  facesLeft: boolean;
  clips: Record<string, SpriteClip>;
}

export interface SpriteActorSet {
  sheets: Record<string, SpriteSheet>;
  actors: Record<string, SpriteActor>;
}

export const SPRITE_ACTOR_IDS = [
  'lam',
  'wisp',
  'mushroom',
  'goblin',
  'golem',
  'slime',
  'blast',
  'flame',
  'yawncap',
  'stag',
  'moth',
] as const;

export function validateSpriteActors(raw: unknown): string[] {
  const set = raw as Partial<SpriteActorSet> | null;
  if (!set?.sheets || !set.actors) return ['sheets, actors: bắt buộc'];
  const errors: string[] = [];
  for (const [id, s] of Object.entries(set.sheets)) {
    if (!s.albedo || !s.normal) errors.push(`sheets.${id}: thiếu albedo hoặc normal`);
    if (!(s.frameWidth > 0 && s.frameHeight > 0)) errors.push(`sheets.${id}: cỡ khung phải > 0`);
    if (s.pivot?.length !== [0, 1].length) errors.push(`sheets.${id}.pivot: cần 2 số`);
  }
  for (const id of SPRITE_ACTOR_IDS) if (!set.actors[id]) errors.push(`actors.${id}: thiếu`);
  for (const [id, a] of Object.entries(set.actors)) {
    if (!(a.scale > 0)) errors.push(`actors.${id}.scale: phải > 0`);
    for (const [name, c] of Object.entries(a.clips ?? {})) {
      const path = `actors.${id}.clips.${name}`;
      if (!set.sheets[c.sheet]) errors.push(`${path}.sheet: không có "${c.sheet}"`);
      if (!(c.from >= 0 && c.count > 0)) errors.push(`${path}: from >= 0 và count > 0`);
      const rate = c.loop ? c.fps : c.durationS;
      if (!(rate !== undefined && rate > 0)) errors.push(`${path}: thiếu fps (lặp) hoặc durationS`);
    }
  }
  return errors;
}

export function loadSpriteActors(raw: unknown, source: string): SpriteActorSet {
  const errors = validateSpriteActors(raw);
  if (errors.length > 0) throw new Error(`${source}: ${errors.join('; ')}`);
  return raw as SpriteActorSet;
}
