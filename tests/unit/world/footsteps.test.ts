import { describe, expect, it } from 'vitest';
import footstepJson from '../../../data/audio/footstep_tuning.json';
import sfxJson from '../../../data/audio/sfx_bank.json';
import plainRoom from '../../../data/rooms/f01b_test_room.json';
import {
  loadFootstepTuning,
  validateFootstepTuning,
} from '../../../src/data_types/footstep_tuning';
import { loadRoom, type RoomSurfaceData } from '../../../src/data_types/room';
import { SFX_CUE_IDS, loadSfxBank } from '../../../src/data_types/sfx_bank';
import { FootstepTracker, FOOTSTEP_CUE } from '../../../src/world/footsteps';
import { surfaceAt } from '../../../src/world/surface';

const TUNING = loadFootstepTuning(footstepJson);
const STEP = TUNING.stepDistancePx;
const TOL = TUNING.surfaceToleranceYPx;
const rect = (x: number, y: number, w: number, h = 80) => ({ x, y, w, h });
const PUDDLE: RoomSurfaceData = { id: 'p', rect: rect(1000, 1270, 500), kind: 'puddle' };

describe('Room.surfaces (F15 FR1)', () => {
  const base = (): Record<string, unknown> => structuredClone(plainRoom) as Record<string, unknown>;

  it('F15-TC-01 phòng không có surfaces vẫn hợp lệ, mặc định rỗng', () => {
    expect(loadRoom(base()).surfaces).toEqual([]);
  });

  it('F15-TC-01 đọc đúng surfaces; mỗi lỗi báo đúng tên trường', () => {
    const ok = base();
    ok['surfaces'] = [{ id: 'a', rect: rect(0, 1270, 100), kind: 'puddle' }];
    expect(loadRoom(ok).surfaces).toEqual([{ id: 'a', rect: rect(0, 1270, 100), kind: 'puddle' }]);
    const bad = (surfaces: unknown): string => {
      const r = base();
      r['surfaces'] = surfaces;
      try {
        loadRoom(r, 'r.json');
      } catch (e) {
        return (e as Error).message;
      }
      return '';
    };
    expect(bad([{ id: 'a', rect: rect(0, 0, 0), kind: 'floor' }])).toContain('surfaces[0].rect');
    expect(bad([{ id: 'a', rect: rect(0, 0, 10), kind: 'lava' }])).toContain('surfaces[0].kind');
    expect(bad([{ rect: rect(0, 0, 10), kind: 'floor' }])).toContain('surfaces[0].id');
    const dup = { id: 'a', rect: rect(0, 0, 10), kind: 'floor' };
    expect(bad([dup, dup])).toContain('surfaces[1].id trùng');
  });
});

describe('surfaceAt (F15 FR2)', () => {
  it('F15-TC-02 trong vùng đúng loại, ngoài vùng là floor', () => {
    expect(surfaceAt([PUDDLE], 1200, 1270, TOL)).toBe('puddle');
    expect(surfaceAt([PUDDLE], 999, 1270, TOL)).toBe('floor');
    expect(surfaceAt([PUDDLE], 1500, 1270, TOL)).toBe('floor');
    expect(surfaceAt([], 1200, 1270, TOL)).toBe('floor');
  });

  it('F15-TC-02 dung sai y phía trên; ngoài dung sai là floor', () => {
    expect(surfaceAt([PUDDLE], 1200, 1270 - TOL, TOL)).toBe('puddle');
    expect(surfaceAt([PUDDLE], 1200, 1270 - TOL - 1, TOL)).toBe('floor');
    expect(surfaceAt([PUDDLE], 1200, 1270 + 81, TOL)).toBe('floor');
  });

  it('F15-TC-02 vùng chồng nhau: vùng khai báo sau thắng', () => {
    const floor: RoomSurfaceData = { id: 'f', rect: rect(1100, 1270, 100), kind: 'floor' };
    expect(surfaceAt([PUDDLE, floor], 1150, 1270, TOL)).toBe('floor');
    expect(surfaceAt([floor, PUDDLE], 1150, 1270, TOL)).toBe('puddle');
  });
});

describe('FootstepTracker (F15 FR3)', () => {
  const run = (t: FootstepTracker, x: number, y = 1270, on = true, running = true) =>
    t.step({ x, y, onFloor: on, running });

  it('F15-TC-03 tiếng đầu theo startFraction; sau đó mỗi stepDistancePx một tiếng', () => {
    const t = new FootstepTracker(TUNING, []);
    run(t, 0); // tick đầu chỉ ghi mốc
    const firstAt = STEP * (1 - TUNING.startFraction);
    expect(run(t, firstAt - 1)).toBeNull();
    expect(run(t, firstAt + 1)).toBe('footstepFloor');
    expect(run(t, firstAt + STEP - 2)).toBeNull();
    expect(run(t, firstAt + STEP + 2)).toBe('footstepFloor');
  });

  it('F15-TC-03 đứng yên, trên không, không ở trạng thái chạy: im lặng và đặt lại', () => {
    const t = new FootstepTracker(TUNING, []);
    run(t, 0);
    for (let i = 1; i <= 10; i++) expect(run(t, i * 100, 1270, false, true)).toBeNull();
    for (let i = 1; i <= 10; i++) expect(run(t, i * 100, 1270, true, false)).toBeNull();
    for (let i = 0; i < 10; i++) expect(run(t, 5000)).toBeNull(); // đứng yên
  });

  it('F15-TC-03 phần dư được giữ, không mất khi đi nhanh', () => {
    const t = new FootstepTracker(TUNING, []);
    run(t, 0);
    let steps = 0;
    const total = STEP * 10;
    for (let x = 10; x <= total; x += 10) if (run(t, x)) steps += 1;
    // 10 quãng + phần tích sẵn lúc bắt đầu: 10 hoặc 11 tiếng, không hơn không kém.
    expect(steps).toBeGreaterThanOrEqual(10);
    expect(steps).toBeLessThanOrEqual(11);
  });

  it('F15-TC-03 reset() đặt lại; chạy lại sau khi dừng bắt đầu từ startFraction', () => {
    const t = new FootstepTracker(TUNING, []);
    run(t, 0);
    run(t, STEP * 0.4);
    t.reset();
    run(t, 2000);
    expect(run(t, 2000 + STEP * (1 - TUNING.startFraction) - 1)).toBeNull();
    expect(run(t, 2000 + STEP * (1 - TUNING.startFraction) + 1)).toBe('footstepFloor');
  });

  it('F15-TC-04 loại tiếng khớp mặt đất tại chân khi đi qua ranh giới vùng', () => {
    const t = new FootstepTracker(TUNING, [PUDDLE]);
    run(t, 700);
    const cues: string[] = [];
    for (let x = 710; x <= 1700; x += 10) {
      const c = run(t, x);
      if (c) cues.push(`${x < 1000 || x >= 1500 ? 'floor' : 'puddle'}:${c}`);
    }
    expect(cues.length).toBeGreaterThan(4);
    for (const c of cues) {
      const [kind, cue] = c.split(':');
      expect(cue).toBe(FOOTSTEP_CUE[kind as 'floor' | 'puddle']);
    }
    expect(cues.some((c) => c.startsWith('puddle'))).toBe(true);
    expect(cues.some((c) => c.startsWith('floor'))).toBe(true);
  });
});

describe('Dữ liệu bước chân (F15 FR4, FR5)', () => {
  it('F15-TC-05 thông số hợp lệ, validate() bắt từng lỗi', () => {
    expect(validateFootstepTuning(TUNING)).toEqual([]);
    expect(validateFootstepTuning({ ...TUNING, stepDistancePx: 0 }).join()).toContain(
      'stepDistancePx',
    );
    expect(validateFootstepTuning({ ...TUNING, startFraction: 1 }).join()).toContain(
      'startFraction',
    );
    expect(validateFootstepTuning({ ...TUNING, surfaceToleranceYPx: -1 }).join()).toContain(
      'surfaceToleranceYPx',
    );
  });

  it('F15-TC-05 bank đủ 14 cue gồm hai cue bước chân; cue của mỗi loại mặt đất có trong bank', () => {
    const bank = loadSfxBank(sfxJson);
    expect(bank.cues).toHaveLength(SFX_CUE_IDS.length);
    expect(SFX_CUE_IDS).toHaveLength(14);
    const ids = new Set(bank.cues.map((c) => c.id as string));
    for (const cue of Object.values(FOOTSTEP_CUE)) expect(ids.has(cue)).toBe(true);
  });
});
