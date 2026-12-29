import { describe, expect, it } from 'vitest';
import raw from '../../../data/audio/music_rain_station.json';
import mossRaw from '../../../data/audio/music_lantern_moss.json';
import {
  LAYERS,
  loadMusicSet,
  noteEvents,
  SET_IDS,
  validateMusicSet,
  type MusicSetData,
  type MusicSetId,
} from '../../../src/data_types/music_set';

const music = loadMusicSet(raw);
const moss = loadMusicSet(mossRaw);
const SONGS = [
  ['Khu 1', music],
  ['Khu 2', moss],
] as const;
const LOOP_BARS = 16;

/** Các nốt đang vang ở từng nửa phách, kèm bè của nó. */
function soundingAt(
  music: MusicSetData,
  set: MusicSetId,
  beat: number,
): { midi: number; part: string }[] {
  const out: { midi: number; part: string }[] = [];
  for (const layer of LAYERS)
    music.sets[set][layer].parts.forEach((p, i) => {
      if (p.gain === 0) return;
      const cycle = p.notes.length * p.noteBeats;
      const at = beat % cycle;
      for (const e of noteEvents(p)) {
        const from = e.step * p.noteBeats;
        if (at >= from && at < from + e.steps * p.noteBeats)
          for (const midi of e.midi) out.push({ midi, part: `${layer}${i}` });
      }
    });
  return out;
}

describe('Nhạc rừng (F29)', () => {
  it('F29-TC-01 F30-TC-05 bè khớp vòng 16 ô nhịp, trường sai báo tên', () => {
    for (const [, song] of SONGS)
      for (const s of SET_IDS)
        for (const l of LAYERS)
          for (const p of song.sets[s][l].parts)
            expect(
              (LOOP_BARS * song.beatsPerBar) % (p.notes.length * p.noteBeats),
              `${s}.${l}.${p.instrument}`,
            ).toBe(0);
    const bad = structuredClone(music);
    bad.instruments['pad']!.attackS = 0;
    bad.sets.restless.BASE.parts[0]!.instrument = 'kazoo';
    bad.sets.restless.MELODY.parts[0]!.notes = [-2, 200];
    bad.space.reverbS = 0;
    const errors = validateMusicSet(bad).join(' ');
    for (const s of ['instruments.pad.attackS', 'kazoo', 'MELODY.parts[0].notes', 'space.reverbS'])
      expect(errors).toContain(s);
  });

  const pairs = SONGS.flatMap(([name, song]) => SET_IDS.map((set) => [name, set, song] as const));
  it.each(pairs)('F29-TC-02 F30-TC-05 %s, bộ %s không có nửa cung chói', (_, set, song) => {
    for (let beat = 0; beat < LOOP_BARS * song.beatsPerBar; beat += 0.5) {
      const notes = soundingAt(song, set, beat);
      for (const a of notes)
        for (const b of notes)
          expect(
            b.midi - a.midi,
            `phách ${beat}: ${a.part} ${a.midi}, ${b.part} ${b.midi}`,
          ).not.toBe(1);
    }
  });

  it('F29-TC-02 họa âm cao tắt dần, không còn sóng gắt', () => {
    for (const [id, i] of [
      ...Object.entries(music.instruments),
      ...Object.entries(moss.instruments),
    ])
      expect(
        i.harmonics.slice(1).reduce((a, b) => a + b, 0),
        id,
      ).toBeLessThan(0.8);
  });

  it('F29-TC-03 dấu nối kéo dài, dấu nghỉ cắt, hợp âm giữ nguyên', () => {
    const part = {
      instrument: 'pad',
      gain: 1,
      noteBeats: 1,
      notes: [60, -2, -1, -2, [60, 64], -2],
    };
    expect(noteEvents(part)).toEqual([
      { step: 0, steps: 2, midi: [60] },
      { step: 4, steps: 2, midi: [60, 64] },
    ]);
  });
});
