import type { GameState } from '../autoload/game_state';

/** Khóa trong registry của game, nơi `SessionState` sống lâu hơn scene (F10a FR4). */
export const SESSION_KEY = 'session';
/** Backend âm thanh sống ở registry để nhạc không ngắt khi đổi phòng (F10a FR6). */
export const AUDIO_BACKEND_KEY = 'audioBackend';

export interface PlayerVitals {
  health: number;
  lampOil: number;
}

/**
 * Trạng thái phiên chơi (F10a FR4): giữ qua các lần khởi động lại scene khi đổi phòng.
 * Không ghi đĩa; đĩa chỉ được ghi khi ngồi ghế (F5).
 */
export class SessionState {
  /** Máu và dầu hiện tại của Lam lúc rời phòng; null nếu chưa có. */
  vitals: PlayerVitals | null = null;

  constructor(readonly state: GameState) {}
}

/** Yêu cầu vào một phòng (từ cửa thoát hoặc hồi sinh ở phòng khác). */
export interface RoomArrival {
  roomId: string;
  /** Điểm vào theo id; vắng thì dùng `spawn` của phòng. */
  entryId?: string;
  /** Hồi sinh: đặt ở ghế cuối (nếu ở phòng này) và hồi đầy máu, dầu. */
  respawn?: boolean;
}
