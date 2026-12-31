import Phaser from 'phaser';

const VERTEX = 4;
const Y = 1;

export interface MeshSize {
  w: number;
  h: number;
  cols: number;
  rows: number;
}

/** Vị trí mới của một điểm ảnh; (x, y) là tọa độ ảnh tính từ gốc đặt hình. */
export type Bend = (x: number, y: number) => { x: number; y: number };

/** Một ảnh uốn được liền khối: lưới ô vuông, mỗi khung hình đặt lại vị trí các nút (F40 FR3). */
export class BendMesh {
  readonly mesh: Phaser.GameObjects.Mesh2D;
  private readonly rest: { x: number; y: number }[] = [];
  private readonly vertices: number[] = [];

  /** `origin`: điểm ảnh trùng với vị trí đặt hình. */
  constructor(scene: Phaser.Scene, key: string, size: MeshSize, origin: { x: number; y: number }) {
    const indices: number[] = [];
    const { cols, rows, w, h } = size;
    for (let r = 0; r <= rows; r++)
      for (let c = 0; c <= cols; c++) {
        const [u, v] = [c / cols, r / rows];
        const at = { x: u * w - origin.x, y: v * h - origin.y };
        this.rest.push(at);
        this.vertices.push(at.x, at.y, u, v);
        if (r === rows || c === cols) continue;
        const a = r * (cols + 1) + c;
        const below = a + cols + 1;
        indices.push(a, a + 1, below, 0, a + 1, below, below + 1, 0);
      }
    this.mesh = scene.add.mesh2d(0, 0, key, this.vertices, indices, true);
    this.mesh.buildOrderedIndices();
    this.mesh.setUseOrderedIndices(true);
  }

  bend(f: Bend): void {
    this.rest.forEach((p, i) => {
      const at = f(p.x, p.y);
      this.vertices[i * VERTEX] = at.x;
      this.vertices[i * VERTEX + Y] = at.y;
    });
  }
}
