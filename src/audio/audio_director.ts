import type { MusicLayer, MusicSetData, MusicSetId } from '../data_types/music_set';
import { LAYERS } from '../data_types/music_set';
import { ZoneState, type ZoneStateValue } from '../zones/zone_state_machine';
import type { AudioBackend } from './audio_backend';
import { nextBoundary } from './quantize';

const MIN_AGGRO = 1;

/**
 * Chọn lớp nhạc theo trạng thái trận (F6b FR3–FR5). Logic thuần: mỗi thay đổi hẹn lệnh tới phách
 * kế tiếp để mọi lớp vào/ra đúng nhịp.
 */
export class AudioDirector {
  private zone: ZoneStateValue;
  private sitting = false;
  private aggroCount = 0;
  private bossFight = false;
  private currentSet: MusicSetId = 'restless';
  private readonly applied = new Map<MusicLayer, boolean>();
  private appliedMaster: number | null = null;
  private userMusicVolume = 1;

  constructor(
    private readonly backend: AudioBackend,
    private readonly music: MusicSetData,
    initialZone: ZoneStateValue = ZoneState.RESTLESS,
  ) {
    this.zone = initialZone;
    if (initialZone !== ZoneState.RESTLESS) {
      this.currentSet = 'asleep';
      backend.switchSet('asleep', backend.now(), 0);
    }
    this.apply(backend.now(), 0);
  }

  setZoneState(state: ZoneStateValue): void {
    this.zone = state;
    if (state !== ZoneState.RESTLESS && this.currentSet !== 'asleep') {
      this.currentSet = 'asleep';
      const at = nextBoundary(
        this.backend.now(),
        this.backend.originS,
        this.music.bpm,
        this.music.beatsPerBar,
        'bar',
      );
      this.backend.switchSet('asleep', at, this.music.setFadeS);
    }
  }

  /**
   * Âm lượng nhạc người chơi chọn (F9 FR4): nhân vào gain tổng và áp dụng ngay, không chờ nhịp,
   * vì lúc tạm dừng `update()` không được gọi.
   */
  setUserMusicVolume(volume: number, fadeS = 0): void {
    this.userMusicVolume = volume;
    this.applyMaster(this.backend.now(), fadeS);
  }

  setSitting(on: boolean): void {
    this.sitting = on;
  }

  setAggroCount(n: number): void {
    this.aggroCount = n;
  }

  setBossFight(on: boolean): void {
    this.bossFight = on;
  }

  /** Gọi mỗi tick: đổi lớp/master nếu cần, hẹn tới phách kế. */
  update(): void {
    const at = nextBoundary(
      this.backend.now(),
      this.backend.originS,
      this.music.bpm,
      this.music.beatsPerBar,
      'beat',
    );
    this.apply(at, this.music.layerFadeS);
  }

  private wanted(layer: MusicLayer): boolean {
    switch (layer) {
      case 'BASE':
        return true;
      case 'MELODY':
        return !this.sitting && !this.bossFight;
      case 'RHYTHM':
        return !this.sitting && this.aggroCount >= MIN_AGGRO;
      case 'TENSION':
        return !this.sitting && (this.bossFight || this.zone === ZoneState.RESTLESS);
    }
  }

  private apply(atS: number, fadeS: number): void {
    for (const layer of LAYERS) {
      const on = this.wanted(layer);
      if (this.applied.get(layer) === on) continue;
      this.applied.set(layer, on);
      this.backend.setLayerGain(layer, on ? 1 : 0, atS, fadeS);
    }
    this.applyMaster(atS, fadeS);
  }

  private applyMaster(atS: number, fadeS: number): void {
    const master =
      this.music.masterGain *
      (this.sitting ? this.music.benchDuckFactor : 1) *
      this.userMusicVolume;
    if (this.appliedMaster !== master) {
      this.appliedMaster = master;
      this.backend.setMasterGain(master, atS, fadeS);
    }
  }
}
