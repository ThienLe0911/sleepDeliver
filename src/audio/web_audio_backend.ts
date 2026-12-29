import type { MusicLayer, MusicSetData, MusicSetId } from '../data_types/music_set';
import { SET_IDS } from '../data_types/music_set';
import type { AudioBackend } from './audio_backend';
import type { SfxCue } from '../data_types/sfx_bank';
import { MusicSynth } from './music_synth';

const SCHEDULER_MS = 25;
const LOOKAHEAD_S = 0.25;
const START_DELAY_S = 0.1;
const NOISE_BUFFER_S = 1;
const NOISE_FILTER_Q = 1.5;
const NOISE_AMPLITUDE = 2;
const CUE_FLOOR = 0.0001;
/** Bản cũ tắt dần khi sang khu khác, rồi mới gỡ khỏi đồ thị. */
const MUSIC_CROSSFADE_S = 1.6;
const MS_PER_S = 1000;

export interface BackendLogEntry {
  kind: 'layer' | 'master' | 'set';
  atS: number;
  name: string;
  gain: number;
}

/**
 * Nhạc tổng hợp bằng Web Audio (F6b FR6, F29): 2 bộ × 4 lớp luôn được lên lịch trên cùng lưới phách,
 * âm lượng quyết định bằng `GainNode` nên các lớp vào/ra luôn đồng bộ.
 */
export class WebAudioBackend implements AudioBackend {
  /** Phách 0 của bản nhạc đang chơi; đổi theo `setMusic`. */
  originS: number;
  /** Nhật ký lệnh và số nốt đã lên lịch, cho spike e2e (F6b FR8). */
  readonly log: BackendLogEntry[] = [];
  /** Số tiếng hiệu ứng đã phát (cho e2e, F12). */
  cuesPlayed = 0;
  /** Nhật ký tiếng hiệu ứng, tách khỏi `log` (nhạc, mọi lệnh nằm trên lưới phách). */
  readonly sfxLog: { id: string; atS: number; gain: number }[] = [];

  private synth: MusicSynth;
  private music: MusicSetData;
  private readonly sfxBus: GainNode;
  private noiseBuffer: AudioBuffer | null = null;
  private readonly timer: number;
  private readonly lastValue = new Map<AudioParam, number>();
  private readonly retry = (): void => void this.resume();

  constructor(
    private readonly ctx: AudioContext,
    music: MusicSetData,
  ) {
    this.originS = ctx.currentTime + START_DELAY_S;
    this.music = music;
    this.synth = new MusicSynth(ctx, music, this.originS);
    // Bus SFX tách khỏi master nhạc: ngồi ghế hay chỉnh nhạc không làm câm tiếng hiệu ứng (F12 FR4).
    this.sfxBus = ctx.createGain();
    this.sfxBus.connect(ctx.destination);
    this.timer = window.setInterval(() => this.schedule(), SCHEDULER_MS);
    void this.resume();
    for (const ev of ['pointerdown', 'touchstart', 'keydown']) {
      window.addEventListener(ev, this.retry);
    }
  }

  /** Sang khu có nhạc riêng (F30 FR8): bản mới vào từ phách 0, bản cũ tắt dần. */
  setMusic(music: MusicSetData): void {
    if (music === this.music) return;
    const old = this.synth.master;
    const now = this.ctx.currentTime;
    this.ramp(old.gain, 0, now, MUSIC_CROSSFADE_S);
    window.setTimeout(() => old.disconnect(), MUSIC_CROSSFADE_S * MS_PER_S);
    this.lastValue.clear();
    this.music = music;
    this.originS = now + START_DELAY_S;
    this.synth = new MusicSynth(this.ctx, music, this.originS);
  }

  now(): number {
    return this.ctx.currentTime;
  }

  get notesScheduled(): number {
    return this.synth.notesScheduled;
  }

  get state(): AudioContextState {
    return this.ctx.state;
  }

  setLayerGain(layer: MusicLayer, gain: number, atS: number, fadeS: number): void {
    this.log.push({ kind: 'layer', atS, name: layer, gain });
    for (const s of SET_IDS)
      this.ramp(this.synth.layerGains.get(`${s}/${layer}`)!.gain, gain, atS, fadeS);
  }

  setMasterGain(gain: number, atS: number, fadeS: number): void {
    this.log.push({ kind: 'master', atS, name: 'master', gain });
    this.ramp(this.synth.master.gain, gain, atS, fadeS);
  }

  switchSet(set: MusicSetId, atS: number, fadeS: number): void {
    this.log.push({ kind: 'set', atS, name: set, gain: 1 });
    for (const s of SET_IDS)
      this.ramp(this.synth.setGains.get(s)!.gain, s === set ? 1 : 0, atS, fadeS);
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
    const now = this.ctx.currentTime;
    this.synth.scheduleUntil(now + LOOKAHEAD_S, now);
  }
}
