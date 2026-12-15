export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Thân va chạm: (x, y) là giữa chân; w, h là kích thước. */
export interface Body {
  x: number;
  y: number;
  w: number;
  h: number;
}

const HALF = 0.5;

export interface MoveResult {
  blockedX: boolean;
  onFloor: boolean;
  hitCeiling: boolean;
}

/** Các khối đặc tĩnh. Di chuyển từng trục một, đẩy thân ra khỏi khối. */
export class SolidWorld {
  constructor(readonly solids: Rect[]) {}

  moveX(body: Body, dx: number): boolean {
    body.x += dx;
    let blocked = false;
    for (const s of this.solids) {
      if (!this.overlaps(body, s)) continue;
      blocked = true;
      body.x = dx > 0 ? s.x - body.w * HALF : s.x + s.w + body.w * HALF;
    }
    return blocked;
  }

  /** Trả 'floor' khi đáp xuống khối, 'ceiling' khi đập đầu, null khi không va. */
  moveY(body: Body, dy: number): 'floor' | 'ceiling' | null {
    body.y += dy;
    let hit: 'floor' | 'ceiling' | null = null;
    for (const s of this.solids) {
      if (!this.overlaps(body, s)) continue;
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

  private overlaps(b: Body, s: Rect): boolean {
    const left = b.x - b.w * HALF;
    const right = b.x + b.w * HALF;
    return left < s.x + s.w && right > s.x && b.y - b.h < s.y + s.h && b.y > s.y;
  }
}
