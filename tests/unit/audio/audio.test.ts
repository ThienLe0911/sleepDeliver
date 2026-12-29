import { describe, expect, it } from 'vitest';
import musicJson from '../../../data/audio/music_rain_station.json';
import { AudioDirector } from '../../../src/audio/audio_director';
import { FakeBackend, type BackendCall } from '../../../src/audio/audio_backend';
import { nextBoundary } from '../../../src/audio/quantize';
import { loadMusicSet, validateMusicSet } from '../../../src/data_types/music_set';
import { ZoneState } from '../../../src/zones/zone_state_machine';

const music = loadMusicSet(musicJson, 'music_rain_station.json');
const BEAT = 60 / music.bpm;
const BAR = BEAT * music.beatsPerBar;

describe('MusicSetData (F6B T1)', () => {
  it('F6B-TC-01 dữ liệu thật hợp lệ', () => {
    expect(validateMusicSet(music)).toEqual([]);
    expect(music.bpm).toBe(76);
  });
  it('F6B-TC-01 trường sai bị báo kèm tên', () => {
    const bad = (patch: object): string => validateMusicSet({ ...music, ...patch }).join(' ');
    expect(bad({ bpm: 0 })).toContain('bpm');
    expect(bad({ benchDuckFactor: 2 })).toContain('benchDuckFactor');
    expect(bad({ masterGain: -1 })).toContain('masterGain');
    const sets = structuredClone(music.sets);
    sets.asleep.RHYTHM.parts[0]!.notes = [];
    expect(validateMusicSet({ ...music, sets }).join(' ')).toContain(
      'sets.asleep.RHYTHM.parts[0].notes',
    );
  });
  it('F6B-TC-01 thiếu lớp bị từ chối kèm tên', () => {
    const raw = structuredClone(musicJson) as unknown as {
      sets: { asleep: Record<string, unknown> };
    };
    delete raw.sets.asleep['TENSION'];
    expect(() => loadMusicSet(raw, 'x.json')).toThrow(/sets\.asleep\.TENSION/);
  });
});

describe('nextBoundary (F6B T2)', () => {
  const near = (a: number, b: number): void => expect(a).toBeCloseTo(b, 6);
  it('F6B-TC-02 giữa phách → phách kế', () => {
    near(nextBoundary(BEAT * 2.4, 0, music.bpm, 4, 'beat'), BEAT * 3);
  });
  it('F6B-TC-02 đúng mốc → mốc kế tiếp', () => {
    near(nextBoundary(BEAT * 2, 0, music.bpm, 4, 'beat'), BEAT * 3);
    near(nextBoundary(BEAT * 2 + 0.0005, 0, music.bpm, 4, 'beat'), BEAT * 3);
    near(nextBoundary(BAR, 0, music.bpm, 4, 'bar'), BAR * 2);
  });
  it('F6B-TC-02 ô nhịp, có gốc lệch, trước gốc', () => {
    near(nextBoundary(BAR * 1.5 + 10, 10, music.bpm, 4, 'bar'), 10 + BAR * 2);
    near(nextBoundary(3, 10, music.bpm, 4, 'beat'), 10 - BEAT * Math.floor((10 - 3) / BEAT));
  });
});

const layers = (calls: BackendCall[]): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const c of calls) if (c.kind === 'layer') out[c.layer] = c.gain;
  return out;
};

function make(zone: 0 | 1 | 2 = 0, originS = 0.37) {
  const be = new FakeBackend(originS);
  be.nowS = originS + BEAT * 0.4;
  const d = new AudioDirector(be, music, zone);
  const mark = be.calls.length;
  return { be, d, mark, since: (): BackendCall[] => be.calls.slice(mark) };
}

describe('AudioDirector (F6B T3)', () => {
  it('F6B-TC-03 bảng lớp ban đầu khu RESTLESS: BASE, MELODY, TENSION bật, RHYTHM tắt', () => {
    const be = new FakeBackend(0);
    new AudioDirector(be, music, ZoneState.RESTLESS);
    expect(layers(be.calls)).toEqual({ BASE: 1, MELODY: 1, RHYTHM: 0, TENSION: 1 });
  });

  it.each([
    // sitting, aggro, zone, boss → BASE, MELODY, RHYTHM, TENSION
    [false, 0, 0, false, [1, 1, 0, 1]],
    [false, 2, 0, false, [1, 1, 1, 1]],
    [false, 2, 2, false, [1, 1, 1, 0]],
    [false, 0, 2, true, [1, 0, 0, 1]],
    [false, 1, 1, true, [1, 0, 1, 1]],
    [true, 3, 0, true, [1, 0, 0, 0]],
    [true, 0, 2, false, [1, 0, 0, 0]],
  ] as const)('F6B-TC-03 ngồi=%s aggro=%i khu=%i boss=%s', (sit, aggro, zone, boss, want) => {
    const be = new FakeBackend(0);
    const d = new AudioDirector(be, music, ZoneState.ASLEEP);
    d.setZoneState(zone);
    d.setSitting(sit);
    d.setAggroCount(aggro);
    d.setBossFight(boss);
    be.nowS = 100.2;
    d.update();
    const g = layers(be.calls);
    expect([g['BASE'], g['MELODY'], g['RHYTHM'], g['TENSION']]).toEqual([...want]);
  });

  it('F6B-TC-04 đổi lớp hẹn tại phách kế, fadeS đúng; không đổi thì không phát lệnh', () => {
    const s = make();
    s.d.setAggroCount(1);
    s.d.update();
    const calls = s.since();
    expect(calls).toHaveLength(1);
    const c = calls[0]!;
    expect(c).toMatchObject({ kind: 'layer', layer: 'RHYTHM', gain: 1, fadeS: music.layerFadeS });
    if (c.kind === 'layer') expect(c.atS).toBeCloseTo(0.37 + BEAT, 6);
    s.d.update();
    expect(s.since()).toHaveLength(1);
  });

  it('F6B-TC-05 ngồi: chỉ BASE và master × duck, hẹn phách kế; đứng dậy trả lại', () => {
    const s = make();
    s.d.setSitting(true);
    s.d.update();
    const sit = s.since();
    expect(layers(sit)).toEqual({ MELODY: 0, TENSION: 0 });
    const master = sit.find((c) => c.kind === 'master');
    expect(master).toMatchObject({ gain: music.masterGain * music.benchDuckFactor });
    for (const c of sit) if (c.kind !== 'set') expect(c.atS).toBeCloseTo(0.37 + BEAT, 6);
    s.d.setSitting(false);
    s.d.update();
    const up = s.since().slice(sit.length);
    expect(layers(up)).toEqual({ MELODY: 1, TENSION: 1 });
    expect(up.find((c) => c.kind === 'master')).toMatchObject({ gain: music.masterGain });
  });

  it('F6B-TC-06 vào TRANSITIONING: switchSet asleep đúng ô nhịp kế, không phát lại, không chuyển ngược', () => {
    const s = make();
    s.be.nowS = 0.37 + BAR * 1.3;
    s.d.setZoneState(ZoneState.TRANSITIONING);
    s.d.setZoneState(ZoneState.ASLEEP);
    const sets = s.since().filter((c) => c.kind === 'set');
    expect(sets).toHaveLength(1);
    const c = sets[0]!;
    expect(c).toMatchObject({ set: 'asleep', fadeS: music.setFadeS });
    if (c.kind === 'set') expect(c.atS).toBeCloseTo(0.37 + BAR * 2, 6);
    s.d.update();
    expect(layers(s.since())['TENSION']).toBe(0);
    s.d.setZoneState(ZoneState.RESTLESS);
    expect(s.since().filter((x) => x.kind === 'set')).toHaveLength(1);
  });

  it('F6B-TC-07 khởi tạo khi khu đã ASLEEP: asleep ngay, TENSION tắt', () => {
    const s = make(ZoneState.ASLEEP);
    expect(s.be.calls[0]).toMatchObject({ kind: 'set', set: 'asleep', fadeS: 0 });
    expect(s.be.calls[0]!.atS).toBe(s.be.nowS);
    expect(layers(s.be.calls)['TENSION']).toBe(0);
  });
});

describe('Âm lượng nhạc người chơi (F9 T2)', () => {
  const masters = (calls: BackendCall[]): number[] =>
    calls.filter((c) => c.kind === 'master').map((c) => (c as { gain: number }).gain);

  it('F9-TC-03 nhân vào gain tổng, áp dụng ngay (atS = now), cả khi ngồi ghế', () => {
    const { be, d, since } = make();
    d.setUserMusicVolume(0.5, 0.1);
    const last = since()
      .filter((c) => c.kind === 'master')
      .at(-1)!;
    expect(last).toMatchObject({ gain: music.masterGain * 0.5, atS: be.nowS, fadeS: 0.1 });
    d.setSitting(true);
    d.update();
    expect(masters(since()).at(-1)).toBeCloseTo(music.masterGain * music.benchDuckFactor * 0.5);
    d.setUserMusicVolume(0, 0);
    expect(masters(since()).at(-1)).toBe(0);
    d.setUserMusicVolume(1, 0);
    d.setSitting(false);
    d.update();
    expect(masters(since()).at(-1)).toBeCloseTo(music.masterGain);
  });

  it('F9-TC-03 đặt lại cùng giá trị thì không phát lệnh thừa', () => {
    const { d, since } = make();
    d.setUserMusicVolume(1, 0);
    expect(masters(since())).toEqual([]);
  });
});
