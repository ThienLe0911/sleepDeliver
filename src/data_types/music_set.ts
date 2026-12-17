import { asArray, asNumber, asObject, asString, field } from '../core/data/validate';

export const LAYERS = ['BASE', 'MELODY', 'RHYTHM', 'TENSION'] as const;
export type MusicLayer = (typeof LAYERS)[number];
export const SET_IDS = ['restless', 'asleep'] as const;
export type MusicSetId = (typeof SET_IDS)[number];
export const WAVES = ['sine', 'triangle', 'square', 'sawtooth'] as const;
export type MusicWave = (typeof WAVES)[number];

export interface MusicLayerData {
  wave: MusicWave;
  /** Âm lượng nốt trong lớp, [0, 1]. */
  gain: number;
  /** Độ dài một nốt tính bằng phách. */
  noteBeats: number;
  /** Nốt MIDI; -1 là nghỉ. Chu kỳ lặp lại liên tục. */
  notes: number[];
}

/** Nhạc phân lớp cho một khu (F6b FR1). */
export interface MusicSetData {
  bpm: number;
  beatsPerBar: number;
  masterGain: number;
  /** Hệ số master khi ngồi ghế (0,7 = giảm 30%). */
  benchDuckFactor: number;
  layerFadeS: number;
  setFadeS: number;
  sets: Record<MusicSetId, Record<MusicLayer, MusicLayerData>>;
}

const MIDI_MAX = 127;
const REST = -1;

export function validateMusicSet(d: MusicSetData): string[] {
  const e: string[] = [];
  if (!(d.bpm > 0)) e.push('bpm phải > 0');
  if (!Number.isInteger(d.beatsPerBar) || d.beatsPerBar < 1)
    e.push('beatsPerBar phải là số nguyên >= 1');
  if (!(d.masterGain >= 0 && d.masterGain <= 1)) e.push('masterGain phải thuộc [0, 1]');
  if (!(d.benchDuckFactor >= 0 && d.benchDuckFactor <= 1))
    e.push('benchDuckFactor phải thuộc [0, 1]');
  if (!(d.layerFadeS >= 0)) e.push('layerFadeS phải >= 0');
  if (!(d.setFadeS >= 0)) e.push('setFadeS phải >= 0');
  for (const s of SET_IDS) {
    for (const l of LAYERS) {
      const p = `sets.${s}.${l}`;
      const ld = d.sets[s][l];
      if (!WAVES.includes(ld.wave)) e.push(`${p}.wave không hợp lệ`);
      if (!(ld.gain >= 0 && ld.gain <= 1)) e.push(`${p}.gain phải thuộc [0, 1]`);
      if (!(ld.noteBeats > 0)) e.push(`${p}.noteBeats phải > 0`);
      if (ld.notes.length === 0) e.push(`${p}.notes không được rỗng`);
      if (ld.notes.some((n) => !Number.isInteger(n) || n < REST || n > MIDI_MAX)) {
        e.push(`${p}.notes phải là số nguyên trong [-1, 127]`);
      }
    }
  }
  return e;
}

export function loadMusicSet(raw: unknown, file = 'music.json'): MusicSetData {
  const o = asObject(raw, file, '$');
  const num = (k: string): number => asNumber(field(o, k, file, '$'), file, `$.${k}`);
  const setsRaw = asObject(field(o, 'sets', file, '$'), file, '$.sets');
  const sets = {} as MusicSetData['sets'];
  for (const s of SET_IDS) {
    const so = asObject(field(setsRaw, s, file, '$.sets'), file, `$.sets.${s}`);
    const layers = {} as Record<MusicLayer, MusicLayerData>;
    for (const l of LAYERS) {
      const p = `$.sets.${s}.${l}`;
      const lo = asObject(field(so, l, file, `$.sets.${s}`), file, p);
      layers[l] = {
        wave: asString(field(lo, 'wave', file, p), file, `${p}.wave`) as MusicWave,
        gain: asNumber(field(lo, 'gain', file, p), file, `${p}.gain`),
        noteBeats: asNumber(field(lo, 'noteBeats', file, p), file, `${p}.noteBeats`),
        notes: asArray(field(lo, 'notes', file, p), file, `${p}.notes`).map((n, i) =>
          asNumber(n, file, `${p}.notes[${i}]`),
        ),
      };
    }
    sets[s] = layers;
  }
  const data: MusicSetData = {
    bpm: num('bpm'),
    beatsPerBar: num('beatsPerBar'),
    masterGain: num('masterGain'),
    benchDuckFactor: num('benchDuckFactor'),
    layerFadeS: num('layerFadeS'),
    setFadeS: num('setFadeS'),
    sets,
  };
  const errors = validateMusicSet(data);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return data;
}
