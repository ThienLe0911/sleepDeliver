import { describe, expect, it } from 'vitest';
import cameraJson from '../../../data/camera/camera_tuning.json';
import boJson from '../../../data/companion/companion_bo.json';
import {
  loadCameraTuning,
  validateCameraTuning,
  type CameraTuning,
} from '../../../src/data_types/camera_tuning';
import {
  loadCompanionTuning,
  validateCompanionTuning,
  type CompanionTuning,
} from '../../../src/data_types/companion_tuning';
import { loadRoom } from '../../../src/data_types/room';

const cam = loadCameraTuning(cameraJson);
const bo = loadCompanionTuning(boJson);

describe('F1B-TC-20 dữ liệu thật hợp lệ', () => {
  it('camera và Bơ', () => {
    expect(validateCameraTuning(cam)).toEqual([]);
    expect(validateCompanionTuning(bo)).toEqual([]);
  });
});

describe('F1B-TC-21 trường sai báo lỗi nêu tên trường', () => {
  const bad: [string, Partial<CameraTuning>][] = [
    ['defaultZoom', { defaultZoom: 0 }],
    ['followSmoothTimeS', { followSmoothTimeS: -0.1 }],
    ['letterboxAspect', { letterboxAspect: 16 / 9 }],
    ['lookAheadPx', { lookAheadPx: -1 }],
    ['viewWidthPx', { viewWidthPx: 0 }],
    ['viewHeightPx', { viewHeightPx: 0 }],
  ];
  for (const [name, patch] of bad) {
    it(`camera: ${name}`, () => {
      expect(validateCameraTuning({ ...cam, ...patch }).some((e) => e.includes(name))).toBe(true);
    });
  }
  const badBo: [string, Partial<CompanionTuning>][] = [
    ['bobPeriodS', { bobPeriodS: 0 }],
    ['maxDistancePx', { maxDistancePx: 0 }],
    ['followSmoothTimeS', { followSmoothTimeS: -1 }],
  ];
  for (const [name, patch] of badBo) {
    it(`Bơ: ${name}`, () => {
      expect(validateCompanionTuning({ ...bo, ...patch }).some((e) => e.includes(name))).toBe(true);
    });
  }
  const room = (zone: unknown): unknown => ({
    id: 'r',
    widthPx: 100,
    heightPx: 100,
    spawn: { x: 0, y: 0 },
    solids: [],
    cameraZones: [zone],
  });
  it('vùng w = 0 hoặc zoom = 0 bị từ chối', () => {
    expect(() => loadRoom(room({ id: 'a', rect: { x: 0, y: 0, w: 0, h: 5 } }), 'r.json')).toThrow(
      /rect w và h/,
    );
    expect(() =>
      loadRoom(room({ id: 'a', rect: { x: 0, y: 0, w: 5, h: 5 }, zoom: 0 }), 'r.json'),
    ).toThrow(/zoom phải > 0/);
  });
  it('phòng F1a (không có cameraZones) vẫn nạp được', () => {
    const r = loadRoom({ id: 'r', widthPx: 1, heightPx: 1, spawn: { x: 0, y: 0 }, solids: [] });
    expect(r.cameraZones).toEqual([]);
  });
});
