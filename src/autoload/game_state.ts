/** Khung rỗng của trạng thái tiến trình (F5 và F6 điền thêm). */
export class GameState {
  readonly lettersCollected = new Set<string>();

  export(): Record<string, unknown> {
    return { lettersCollected: [...this.lettersCollected] };
  }

  import(data: Record<string, unknown>): void {
    this.lettersCollected.clear();
    const list = data["lettersCollected"];
    if (Array.isArray(list))
      for (const id of list) this.lettersCollected.add(String(id));
  }
}
