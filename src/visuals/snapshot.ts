import Phaser from 'phaser';

const CHANNELS = 4;

/** Điểm ảnh RGBA của một ô trên canvas thật, đọc lại qua `snapshotArea` (dùng cho e2e). */
export function snapshotPixels(
  game: Phaser.Game,
  x: number,
  y: number,
  w: number,
  h: number,
): Promise<Uint8ClampedArray> {
  const renderer = game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
  return new Promise((resolve) => {
    renderer.snapshotArea(x, y, w, h, (img) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx === null) throw new Error('không tạo được canvas 2D');
      ctx.drawImage(img as HTMLImageElement, 0, 0);
      resolve(ctx.getImageData(0, 0, w, h).data);
    });
  });
}

/** Trung bình RGB (0..255) của một ô trên canvas thật. */
export async function snapshotAvg(
  game: Phaser.Game,
  x: number,
  y: number,
  w: number,
  h: number,
): Promise<[number, number, number]> {
  const px = await snapshotPixels(game, x, y, w, h);
  const total: [number, number, number] = [0, 0, 0];
  const n = w * h;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < total.length; c++) total[c]! += px[i * CHANNELS + c]!;
  }
  return [total[0] / n, total[1] / n, total[2] / n];
}
