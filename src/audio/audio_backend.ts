import type { MusicLayer, MusicSetId } from '../data_types/music_set';

/** Cổng ra âm thanh (F6b FR3): `AudioDirector` chỉ nói chuyện qua đây. Mọi thời điểm là giây của đồng hồ âm thanh. */
export interface AudioBackend {
  /** Thời điểm phách 0 của ô nhịp 0. */
  readonly originS: number;
  now(): number;
  setLayerGain(layer: MusicLayer, gain: number, atS: number, fadeS: number): void;
  setMasterGain(gain: number, atS: number, fadeS: number): void;
  switchSet(set: MusicSetId, atS: number, fadeS: number): void;
}

export type BackendCall =
  | { kind: 'layer'; layer: MusicLayer; gain: number; atS: number; fadeS: number }
  | { kind: 'master'; gain: number; atS: number; fadeS: number }
  | { kind: 'set'; set: MusicSetId; atS: number; fadeS: number };

/** Backend giả cho test: đồng hồ tay, ghi lại mọi lệnh. */
export class FakeBackend implements AudioBackend {
  nowS = 0;
  readonly calls: BackendCall[] = [];
  constructor(readonly originS = 0) {}
  now(): number {
    return this.nowS;
  }
  setLayerGain(layer: MusicLayer, gain: number, atS: number, fadeS: number): void {
    this.calls.push({ kind: 'layer', layer, gain, atS, fadeS });
  }
  setMasterGain(gain: number, atS: number, fadeS: number): void {
    this.calls.push({ kind: 'master', gain, atS, fadeS });
  }
  switchSet(set: MusicSetId, atS: number, fadeS: number): void {
    this.calls.push({ kind: 'set', set, atS, fadeS });
  }
}
