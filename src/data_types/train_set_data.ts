import { asNumber, asObject, field } from '../core/data/validate';

export type ObstacleKind = 'pole' | 'bridge';
export const OBSTACLE_KINDS: ObstacleKind[] = ['pole', 'bridge'];

export interface ObstacleShape {
  widthPx: number;
  heightPx: number;
  /** Đáy chướng ngại cách sàn bao nhiêu (cột = 0, gầm cầu > thân Lam). */
  bottomAboveFloorPx: number;
}

/** Đoàn tàu của pha 2 (F7b FR1). */
export interface TrainSetData {
  carCount: number;
  carWidthPx: number;
  gapPx: number;
  /** Mép trái toa đầu tiên (đuôi tàu). */
  startX: number;
  floorY: number;
  /** Chân Lam thấp hơn `floorY + fallBelowPx` là rơi khỏi tàu. */
  fallBelowPx: number;
  fallDamage: number;
  /** Tốc độ cuộn hình (chỉ hình ảnh). */
  scrollSpeedPxS: number;
  /** Khóa input khi chuyển sang pha 2. */
  transitionLockS: number;
  /** Boss đứng cách mép phải toa cuối bấy nhiêu. */
  bossOffsetFromEndPx: number;
  obstacles: Record<ObstacleKind, ObstacleShape>;
}

/** Số toa tàu hợp lệ (F7b): 3 hoặc 4. */
export const MIN_CAR_COUNT = 3;
export const MAX_CAR_COUNT = 4;

export function validateTrainSetData(d: TrainSetData): string[] {
  const e: string[] = [];
  if (!Number.isInteger(d.carCount) || d.carCount < MIN_CAR_COUNT || d.carCount > MAX_CAR_COUNT) {
    e.push('carCount phải là 3 hoặc 4');
  }
  if (!(d.carWidthPx > 0)) e.push('carWidthPx phải > 0');
  if (!(d.gapPx > 0)) e.push('gapPx phải > 0');
  if (!(d.fallBelowPx > 0)) e.push('fallBelowPx phải > 0');
  if (!(d.fallDamage >= 0)) e.push('fallDamage phải >= 0');
  if (!(d.scrollSpeedPxS >= 0)) e.push('scrollSpeedPxS phải >= 0');
  if (!(d.transitionLockS >= 0)) e.push('transitionLockS phải >= 0');
  if (!(d.bossOffsetFromEndPx >= 0 && d.bossOffsetFromEndPx < d.carWidthPx)) {
    e.push('bossOffsetFromEndPx phải thuộc [0, carWidthPx)');
  }
  for (const k of OBSTACLE_KINDS) {
    const o = d.obstacles[k];
    if (!(o.widthPx > 0)) e.push(`obstacles.${k}.widthPx phải > 0`);
    if (!(o.heightPx > 0)) e.push(`obstacles.${k}.heightPx phải > 0`);
    if (!(o.bottomAboveFloorPx >= 0)) e.push(`obstacles.${k}.bottomAboveFloorPx phải >= 0`);
  }
  return e;
}

export function loadTrainSetData(raw: unknown, file = 'train_set.json'): TrainSetData {
  const o = asObject(raw, file, '$');
  const num = (k: string): number => asNumber(field(o, k, file, '$'), file, `$.${k}`);
  const obsRaw = asObject(field(o, 'obstacles', file, '$'), file, '$.obstacles');
  const obstacles = {} as Record<ObstacleKind, ObstacleShape>;
  for (const k of OBSTACLE_KINDS) {
    const q = `$.obstacles.${k}`;
    const so = asObject(field(obsRaw, k, file, '$.obstacles'), file, q);
    const n = (key: string): number => asNumber(field(so, key, file, q), file, `${q}.${key}`);
    obstacles[k] = {
      widthPx: n('widthPx'),
      heightPx: n('heightPx'),
      bottomAboveFloorPx: n('bottomAboveFloorPx'),
    };
  }
  const data: TrainSetData = {
    carCount: num('carCount'),
    carWidthPx: num('carWidthPx'),
    gapPx: num('gapPx'),
    startX: num('startX'),
    floorY: num('floorY'),
    fallBelowPx: num('fallBelowPx'),
    fallDamage: num('fallDamage'),
    scrollSpeedPxS: num('scrollSpeedPxS'),
    transitionLockS: num('transitionLockS'),
    bossOffsetFromEndPx: num('bossOffsetFromEndPx'),
    obstacles,
  };
  const errors = validateTrainSetData(data);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return data;
}
