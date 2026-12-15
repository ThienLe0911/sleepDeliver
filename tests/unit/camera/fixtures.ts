import { CameraRig, type CameraFocus } from '../../../src/camera/camera_rig';
import { CameraZones } from '../../../src/camera/camera_zones';
import type { Rect } from '../../../src/core/physics/solid_world';
import type { CameraTuning } from '../../../src/data_types/camera_tuning';
import type { CameraZoneData } from '../../../src/data_types/room';

export const DT = 1 / 60;

/** Tuning cố định cho test, độc lập với data/. */
export const CAM: CameraTuning = {
  followSmoothTimeS: 0.35,
  lookAheadPx: 180,
  lookAheadSmoothTimeS: 0.5,
  verticalOffsetPx: -80,
  zoomSmoothTimeS: 0.6,
  defaultZoom: 1,
  letterboxDurationS: 0.8,
  letterboxAspect: 21 / 9,
  viewWidthPx: 1920,
  viewHeightPx: 1080,
};

export const ROOM: Rect = { x: 0, y: 0, w: 5760, h: 1080 };
export const BODY_H = 160;

export function focus(x: number, y = 1000, facing: -1 | 1 = 1): CameraFocus {
  return { x, y, facing, bodyHeightPx: BODY_H };
}

export function makeRig(
  opts: {
    tuning?: Partial<CameraTuning>;
    bounds?: Rect;
    zones?: CameraZoneData[];
    start?: { x: number; y: number };
  } = {},
): CameraRig {
  return new CameraRig(
    { ...CAM, ...opts.tuning },
    opts.bounds ?? ROOM,
    new CameraZones(opts.zones ?? []),
    opts.start ?? { x: 960, y: 540 },
  );
}

export function zone(id: string, rect: Rect, extra: Partial<CameraZoneData> = {}): CameraZoneData {
  return { id, rect, letterbox: false, ...extra };
}
