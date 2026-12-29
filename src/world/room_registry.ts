import { loadRoom, type RoomData } from '../data_types/room';
import type { WorldMapData } from '../data_types/world_map';

/** Các phòng của bản đồ, dựng một lần (F10a FR2). Tra phòng theo id và phòng chứa ghế đá. */
export class RoomRegistry {
  private readonly rooms = new Map<string, RoomData>();

  constructor(
    readonly map: WorldMapData,
    rawByFile: Record<string, unknown>,
  ) {
    for (const r of map.rooms) {
      const raw = rawByFile[r.file];
      if (raw === undefined) throw new Error(`world_map: không có file phòng "${r.file}"`);
      this.rooms.set(r.id, loadRoom(raw, r.file));
    }
  }

  get all(): ReadonlyMap<string, RoomData> {
    return this.rooms;
  }

  /** Tổng số hạt mơ trong bản đồ (F23 FR7). */
  get seedTotal(): number {
    let n = 0;
    for (const room of this.rooms.values()) n += room.trail.seeds.length;
    return n;
  }

  /** Các phòng của một khu, và những gì để tìm trong khu đó (F30 FR9). */
  inZone(zoneId: string): RoomData[] {
    return [...this.rooms.values()].filter((r) => r.zoneId === zoneId);
  }

  seedsIn(zoneId: string): string[] {
    return this.inZone(zoneId).flatMap((r) => r.trail.seeds.map((s) => s.id));
  }

  /** Đèn dọc đường; đèn của trận trùm không tính (F30 BR4). */
  lanternsIn(zoneId: string): string[] {
    return this.inZone(zoneId).flatMap((r) =>
      r.trail.lanterns.filter((l) => l.phase === undefined).map((l) => l.id),
    );
  }

  has(id: string): boolean {
    return this.rooms.has(id);
  }

  get(id: string): RoomData {
    const room = this.rooms.get(id);
    if (!room) throw new Error(`Không có phòng "${id}" trong bản đồ`);
    return room;
  }

  /** Phòng chứa ghế đá `benchId`; null nếu không có. */
  roomOfBench(benchId: string): RoomData | null {
    for (const room of this.rooms.values()) {
      if (room.benches.some((b) => b.id === benchId)) return room;
    }
    return null;
  }
}
