import type {
  InstrumentData,
  MusicPartData,
  MusicSetData,
  MusicSetId,
  NoteEvent,
} from '../data_types/music_set';
import { LAYERS, noteEvents, SET_IDS } from '../data_types/music_set';
import { SECONDS_PER_MINUTE } from './quantize';

const MIDI_A4 = 69;
const FREQ_A4 = 440;
const SEMITONES = 12;
const OCTAVE_RATIO = 2;
const FLOOR = 0.0001;
const VIBRATO_HZ = 5;
/** Vang: vài mili giây trễ đầu, đuôi tắt theo lũy thừa và tối dần. */
const ROOM = { preDelayS: 0.018, tail: 2.6, damping: 0.72, channels: 2, swing: 2 };
const LIMIT = { thresholdDb: -14, ratio: 3, attackS: 0.02, releaseS: 0.35 };

interface Voice {
  part: MusicPartData;
  instrument: InstrumentData;
  wave: PeriodicWave;
  events: NoteEvent[];
  out: GainNode;
  next: number;
}

const freq = (midi: number): number =>
  FREQ_A4 * Math.pow(OCTAVE_RATIO, (midi - MIDI_A4) / SEMITONES);

/**
 * Bộ phát nhạc tổng hợp (F29): đọc dữ liệu, lên lịch nốt theo lưới phách, đi qua vang, lọc và nén.
 * Không giữ đồng hồ riêng nên chạy được cả với `OfflineAudioContext`.
 */
export class MusicSynth {
  readonly master: GainNode;
  readonly setGains = new Map<MusicSetId, GainNode>();
  readonly layerGains = new Map<string, GainNode>();
  notesScheduled = 0;
  private readonly voices: Voice[] = [];
  private readonly beatS: number;

  constructor(
    private readonly ctx: BaseAudioContext,
    music: MusicSetData,
    private readonly originS: number,
  ) {
    this.beatS = SECONDS_PER_MINUTE / music.bpm;
    this.master = ctx.createGain();
    this.master.gain.value = music.masterGain;
    this.master.connect(ctx.destination);
    const bus = this.buildSpace(music);
    for (const s of SET_IDS) {
      const sg = ctx.createGain();
      sg.gain.value = s === 'restless' ? 1 : 0;
      sg.connect(bus);
      this.setGains.set(s, sg);
      for (const l of LAYERS) {
        const lg = ctx.createGain();
        lg.gain.value = 0;
        lg.connect(sg);
        this.layerGains.set(`${s}/${l}`, lg);
        for (const part of music.sets[s][l].parts) {
          const instrument = music.instruments[part.instrument]!;
          const out = ctx.createBiquadFilter();
          out.type = 'lowpass';
          out.frequency.value = instrument.cutoffHz;
          const level = ctx.createGain();
          level.connect(out);
          out.connect(lg);
          this.voices.push({
            part,
            instrument,
            wave: this.wave(instrument),
            events: noteEvents(part),
            out: level,
            next: 0,
          });
        }
      }
    }
  }

  /** Lên lịch mọi nốt bắt đầu trước `horizonS`; nốt đã lỡ thì bỏ qua. */
  scheduleUntil(horizonS: number, nowS: number): void {
    for (const v of this.voices) {
      if (v.events.length === 0) continue;
      const stepS = v.part.noteBeats * this.beatS;
      const cycle = v.part.notes.length;
      for (;;) {
        const e = v.events[v.next % v.events.length]!;
        const round = Math.floor(v.next / v.events.length);
        const at = this.originS + (round * cycle + e.step) * stepS;
        if (at >= horizonS) break;
        v.next += 1;
        if (at < nowS || v.part.gain === 0) continue;
        for (const midi of e.midi) this.playNote(v, midi, at, e.steps * stepS);
      }
    }
  }

  private playNote(v: Voice, midi: number, at: number, lenS: number): void {
    const i = v.instrument;
    const env = this.ctx.createGain();
    const g = env.gain;
    const endS = i.decayS > 0 ? at + Math.max(lenS, i.decayS) + i.releaseS : at + lenS + i.releaseS;
    g.setValueAtTime(FLOOR, at);
    g.linearRampToValueAtTime(v.part.gain, at + i.attackS);
    if (i.decayS > 0) g.exponentialRampToValueAtTime(FLOOR, endS);
    else {
      g.setValueAtTime(v.part.gain, Math.max(at + i.attackS, at + lenS));
      g.linearRampToValueAtTime(0, endS + i.attackS);
    }
    env.connect(v.out);
    const stopS = i.decayS > 0 ? endS : endS + i.attackS;
    const sides = i.detuneCents > 0 ? [-i.detuneCents, i.detuneCents] : [0];
    const oscs = sides.map((cents) => {
      const osc = this.ctx.createOscillator();
      osc.setPeriodicWave(v.wave);
      osc.frequency.value = freq(midi);
      osc.detune.value = cents;
      osc.connect(env);
      osc.start(at);
      osc.stop(stopS);
      return osc;
    });
    if (i.vibratoCents > 0) this.vibrato(oscs, i, at, stopS);
    oscs[0]!.onended = () => env.disconnect();
    this.notesScheduled += 1;
  }

  /** Rung chỉ vào sau khi nốt đã ổn, như hơi thổi thật. */
  private vibrato(oscs: OscillatorNode[], i: InstrumentData, at: number, stopS: number): void {
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = VIBRATO_HZ;
    const depth = this.ctx.createGain();
    depth.gain.setValueAtTime(0, at + i.attackS);
    depth.gain.linearRampToValueAtTime(i.vibratoCents, at + i.attackS + 1);
    lfo.connect(depth);
    for (const o of oscs) depth.connect(o.detune);
    lfo.start(at);
    lfo.stop(stopS);
  }

  private wave(i: InstrumentData): PeriodicWave {
    const total = i.harmonics.reduce((a, b) => a + b, 0);
    const imag = Float32Array.from([0, ...i.harmonics.map((h) => h / total)]);
    return this.ctx.createPeriodicWave(new Float32Array(imag.length), imag, {
      disableNormalization: true,
    });
  }

  /** Bus nhạc: tiếng khô cộng vang, lọc cao, nén nhẹ rồi vào master. */
  private buildSpace(music: MusicSetData): GainNode {
    const { ctx } = this;
    const bus = ctx.createGain();
    bus.gain.value = music.space.busGain;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = music.space.lowpassHz;
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = LIMIT.thresholdDb;
    limit.ratio.value = LIMIT.ratio;
    limit.attack.value = LIMIT.attackS;
    limit.release.value = LIMIT.releaseS;
    const hall = ctx.createConvolver();
    hall.buffer = this.impulse(music.space.reverbS);
    const wet = ctx.createGain();
    wet.gain.value = music.space.reverbMix;
    bus.connect(tone);
    bus.connect(hall);
    hall.connect(wet);
    wet.connect(tone);
    tone.connect(limit);
    limit.connect(this.master);
    return bus;
  }

  private impulse(seconds: number): AudioBuffer {
    const rate = this.ctx.sampleRate;
    const len = Math.ceil(rate * seconds);
    const buf = this.ctx.createBuffer(ROOM.channels, len, rate);
    const start = Math.floor(rate * ROOM.preDelayS);
    for (let c = 0; c < ROOM.channels; c++) {
      const data = buf.getChannelData(c);
      let soft = 0;
      for (let n = start; n < len; n++) {
        const white = Math.random() * ROOM.swing - 1;
        soft = soft * ROOM.damping + white * (1 - ROOM.damping);
        data[n] = soft * Math.pow(1 - n / len, ROOM.tail);
      }
    }
    return buf;
  }
}
