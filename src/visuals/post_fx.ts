import type { EffectFlags } from './effect_flags';

/** Thứ tự chuỗi hậu kỳ (FR7): grain sau cùng để không bị LUT/bloom làm mất. */
export const POST_FX_ORDER = ['bloom', 'lut', 'chromaticAberration', 'vignette', 'grain'] as const;
export type PostFxName = (typeof POST_FX_ORDER)[number];

/** Nơi gắn filter: `camera.filters.external` của Phaser (hoặc bản giả khi test). */
export interface FilterHost {
  add(filter: unknown): unknown;
  clear(): unknown;
}

export interface FilterInstance {
  filter: unknown;
  /** Chỉ filter LUT có: nhận hệ số trộn đã kẹp. */
  setBlend: ((t: number) => void) | undefined;
  /** Chỉ filter grain có: nhận số tick mô phỏng để đổi hạt giống (BR5). */
  setTick: ((tick: number) => void) | undefined;
}
export type FilterFactory = () => FilterInstance;

const MIN_BLEND = 0;
const MAX_BLEND = 1;

/** Kẹp hệ số trộn LUT vào [0, 1]; không phải số thì về 0 (BR4). */
export function clampBlend(t: number): number {
  if (Number.isNaN(t)) return MIN_BLEND;
  return Math.min(MAX_BLEND, Math.max(MIN_BLEND, t));
}

/**
 * Chuỗi hậu kỳ trên camera thế giới (FR7, BR3): cờ tắt thì filter không tồn tại trên camera.
 * `setLutBlend` là cổng duy nhất để đổi tông màu (FR8).
 */
export class PostFx {
  private readonly enabled: Record<PostFxName, boolean>;
  private blend: number;
  private tickCount = 0;
  private current = new Map<PostFxName, FilterInstance>();

  constructor(
    private readonly host: FilterHost,
    flags: EffectFlags,
    private readonly factories: Partial<Record<PostFxName, FilterFactory>>,
    lutBlend: number,
  ) {
    this.enabled = {
      bloom: flags.bloom,
      lut: flags.lut,
      chromaticAberration: flags.chromaticAberration,
      vignette: flags.vignette,
      grain: flags.grain,
    };
    this.blend = clampBlend(lutBlend);
    this.rebuild();
  }

  get lutBlend(): number {
    return this.blend;
  }

  /** Tên các filter đang gắn, theo thứ tự chuỗi. */
  active(): PostFxName[] {
    return POST_FX_ORDER.filter((n) => this.current.has(n));
  }

  setEnabled(name: PostFxName, on: boolean): void {
    if (this.enabled[name] === on) return;
    this.enabled[name] = on;
    this.rebuild();
  }

  setLutBlend(t: number): void {
    this.blend = clampBlend(t);
    this.current.get('lut')?.setBlend?.(this.blend);
  }

  /** Báo tick mô phỏng hiện tại (đếm tick, không dùng đồng hồ thật). */
  setTick(tick: number): void {
    this.tickCount = tick;
    for (const inst of this.current.values()) inst.setTick?.(tick);
  }

  private rebuild(): void {
    this.host.clear();
    this.current = new Map();
    for (const name of POST_FX_ORDER) {
      const factory = this.factories[name];
      if (!this.enabled[name] || factory === undefined) continue;
      const inst = factory();
      this.host.add(inst.filter);
      inst.setTick?.(this.tickCount);
      this.current.set(name, inst);
    }
    this.current.get('lut')?.setBlend?.(this.blend);
  }
}
