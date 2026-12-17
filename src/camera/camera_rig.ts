import { smoothDamp } from '../core/math/smooth_damp';
import type { Rect } from '../core/physics/solid_world';
import type { CameraTuning } from '../data_types/camera_tuning';
import type { CameraZoneData } from '../data_types/room';
import { CameraZones } from './camera_zones';

const HALF = 0.5;

/** Những gì camera cần biết về Lam. Không đọc input (BR4). */
export interface CameraFocus {
  x: number;
  y: number;
  facing: -1 | 1;
  bodyHeightPx: number;
}

/**
 * Camera quán tính (F1b). Mô phỏng thuần, một tick cố định.
 * Tâm (x, y) và zoom đi theo lò xo giảm chấn tới hạn; luôn bị kẹp trong bounds (BR2).
 */
export class CameraRig {
  x: number;
  y: number;
  zoom: number;
  private vx = 0;
  private vy = 0;
  private vz = 0;
  private lookX = 0;
  private vLook = 0;
  /** Vùng đang áp dụng ở tick gần nhất (null nếu không có). */
  activeZone: CameraZoneData | null = null;
  /** Ép zoom (ví dụ kéo xa khi ngồi ghế, F5b FR4); null thì theo vùng camera. */
  zoomOverride: number | null = null;
  /** Cú máy (F7a FR9): đặt thẳng tâm và zoom, bỏ qua bám Lam; null thì camera bám bình thường. */
  override: { x: number; y: number; zoom: number } | null = null;

  constructor(
    private readonly tuning: CameraTuning,
    private readonly roomBounds: Rect,
    private readonly zones: CameraZones,
    start: { x: number; y: number },
  ) {
    this.x = start.x;
    this.y = start.y;
    this.zoom = tuning.defaultZoom;
    this.clampToBounds(roomBounds);
  }

  /** Khung nhìn hiện tại trong tọa độ thế giới. */
  view(): Rect {
    const w = this.tuning.viewWidthPx / this.zoom;
    const h = this.tuning.viewHeightPx / this.zoom;
    return { x: this.x - w * HALF, y: this.y - h * HALF, w, h };
  }

  step(deltaS: number, focus: CameraFocus): void {
    const t = this.tuning;
    if (this.override) {
      this.x = this.override.x;
      this.y = this.override.y;
      this.zoom = this.override.zoom;
      this.vx = 0;
      this.vy = 0;
      this.vz = 0;
      this.clampToBounds(this.roomBounds);
      return;
    }
    this.activeZone = this.zones.at({ x: focus.x, y: focus.y });
    const bounds = this.activeZone?.bounds ?? this.roomBounds;

    const zoomTarget = this.zoomOverride ?? this.activeZone?.zoom ?? t.defaultZoom;
    const z = smoothDamp(this.zoom, zoomTarget, this.vz, t.zoomSmoothTimeS, deltaS);
    this.zoom = z.value;
    this.vz = z.velocity;

    const look = smoothDamp(
      this.lookX,
      focus.facing * t.lookAheadPx,
      this.vLook,
      t.lookAheadSmoothTimeS,
      deltaS,
    );
    this.lookX = look.value;
    this.vLook = look.velocity;

    const targetX = focus.x + this.lookX;
    const targetY = focus.y - focus.bodyHeightPx * HALF + t.verticalOffsetPx;
    const nx = smoothDamp(this.x, targetX, this.vx, t.followSmoothTimeS, deltaS);
    const ny = smoothDamp(this.y, targetY, this.vy, t.followSmoothTimeS, deltaS);
    this.x = nx.value;
    this.vx = nx.velocity;
    this.y = ny.value;
    this.vy = ny.velocity;

    this.clampToBounds(bounds);
    // Bounds của vùng nhỏ hơn khung nhìn (lúc zoom chưa tới) có thể đẩy khung ra ngoài phòng.
    if (bounds !== this.roomBounds) this.clampToBounds(this.roomBounds);
  }

  /** Kẹp tâm để khung nhìn nằm trong bounds; bounds nhỏ hơn khung nhìn thì đặt giữa (FR4). */
  private clampToBounds(b: Rect): void {
    const halfW = (this.tuning.viewWidthPx / this.zoom) * HALF;
    const halfH = (this.tuning.viewHeightPx / this.zoom) * HALF;
    const cx = this.clampAxis(this.x, b.x, b.w, halfW);
    const cy = this.clampAxis(this.y, b.y, b.h, halfH);
    if (cx !== this.x) this.vx = 0;
    if (cy !== this.y) this.vy = 0;
    this.x = cx;
    this.y = cy;
  }

  private clampAxis(value: number, start: number, length: number, half: number): number {
    if (length <= half / HALF) return start + length * HALF;
    return Math.min(Math.max(value, start + half), start + length - half);
  }
}
