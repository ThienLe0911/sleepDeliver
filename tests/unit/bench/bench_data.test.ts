import { describe, expect, it } from 'vitest';
import benchJson from '../../../data/bench/bench_tuning.json';
import plainJson from '../../../data/rooms/f01b_test_room.json';
import roomJson from '../../../data/rooms/f02a_test_room.json';
import { loadBenchTuning, validateBenchTuning } from '../../../src/data_types/bench_tuning';
import { loadRoom } from '../../../src/data_types/room';

const real = loadBenchTuning(benchJson, 'bench_tuning.json');

describe('BenchTuning và RoomData.benches (F5B T1)', () => {
  it('F5B-TC-01 dữ liệu thật nạp được và hợp lệ; dozeAfterS theo GDD (30 s)', () => {
    expect(validateBenchTuning(real)).toEqual([]);
    expect(real.dozeAfterS).toBe(30);
  });

  const bad: [string, object][] = [
    ['interactRangePx', { interactRangePx: 0 }],
    ['dozeAfterS', { dozeAfterS: 0 }],
    ['sitZoom', { sitZoom: 0 }],
    ['standUpLockS', { standUpLockS: -1 }],
  ];
  it.each(bad)('F5B-TC-01 %s sai bị báo', (name, patch) => {
    expect(validateBenchTuning({ ...real, ...patch }).join(' ')).toContain(name);
  });

  it('F5B-TC-01 thiếu trường bị từ chối kèm tên trường', () => {
    const { sitZoom: _z, ...rest } = benchJson;
    expect(() => loadBenchTuning(rest, 'x.json')).toThrow(/sitZoom/);
  });

  it('F5B-TC-01 phòng thử có bench_test_1; phòng không khai báo thì benches rỗng', () => {
    for (const [j, f] of [
      [plainJson, 'f01b_test_room.json'],
      [roomJson, 'f02a_test_room.json'],
    ] as const) {
      const room = loadRoom(j, f);
      expect(room.benches.map((b) => b.id)).toContain('bench_test_1');
    }
    const bare = { ...plainJson } as Record<string, unknown>;
    delete bare['benches'];
    expect(loadRoom(bare, 'x.json').benches).toEqual([]);
    expect(() =>
      loadRoom({ ...plainJson, benches: [{ id: 'b', x: 'a', y: 1 }] }, 'x.json'),
    ).toThrow(/benches\[0\]\.x/);
  });
});
