export interface HudInput {
  health: number;
  maxHealth: number;
  oil: number;
  maxOil: number;
}

export interface HudModel {
  /** Một phần tử mỗi ô máu: `true` là ô đầy. */
  hearts: boolean[];
  /** Tỉ lệ dầu trong [0, 1]. */
  oilRatio: number;
}

/** Mô hình HUD thuần (F3c FR6): từ máu và dầu ra thứ cần vẽ. */
export function hudModel(i: HudInput): HudModel {
  const health = Math.max(0, i.health);
  const hearts = Array.from({ length: Math.max(0, i.maxHealth) }, (_, k) => k < health);
  const oilRatio = i.maxOil > 0 ? Math.min(1, Math.max(0, i.oil / i.maxOil)) : 0;
  return { hearts, oilRatio };
}

/** HUD ẩn khi Lam ngồi ghế (F5b FR4) hoặc đang có cú máy điện ảnh (letterbox). */
export function shouldHideHud(i: { sitting: boolean; cinematic: boolean }): boolean {
  return i.sitting || i.cinematic;
}
