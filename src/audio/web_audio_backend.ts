import type { MusicLayer, MusicLayerData, MusicSetData, MusicSetId } from '../data_types/music_set';
import { LAYERS, SET_IDS } from '../data_types/music_set';
import type { AudioBackend } from './audio_backend';
import type { SfxCue } from '../data_types/sfx_bank';
import { SECONDS_PER_MINUTE } from './quantize';

const SCHEDULER_MS = 25;
const LOOKAHEAD_S = 0.25;
const START_DELAY_S = 0.1;
const ATTACK_S = 0.02;
const NOTE_TAIL = 0.92;
const MIDI_A4 = 69;
const FREQ_A4 = 440;
const SEMITONES = 12;
const OCTAVE_RATIO = 2;
const NOISE_BUFFER_S = 1;
const NOISE_FILTER_Q = 1.5;
const NOISE_AMPLITUDE = 2;
const CUE_FLOOR = 0.0001;

export interface BackendLogEntry {
  kind: 'layer' | 'master' | 'set';
  atS: number;
  name: string;
  gain: number;
}

interface Voice {
  data: MusicLayerData;
  out: GainNode;
  nextNoteIndex: number;
}

const freq = (midi: number): number =>
  FREQ_A4 * Math.pow(OCTAVE_RATIO, (midi - MIDI_A4) / SEMITONES);

/**
 * Nhạc tổng hợp bằng Web Audio (F6b FR6): 2 bộ × 4 lớp luôn được lên lịch trên cùng lưới phách,
 * âm lượng quyết định bằng `GainNode` nên các lớp vào/ra luôn đồng bộ.
 */
export class WebAudioBackend implements AudioBackend {
  readonly originS: number;
  /** Nhật ký lệnh và số nốt đã lên lịch, cho spike e2e (F6b FR8). */
  readonly log: BackendLogEntry[] = [];
  notesScheduled = 0;
  /** Số tiếng hiệu ứng đã phát (cho e2e, F12). */
  cuesPlayed = 0;
  /** Nhật ký tiếng hiệu ứng, tách khỏi `log` (nhạc, mọi lệnh nằm trên lưới phách). */
  readonly sfxLog: { id: string; atS: number; gain: number }[] = [];

  private readonly master: GainNode;
  private readonly sfxBus: GainNode;
  private noiseBuffer: AudioBuffer | null = null;
  private readonly setGains = new Map<MusicSetId, GainNode>();
  private readonly layerGains = new Map<string, GainNode>();
  private readonly voices: Voice[] = [];
  private readonly timer: number;
  private readonly beatS: number;
  private readonly lastValue = new Map<AudioParam, number>();
  private readonly retry = (): void => void this.resume();

  constructor(
    private readonly ctx: AudioContext,
    private readonly music: MusicSetData,
  ) {
    this.beatS = SECONDS_PER_MINUTE / music.bpm;
    this.originS = ctx.currentTime + START_DELAY_S;
    this.master = ctx.createGain();
    this.master.gain.value = music.masterGain;
    this.master.connect(ctx.destination);
    // Bus SFX tách khỏi master nhạc: ngồi ghế hay chỉnh nhạc không làm câm tiếng hiệu ứng (F12 FR4).
    this.sfxBus = ctx.createGain();
    this.sfxBus.connect(ctx.destination);
    for (const s of SET_IDS) {
      const sg = ctx.createGain();
      sg.gain.value = s === 'restless' ? 1 : 0;
      sg.connect(this.master);
      this.setGains.set(s, sg);
      for (const l of LAYERS) {
        const lg = ctx.createGain();
        lg.gain.value = 0;
        lg.connect(sg);
        this.layerGains.set(`${s}/${l}`, lg);
        this.voices.push({ data: music.sets[s][l], out: lg, nextNoteIndex: 0 });
      }
    }
    this.timer = window.setInterval(() => this.schedule(), SCHEDULER_MS);
    void this.resume();
    for (const ev of ['pointerdown', 'touchstart', 'keydown']) {
      window.addEventListener(ev, this.retry);
    }
  }

  now(): number {
    return this.ctx.currentTime;
  }

  get state(): AudioContextState {
    return this.ctx.state;
  }

  setLayerGain(layer: MusicLayer, gain: number, atS: number, fadeS: number): void {
    this.log.push({ kind: 'layer', atS, name: layer, gain });
    for (const s of SET_IDS)
      this.ramp(this.layerGains.get(`${s}/${layer}`)!.gain, gain, atS, fadeS);
  }

  setMasterGain(gain: number, atS: number, fadeS: number): void {
    this.log.push({ kind: 'master', atS, name: 'master', gain });
    this.ramp(this.master.gain, gain, atS, fadeS);
  }

  switchSet(set: MusicSetId, atS: number, fadeS: number): void {
    this.log.push({ kind: 'set', atS, name: set, gain: 1 });
    for (const s of SET_IDS) this.ramp(this.setGains.get(s)!.gain, s === set ? 1 : 0, atS, fadeS);
  }

  playCue(cue: SfxCue, gain: number, atS: number): void {
    if (this.ctx.state !== 'running') return; // F12 FR8: chưa mở khóa thì bỏ qua, không xếp hàng
    const endS = atS + cue.durationS;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(CUE_FLOOR, atS);
    env.gain.linearRampToValueAtTime(Math.max(gain, CUE_FLOOR), atS + cue.attackS);
    env.gain.linearRampToValueAtTime(CUE_FLOOR, endS);
    env.connect(this.sfxBus);
    const sweep = (p: AudioParam): void => {
      p.setValueAtTime(cue.freqStartHz, atS);
      p.exponentialRampToValueAtTime(cue.freqEndHz, endS);
    };
    let src: AudioScheduledSourceNode;
    if (cue.wave === 'noise') {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noise();
      n.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = NOISE_FILTER_Q;
      sweep(f.frequency);
      n.connect(f);
      f.connect(env);
      src = n;
    } else {
      const o = this.ctx.createOscillator();
      o.type = cue.wave;
      sweep(o.frequency);
      o.connect(env);
      src = o;
    }
    src.start(atS);
    src.stop(endS);
    src.onended = () => env.disconnect();
    this.cuesPlayed += 1;
    this.sfxLog.push({ id: cue.id, atS, gain });
  }

  private noise(): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = Math.floor(this.ctx.sampleRate * NOISE_BUFFER_S);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * NOISE_AMPLITUDE - 1;
    this.noiseBuffer = buf;
    return buf;
  }

  dispose(): void {
    window.clearInterval(this.timer);
    for (const ev of ['pointerdown', 'touchstart', 'keydown']) {
      window.removeEventListener(ev, this.retry);
    }
    void this.ctx.close().catch(() => {});
  }

  private async resume(): Promise<void> {
    try {
      await this.ctx.resume();
      if (this.ctx.state === 'running') {
        for (const ev of ['pointerdown', 'touchstart', 'keydown']) {
          window.removeEventListener(ev, this.retry);
        }
      }
    } catch {
      // Trình duyệt chặn âm thanh: game vẫn chạy, thử lại ở cú chạm/phím kế.
    }
  }

  private ramp(p: AudioParam, to: number, atS: number, fadeS: number): void {
    const from = this.lastValue.get(p) ?? p.value;
    p.cancelScheduledValues(atS);
    p.setValueAtTime(from, atS);
    if (fadeS > 0) p.linearRampToValueAtTime(to, atS + fadeS);
    else p.setValueAtTime(to, atS);
    this.lastValue.set(p, to);
  }

  private schedule(): void {
    const horizon = this.ctx.currentTime + LOOKAHEAD_S;
    for (const v of this.voices) {
      const lenS = v.data.noteBeats * this.beatS;
      for (;;) {
        const at = this.originS + v.nextNoteIndex * lenS;
        if (at >= horizon) break;
        const midi = v.data.notes[v.nextNoteIndex % v.data.notes.length]!;
        v.nextNoteIndex += 1;
        if (midi < 0 || at < this.ctx.currentTime) continue;
        this.playNote(v, midi, at, lenS);
      }
    }
  }

  private playNote(v: Voice, midi: number, at: number, lenS: number): void {
    const osc = this.ctx.createOscillator();
    osc.type = v.data.wave;
    osc.frequency.value = freq(midi);
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(v.data.gain, at + ATTACK_S);
    env.gain.linearRampToValueAtTime(0, at + lenS * NOTE_TAIL);
    osc.connect(env);
    env.connect(v.out);
    osc.start(at);
    osc.stop(at + lenS);
    this.notesScheduled += 1;
  }
}
