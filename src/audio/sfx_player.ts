import type { SfxBankData, SfxCue, SfxCueId } from '../data_types/sfx_bank';
import type { AudioBackend } from './audio_backend';

/**
 * Phát tiếng hiệu ứng (F12 FR3). Logic thuần: đồng hồ là `backend.now()`, chặn dồn tiếng theo
 * `minIntervalS` của từng cue và `maxVoices` toàn bus.
 */
export class SfxPlayer {
  private readonly cues = new Map<SfxCueId, SfxCue>();
  private readonly lastAtS = new Map<SfxCueId, number>();
  private readonly endsAtS: number[] = [];
  private userVolume = 1;

  constructor(
    private readonly backend: AudioBackend,
    private readonly bank: SfxBankData,
  ) {
    for (const c of bank.cues) this.cues.set(c.id, c);
  }

  /** Âm lượng hiệu ứng người chơi chọn (F9), [0, 1]; áp dụng ngay cho tiếng kế tiếp. */
  setUserSfxVolume(volume: number): void {
    this.userVolume = volume;
  }

  /** Trả `true` nếu tiếng đã được gửi tới backend. */
  play(id: SfxCueId): boolean {
    const cue = this.cues.get(id);
    if (!cue || this.userVolume <= 0) return false;
    const now = this.backend.now();
    const last = this.lastAtS.get(id);
    if (last !== undefined && now - last < cue.minIntervalS) return false;
    while (this.endsAtS.length > 0 && this.endsAtS[0]! <= now) this.endsAtS.shift();
    if (this.endsAtS.length >= this.bank.maxVoices) return false;
    this.lastAtS.set(id, now);
    this.endsAtS.push(now + cue.durationS);
    this.endsAtS.sort((a, b) => a - b);
    this.backend.playCue(cue, cue.gain * this.userVolume, now);
    return true;
  }
}
