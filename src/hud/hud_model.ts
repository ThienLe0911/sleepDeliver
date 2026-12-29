export interface HudInput {
  health: number;
  maxHealth: number;
  oil: number;
  maxOil: number;
  /** Số hạt mơ đã nhặt; null khi ở phòng thử (F23 FR7). */
  seeds?: number | null;
  seedTotal?: number;
  /** Bụi mơ (F26 FR3); chỉ hiện khi có đếm hạt mơ. */
  dust?: number;
}

export interface HudModel {
  /** Một phần tử mỗi ô máu: `true` là ô đầy. */
  hearts: boolean[];
  /** Tỉ lệ dầu trong [0, 1]. */
  oilRatio: number;
  /** Chữ đếm hạt mơ; null thì ẩn. */
  seedText: string | null;
  dustText: string | null;
}

/** Mô hình HUD thuần (F3c FR6): từ máu và dầu ra thứ cần vẽ. */
export function hudModel(i: HudInput): HudModel {
  const health = Math.max(0, i.health);
  const hearts = Array.from({ length: Math.max(0, i.maxHealth) }, (_, k) => k < health);
  const oilRatio = i.maxOil > 0 ? Math.min(1, Math.max(0, i.oil / i.maxOil)) : 0;
  const seedText = typeof i.seeds === 'number' ? `${i.seeds}/${i.seedTotal ?? 0}` : null;
  const dustText = seedText === null ? null : String(i.dust ?? 0);
  return { hearts, oilRatio, seedText, dustText };
}

/** HUD ẩn khi Lam ngồi ghế (F5b FR4) hoặc đang có cú máy điện ảnh (letterbox). */
export function shouldHideHud(i: { sitting: boolean; cinematic: boolean }): boolean {
  return i.sitting || i.cinematic;
}
