/** Khung tra cứu dữ liệu theo loại và id. Nạp thật theo từng feature. */
export class ContentDB {
  private readonly kinds = new Map<string, Map<string, unknown>>();

  register(kind: string, id: string, value: unknown): void {
    let m = this.kinds.get(kind);
    if (!m) {
      m = new Map();
      this.kinds.set(kind, m);
    }
    if (m.has(id)) throw new Error(`ContentDB: id trùng ${kind}/${id}`);
    m.set(id, value);
  }

  get<T>(kind: string, id: string): T {
    const v = this.kinds.get(kind)?.get(id);
    if (v === undefined) throw new Error(`ContentDB: không có ${kind}/${id}`);
    return v as T;
  }
}
