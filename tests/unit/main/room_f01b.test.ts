import { describe, expect, it } from 'vitest';
import cameraJson from '../../../data/camera/camera_tuning.json';
import inputJson from '../../../data/input_map.json';
import playerJson from '../../../data/player/player_tuning.json';
import roomJson from '../../../data/rooms/f01b_test_room.json';
import { CameraRig } from '../../../src/camera/camera_rig';
import { CameraZones } from '../../../src/camera/camera_zones';
import { ActionInput } from '../../../src/core/input/actions';
import { SolidWorld } from '../../../src/core/physics/solid_world';
import { loadCameraTuning } from '../../../src/data_types/camera_tuning';
import { validateInputMap } from '../../../src/data_types/input_map';
import { loadPlayerTuning } from '../../../src/data_types/player_tuning';
import { loadRoom } from '../../../src/data_types/room';
import { Player } from '../../../src/player/player';

const DT = 1 / 60;
const room = loadRoom(roomJson, 'f01b_test_room.json');
const camTuning = loadCameraTuning(cameraJson);
const tuning = loadPlayerTuning(playerJson);
const SECONDS = 60;

describe('F1B-TC-27 phòng thử F1b', () => {
  it('hợp lệ: 5760×1350, mọi vùng nằm trong phòng, có đủ bốn vùng', () => {
    expect(room.widthPx).toBe(5760);
    expect(room.heightPx).toBe(1350);
    expect(room.cameraZones.map((z) => z.id).sort()).toEqual([
      'cave',
      'cinema',
      'clearing',
      'wide',
    ]);
    for (const z of room.cameraZones) {
      expect(z.rect.x).toBeGreaterThanOrEqual(0);
      expect(z.rect.y).toBeGreaterThanOrEqual(0);
      expect(z.rect.x + z.rect.w).toBeLessThanOrEqual(room.widthPx);
      expect(z.rect.y + z.rect.h).toBeLessThanOrEqual(room.heightPx);
      if (z.bounds) {
        expect(z.bounds.x).toBeGreaterThanOrEqual(0);
        expect(z.bounds.x + z.bounds.w).toBeLessThanOrEqual(room.widthPx);
        expect(z.bounds.y + z.bounds.h).toBeLessThanOrEqual(room.heightPx);
      }
    }
  });

  it('Lam chạy hết phòng; camera luôn trong phòng; zoom, letterbox đúng ở từng vùng', () => {
    const input = new ActionInput(validateInputMap(inputJson));
    const player = new Player(tuning, input, new SolidWorld(room.solids), room.spawn);
    const rig = new CameraRig(
      camTuning,
      { x: 0, y: 0, w: room.widthPx, h: room.heightPx },
      new CameraZones(room.cameraZones),
      room.spawn,
    );
    input.setKey('KeyD', true);
    const zonesSeen = new Set<string>();
    for (let i = 0; i < 30 * SECONDS; i++) {
      player.step(DT);
      rig.step(DT, {
        x: player.body.x,
        y: player.body.y,
        facing: player.facing,
        bodyHeightPx: player.body.h,
      });
      if (rig.activeZone) zonesSeen.add(rig.activeZone.id);
      const v = rig.view();
      expect(v.x).toBeGreaterThanOrEqual(-1e-6);
      expect(v.y).toBeGreaterThanOrEqual(-1e-6);
      expect(v.x + v.w).toBeLessThanOrEqual(room.widthPx + 1e-6);
      expect(v.y + v.h).toBeLessThanOrEqual(room.heightPx + 1e-6);
    }
    expect(player.body.x).toBeGreaterThan(room.widthPx - 200);
    expect([...zonesSeen].sort()).toEqual(['cave', 'cinema', 'clearing', 'wide']);
  });
});
