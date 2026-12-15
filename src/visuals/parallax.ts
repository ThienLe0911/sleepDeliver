export interface ParallaxLayerMotion {
  scrollScaleX: number;
  scrollScaleY: number;
  autoScrollPxPerS: number;
}

export interface Point {
  x: number;
  y: number;
}

/**
 * Vị trí thế giới của điểm gốc lớp (FR2): `tâm_camera × (1 − scrollScale)` cộng tự cuộn.
 * Trên màn hình lớp dịch `scrollScale × Δcamera` ngược chiều camera: scale 1 đứng yên so với
 * thế giới, scale 0 dính màn hình. Hàm thuần, không phụ thuộc Phaser (BR2).
 */
export function parallaxOffset(layer: ParallaxLayerMotion, camera: Point, timeS: number): Point {
  return {
    x: camera.x * (1 - layer.scrollScaleX) + layer.autoScrollPxPerS * timeS,
    y: camera.y * (1 - layer.scrollScaleY),
  };
}

/**
 * Vị trí x (thế giới) của các ô lặp ngang phủ kín `[viewLeft, viewLeft + viewWidth]`.
 * Ô thứ k nằm ở `offsetX + k × tileWidth`; các ô liền kề nhau, không hở.
 */
export function tileXPositions(
  offsetX: number,
  tileWidthPx: number,
  viewLeft: number,
  viewWidthPx: number,
): number[] {
  const first = Math.floor((viewLeft - offsetX) / tileWidthPx);
  const last = Math.floor((viewLeft + viewWidthPx - offsetX) / tileWidthPx);
  const out: number[] = [];
  for (let k = first; k <= last; k++) out.push(offsetX + k * tileWidthPx);
  return out;
}
