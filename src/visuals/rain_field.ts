import type { RainLayerTuning } from '../data_types/rain_tuning';

export interface RainDrop {
  x: number;
  y: number;
}

const HALF_TURN_DEG = 180;
const DEG_TO_RAD = Math.PI / HALF_TURN_DEG;
/** Tỉ lệ khung 16:9 dùng để chia lưới hạt ban đầu. */
const GRID_W = 16;
const GRID_H = 9;
const GRID_ASPECT = GRID_W / GRID_H;
const UINT32_RANGE = 4294967296;
const GOLDEN = 0x9e3779b9;
const MIX_A = 0x85ebca6b;
const MIX_B = 0xc2b2ae35;
const SHIFT_A = 15;
const SHIFT_B = 13;
const SHIFT_C = 16;

/** Bộ sinh số ngẫu nhiên có seed (mulberry-kiểu), trả số trong [0, 1). */
function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + GOLDEN) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> SHIFT_A), z | 1);
    z ^= z + Math.imul(z ^ (z >>> SHIFT_B), z | MIX_A);
    z = Math.imul(z ^ (z >>> SHIFT_C), MIX_B);
    return ((z ^ (z >>> SHIFT_C)) >>> 0) / UINT32_RANGE;
  };
}

/**
 * Một lớp mưa (FR7): mô phỏng thuần, tất định theo seed, không dùng `Math.random`.
 * Hạt lưu theo tọa độ chuẩn hóa (u, v) trong [0, 1) của khung nhìn, rơi theo tốc độ px thật và
 * quay vòng ở mép, nên số hạt không đổi và khung nhìn ở mọi kích thước/zoom luôn được lấp đầy.
 * Hạt ban đầu chia theo lưới có nhiễu để không có góc nào trống; hướng nghiêng sang phải.
 */
export class RainField {
  private readonly u: number[] = [];
  private readonly v: number[] = [];
  private readonly vxPxPerS: number;
  private readonly vyPxPerS: number;

  constructor(
    private readonly tuning: RainLayerTuning,
    private viewW: number,
    private viewH: number,
  ) {
    const angle = tuning.angleDeg * DEG_TO_RAD;
    this.vxPxPerS = tuning.speedPxPerS * Math.sin(angle);
    this.vyPxPerS = tuning.speedPxPerS * Math.cos(angle);
    this.seedDrops();
  }

  private seedDrops(): void {
    const n = this.tuning.dropCount;
    const rand = makeRng(this.tuning.seed);
    const cols = Math.max(1, Math.ceil(Math.sqrt(n * GRID_ASPECT)));
    const rows = Math.max(1, Math.ceil(n / cols));
    const cells = Array.from({ length: cols * rows }, (_, i) => i);
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [cells[i], cells[j]] = [cells[j]!, cells[i]!];
    }
    for (let i = 0; i < n; i++) {
      const cell = cells[i]!;
      this.u.push(((cell % cols) + rand()) / cols);
      this.v.push((Math.floor(cell / cols) + rand()) / rows);
    }
  }

  setView(w: number, h: number): void {
    this.viewW = w;
    this.viewH = h;
  }

  /** Một bước mô phỏng `deltaS` giây (tick cố định, không đọc đồng hồ). */
  step(deltaS: number): void {
    const du = (this.vxPxPerS * deltaS) / this.viewW;
    const dv = (this.vyPxPerS * deltaS) / this.viewH;
    for (let i = 0; i < this.u.length; i++) {
      this.u[i] = wrap01(this.u[i]! + du);
      this.v[i] = wrap01(this.v[i]! + dv);
    }
  }

  /** Vị trí đầu giọt (px, tính từ góc trên trái khung nhìn). */
  drops(): RainDrop[] {
    return this.u.map((u, i) => ({ x: u * this.viewW, y: this.v[i]! * this.viewH }));
  }

  /** Điểm đuôi của một giọt: lùi ngược hướng rơi `lengthPx`. */
  tailOffset(): RainDrop {
    const k = this.tuning.lengthPx / this.tuning.speedPxPerS;
    return { x: -this.vxPxPerS * k, y: -this.vyPxPerS * k };
  }
}

function wrap01(x: number): number {
  return x - Math.floor(x);
}
