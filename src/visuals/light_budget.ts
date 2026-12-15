export interface LightCandidate {
  id: string;
  x: number;
  y: number;
  /** Đèn lồng của Lam: luôn được giữ (BR6). */
  isLantern: boolean;
}

/**
 * Chọn đèn bật trong khung hình (FR6): luôn giữ đèn lồng, còn lại giữ các đèn gần tâm khung nhìn
 * nhất, hòa thì đèn khai báo trước; tổng không quá `maxLights`. Không đổi mảng đầu vào.
 */
export function selectLights(
  candidates: readonly LightCandidate[],
  viewCenter: { x: number; y: number },
  maxLights: number,
): LightCandidate[] {
  const lanterns = candidates.filter((c) => c.isLantern);
  const others = candidates
    .map((c, order) => ({ c, order, d: Math.hypot(c.x - viewCenter.x, c.y - viewCenter.y) }))
    .filter((e) => !e.c.isLantern)
    .sort((a, b) => a.d - b.d || a.order - b.order)
    .map((e) => e.c);
  return [...lanterns, ...others].slice(0, Math.max(maxLights, lanterns.length));
}
