import type { GameState } from '../autoload/game_state';
import type { ForgeBranch, ForgeLevel, GrowthData } from '../data_types/growth_data';
import { applyGrowth, slotCount, type Tunings } from './apply_growth';

/** Nâng cấp của Lam (F26, ADR 014): chỗ duy nhất đổi bùa, bụi mơ và cấp rèn trong `GameState`. */
export class Growth {
  /** Tim thêm nhờ áo; `DreamSeeds` cộng vào số tim gốc. */
  bonusHearts = 0;
  /** Chỉ số vừa được tính lại. */
  onChanged: () => void = () => {};

  constructor(
    readonly data: GrowthData,
    private readonly state: GameState,
    private readonly base: Tunings,
    private readonly live: Tunings,
  ) {
    this.refresh();
  }

  get slots(): number {
    return slotCount(this.data, this.state.lettersCollected.size);
  }

  has(id: string): boolean {
    return this.state.charms.has(id);
  }

  wears(id: string): boolean {
    return this.state.equipped.has(id);
  }

  /** Nhận bùa; còn ô trống thì gắn luôn. Trả false nếu đã có hoặc không có bùa đó. */
  acquire(id: string): boolean {
    if (this.has(id) || !this.data.charms.some((c) => c.id === id)) return false;
    this.state.charms.add(id);
    this.equip(id);
    return true;
  }

  equip(id: string): boolean {
    if (!this.has(id) || this.wears(id) || this.state.equipped.size >= this.slots) return false;
    this.state.equipped.add(id);
    this.refresh();
    return true;
  }

  unequip(id: string): boolean {
    if (!this.state.equipped.delete(id)) return false;
    this.refresh();
    return true;
  }

  gainDust(n: number): void {
    const factor = this.data.charms.reduce((k, c) => (this.wears(c.id) ? k * c.dustFactor : k), 1);
    this.state.dreamDust += Math.max(0, Math.round(n * factor));
  }

  /** Cấp kế tiếp của một món; null khi đã tối đa. */
  nextLevel(b: ForgeBranch): ForgeLevel | null {
    return this.data.forge[b][this.state.forge[b]] ?? null;
  }

  canForge(b: ForgeBranch): boolean {
    const next = this.nextLevel(b);
    return next !== null && this.state.dreamDust >= next.cost;
  }

  forge(b: ForgeBranch): boolean {
    const next = this.nextLevel(b);
    if (next === null || !this.canForge(b)) return false;
    this.state.dreamDust -= next.cost;
    this.state.forge[b] += 1;
    this.refresh();
    return true;
  }

  private refresh(): void {
    this.bonusHearts = applyGrowth(this.base, this.live, this.data, this.state);
    this.onChanged();
  }
}
