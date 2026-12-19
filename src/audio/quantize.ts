export const SECONDS_PER_MINUTE = 60;
const TOLERANCE_S = 0.001;

/**
 * Mốc phách hoặc ô nhịp kế tiếp **sau** `nowS` (F6b FR2). `originS` là phách 0 của ô nhịp 0.
 * Nếu `nowS` trùng một mốc trong 1 ms thì lấy mốc kế tiếp.
 */
export function nextBoundary(
  nowS: number,
  originS: number,
  bpm: number,
  beatsPerBar: number,
  unit: 'beat' | 'bar',
): number {
  const beatS = SECONDS_PER_MINUTE / bpm;
  const lenS = unit === 'beat' ? beatS : beatS * beatsPerBar;
  const k = Math.floor((nowS - originS + TOLERANCE_S) / lenS) + 1;
  return originS + k * lenS;
}
