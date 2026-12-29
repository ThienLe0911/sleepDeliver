import { asArray, asNumber, asObject, asString, field } from '../core/data/validate';

export const LAYERS = ['BASE', 'MELODY', 'RHYTHM', 'TENSION'] as const;
export type MusicLayer = (typeof LAYERS)[number];
export const SET_IDS = ['restless', 'asleep'] as const;
export type MusicSetId = (typeof SET_IDS)[number];

/** Nhạc cụ tổng hợp (F29 FR2). */
export interface InstrumentData {
  /** Độ lớn các họa âm, từ âm gốc trở lên. */
  harmonics: number[];
  attackS: number;
  releaseS: number;
  /** Thời gian tắt của tiếng gảy; 0 là tiếng ngân suốt nốt. */
  decayS: number;
  /** Lệch hai sóng ngược chiều cho tiếng dày; 0 là một sóng. */
  detuneCents: number;
  vibratoCents: number;
  cutoffHz: number;
}

/** Nốt MIDI, hợp âm, `REST` hoặc `TIE`. */
export type NoteEntry = number | number[];

export interface MusicPartData {
  instrument: string;
  /** Âm lượng một nốt, [0, 1]. */
  gain: number;
  /** Độ dài một ô nốt tính bằng phách. */
  noteBeats: number;
  /** Chu kỳ lặp lại liên tục. */
  notes: NoteEntry[];
}

export interface MusicLayerData {
  parts: MusicPartData[];
}

/** Không gian chung của nhạc (F29 FR3). */
export interface MusicSpaceData {
  reverbS: number;
  reverbMix: number;
  lowpassHz: number;
  busGain: number;
}

/** Nhạc phân lớp cho một khu (F6b FR1, F29). */
export interface MusicSetData {
  bpm: number;
  beatsPerBar: number;
  masterGain: number;
  /** Hệ số master khi ngồi ghế (0,7 = giảm 30%). */
  benchDuckFactor: number;
  layerFadeS: number;
  setFadeS: number;
  space: MusicSpaceData;
  instruments: Record<string, InstrumentData>;
  sets: Record<MusicSetId, Record<MusicLayer, MusicLayerData>>;
}

const MIDI_MAX = 127;
export const REST = -1;
/** Kéo dài nốt trước thêm một ô. */
export const TIE = -2;

export interface NoteEvent {
  /** Vị trí trong chu kỳ, tính bằng ô nốt. */
  step: number;
  steps: number;
  midi: number[];
}

/** Trải một bè thành các nốt có độ dài: dấu nối kéo dài nốt trước, không vắt qua chu kỳ. */
export function noteEvents(part: MusicPartData): NoteEvent[] {
  const out: NoteEvent[] = [];
  let open: NoteEvent | null = null;
  part.notes.forEach((n, step) => {
    if (n === TIE) {
      if (open) open.steps += 1;
      return;
    }
    open = n === REST ? null : { step, steps: 1, midi: Array.isArray(n) ? n : [n] };
    if (open) out.push(open);
  });
  return out;
}

function validateInstrument(id: string, i: InstrumentData): string[] {
  const e: string[] = [];
  const p = `instruments.${id}`;
  if (i.harmonics.length === 0 || i.harmonics.some((h) => !(h >= 0 && h <= 1)))
    e.push(`${p}.harmonics phải có ít nhất một số, mỗi số thuộc [0, 1]`);
  if (!(i.attackS > 0)) e.push(`${p}.attackS phải > 0`);
  if (!(i.releaseS > 0)) e.push(`${p}.releaseS phải > 0`);
  for (const k of ['decayS', 'detuneCents', 'vibratoCents'] as const)
    if (!(i[k] >= 0)) e.push(`${p}.${k} phải >= 0`);
  if (!(i.cutoffHz > 0)) e.push(`${p}.cutoffHz phải > 0`);
  return e;
}

function validatePart(p: string, d: MusicSetData, part: MusicPartData): string[] {
  const e: string[] = [];
  if (!d.instruments[part.instrument]) e.push(`${p}.instrument: không có "${part.instrument}"`);
  if (!(part.gain >= 0 && part.gain <= 1)) e.push(`${p}.gain phải thuộc [0, 1]`);
  if (!(part.noteBeats > 0)) e.push(`${p}.noteBeats phải > 0`);
  if (part.notes.length === 0) e.push(`${p}.notes không được rỗng`);
  const midi = (n: number): boolean => Number.isInteger(n) && n >= 0 && n <= MIDI_MAX;
  const ok = (n: NoteEntry): boolean =>
    Array.isArray(n) ? n.length > 0 && n.every(midi) : n === REST || n === TIE || midi(n);
  if (!part.notes.every(ok)) e.push(`${p}.notes: nốt nguyên [0, 127], hợp âm, -1 hoặc -2`);
  if (part.notes[0] === TIE) e.push(`${p}.notes: không được mở đầu bằng dấu nối`);
  return e;
}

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
  if (!(d.space.reverbS > 0)) e.push('space.reverbS phải > 0');
  if (!(d.space.reverbMix >= 0 && d.space.reverbMix <= 1))
    e.push('space.reverbMix phải thuộc [0, 1]');
  if (!(d.space.lowpassHz > 0)) e.push('space.lowpassHz phải > 0');
  if (!(d.space.busGain > 0)) e.push('space.busGain phải > 0');
  for (const [id, i] of Object.entries(d.instruments)) e.push(...validateInstrument(id, i));
  for (const s of SET_IDS) {
    for (const l of LAYERS) {
      const p = `sets.${s}.${l}.parts`;
      const parts = d.sets[s][l].parts;
      if (parts.length === 0) e.push(`${p} không được rỗng`);
      parts.forEach((part, i) => e.push(...validatePart(`${p}[${i}]`, d, part)));
    }
  }
  return e;
}

export function loadMusicSet(raw: unknown, file = 'music.json'): MusicSetData {
  const o = asObject(raw, file, '$');
  const nums = (src: Record<string, unknown>, path: string): ((k: string) => number) => {
    return (k) => asNumber(field(src, k, file, path), file, `${path}.${k}`);
  };
  const num = nums(o, '$');
  const space = nums(asObject(field(o, 'space', file, '$'), file, '$.space'), '$.space');

  const instruments: Record<string, InstrumentData> = {};
  const rawInstruments = asObject(field(o, 'instruments', file, '$'), file, '$.instruments');
  for (const [id, v] of Object.entries(rawInstruments)) {
    const p = `$.instruments.${id}`;
    const io = asObject(v, file, p);
    const n = nums(io, p);
    instruments[id] = {
      harmonics: asArray(field(io, 'harmonics', file, p), file, `${p}.harmonics`).map((h, i) =>
        asNumber(h, file, `${p}.harmonics[${i}]`),
      ),
      attackS: n('attackS'),
      releaseS: n('releaseS'),
      decayS: n('decayS'),
      detuneCents: n('detuneCents'),
      vibratoCents: n('vibratoCents'),
      cutoffHz: n('cutoffHz'),
    };
  }

  const setsRaw = asObject(field(o, 'sets', file, '$'), file, '$.sets');
  const sets = {} as MusicSetData['sets'];
  for (const s of SET_IDS) {
    const so = asObject(field(setsRaw, s, file, '$.sets'), file, `$.sets.${s}`);
    const layers = {} as Record<MusicLayer, MusicLayerData>;
    for (const l of LAYERS) {
      const p = `$.sets.${s}.${l}`;
      const lo = asObject(field(so, l, file, `$.sets.${s}`), file, p);
      layers[l] = {
        parts: asArray(field(lo, 'parts', file, p), file, `${p}.parts`).map((v, i) => {
          const pp = `${p}.parts[${i}]`;
          const po = asObject(v, file, pp);
          const n = nums(po, pp);
          return {
            instrument: asString(field(po, 'instrument', file, pp), file, `${pp}.instrument`),
            gain: n('gain'),
            noteBeats: n('noteBeats'),
            notes: asArray(field(po, 'notes', file, pp), file, `${pp}.notes`).map((e, k) => {
              const np = `${pp}.notes[${k}]`;
              return Array.isArray(e)
                ? e.map((c, j) => asNumber(c, file, `${np}[${j}]`))
                : asNumber(e, file, np);
            }),
          };
        }),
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
    space: {
      reverbS: space('reverbS'),
      reverbMix: space('reverbMix'),
      lowpassHz: space('lowpassHz'),
      busGain: space('busGain'),
    },
    instruments,
    sets,
  };
  const errors = validateMusicSet(data);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return data;
}
