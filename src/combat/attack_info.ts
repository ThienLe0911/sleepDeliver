export type Faction = 'player' | 'enemy';

/** Thông tin một đòn đánh (kiến trúc §7): hitbox mang nó tới hurtbox. */
export interface AttackInfo {
  damage: number;
  knockbackPxS: number;
  /** Hit-stop và rung khi đòn này trúng (FeedbackDirector). */
  hitStopS: number;
  shakeStrength: number;
  /** Có parry được không (kiến trúc §7); đòn của Lam là `false`. */
  parryable: boolean;
  /** Đòn trúng thì nạp Dầu Đèn (chỉ ô giấy; đèn lồng thì không, F3c). */
  grantsOil: boolean;
  /** Đòn bằng lửa đèn: thắp đèn lồng ngay (F31 FR2). */
  kindles?: true;
  /** Trúng Lam thì lấy chừng này dầu thay cho tim, nếu còn đủ (F33 FR4). */
  oilPrice?: number;
  ownerId: string;
  faction: Faction;
  /** Mỗi lần vung có id riêng; một lần vung chỉ trúng một hurtbox một lần (BR3). */
  swingId: number;
}

let nextSwingId = 1;

/** Id mới cho mỗi lần vung, duy nhất trong cả tiến trình (mọi chủ nhân dùng chung bộ đếm). */
export function newSwingId(): number {
  return nextSwingId++;
}
