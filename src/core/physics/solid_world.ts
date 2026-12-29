export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Khối va chạm; `oneWay`: chỉ chặn khi rơi từ trên xuống (F23 FR3). */
export interface Solid extends Rect {
  oneWay?: boolean;
  /** Cành lớn của tầng tán cây (F24): đứng được như mặt đất, vẽ bằng gỗ. */
  bough?: boolean;
  /** Khối rừng rậm (F25): đặc như đất, vẽ bằng lá và rễ, không phải chỗ đặt cổng hay đèn. */
  thicket?: boolean;
}

/** Thân va chạm: (x, y) là giữa chân; w, h là kích thước. */
export interface Body {
  x: number;
  y: number;
  w: number;
  h: number;
}

const HALF = 0.5;
/** Sai số khi hỏi chân có ở trên mặt bệ một chiều không. */
const TOP_EPSILON = 0.01;

export interface MoveResult {
  blockedX: boolean;
  onFloor: boolean;
  hitCeiling: boolean;
}

/** Các khối đặc. Di chuyển từng trục một, đẩy thân ra khỏi khối. */
export class SolidWorld {
  constructor(readonly solids: Solid[]) {}

  moveX(body: Body, dx: number): boolean {
    body.x += dx;
    let blocked = false;
    for (const s of this.solids) {
      if (s.oneWay === true || !this.overlaps(body, s)) continue;
      blocked = true;
      body.x = dx > 0 ? s.x - body.w * HALF : s.x + s.w + body.w * HALF;
    }
    return blocked;
  }

  /** Trả 'floor' khi đáp xuống khối, 'ceiling' khi đập đầu, null khi không va. */
  moveY(body: Body, dy: number): 'floor' | 'ceiling' | null {
    const before = body.y;
    body.y += dy;
    let hit: 'floor' | 'ceiling' | null = null;
    for (const s of this.solids) {
      if (!this.overlaps(body, s)) continue;
      if (s.oneWay === true && !(dy > 0 && before <= s.y + TOP_EPSILON)) continue;
      if (dy > 0) {
        body.y = s.y;
        hit = 'floor';
      } else {
        body.y = s.y + s.h + body.h;
        hit = 'ceiling';
      }
    }
    return hit;
  }

  /** Khối đang đỡ chân; null khi ở trên không. */
  supportOf(body: Body): Solid | null {
    return this.floorWithin(body, TOP_EPSILON);
  }

  /** Mặt đất gần nhất dưới chân trong khoảng `px`. */
  floorWithin(body: Body, px: number): Solid | null {
    let best: Solid | null = null;
    for (const s of this.solids) {
      if (body.x - body.w * HALF >= s.x + s.w || body.x + body.w * HALF <= s.x) continue;
      if (s.y < body.y - TOP_EPSILON || s.y > body.y + px) continue;
      if (best === null || s.y < best.y) best = s;
    }
    return best;
  }

  private overlaps(b: Body, s: Rect): boolean {
    const left = b.x - b.w * HALF;
    const right = b.x + b.w * HALF;
    return left < s.x + s.w && right > s.x && b.y - b.h < s.y + s.h && b.y > s.y;
  }
}
