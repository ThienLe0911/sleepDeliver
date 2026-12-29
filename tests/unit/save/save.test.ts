import { describe, expect, it } from 'vitest';
import growthJson from '../../../data/player/growth.json';
import { loadGrowth } from '../../../src/data_types/growth_data';
import { GameState } from '../../../src/autoload/game_state';
import {
  MemoryStore,
  SAVE_KEY,
  SaveSystem,
  type KeyValueStore,
} from '../../../src/autoload/save_system';
import {
  MIGRATIONS,
  SAVE_VERSION,
  migrate,
  validateSave,
  type SaveData,
} from '../../../src/data_types/save_data';

const GOOD: SaveData = {
  version: SAVE_VERSION,
  lastBenchId: 'bench_1',
  zones: { zone_rain_station: 'ASLEEP' },
  lettersCollected: ['rs_001'],
  dreamSeeds: ['r1_1'],
  lanternsLit: ['l1_lamp_1'],
  abilities: ['ability_mist_step'],
  dreamDust: 40,
  charms: ['charm_nap', 'charm_oil'],
  equipped: ['charm_oil'],
  forge: { blade: 1, lamp: 0, cloak: 2 },
  player: { health: 4, lampOil: 55 },
};

describe('SaveData (F5A T1)', () => {
  it('F5A-TC-01 dữ liệu tốt hợp lệ', () => {
    expect(validateSave(GOOD)).toEqual([]);
  });

  const bad: [string, Partial<SaveData>][] = [
    ['lastBenchId', { lastBenchId: 3 as unknown as string }],
    ['zones', { zones: [] as unknown as Record<string, string> }],
    ['lettersCollected', { lettersCollected: 'x' as unknown as string[] }],
    ['abilities', { abilities: [1] as unknown as string[] }],
    ['player.health', { player: { health: -1, lampOil: 10 } }],
    ['player.lampOil', { player: { health: 3, lampOil: -1 } }],
  ];
  it.each(bad)('F5A-TC-01 %s sai bị báo', (name, patch) => {
    expect(validateSave({ ...GOOD, ...patch }).join(' ')).toContain(name);
  });

  it('F5A-TC-02 migrate: version hiện tại giữ nguyên; lớn hơn/thiếu/sai bị từ chối', () => {
    expect(migrate(GOOD)).toEqual(GOOD);
    expect(migrate({ ...GOOD, version: SAVE_VERSION + 1 })).toBeNull();
    expect(migrate({ ...GOOD, version: 'x' })).toBeNull();
    expect(migrate({ lastBenchId: null })).toBeNull();
    expect(migrate(null)).toBeNull();
    expect(migrate({ ...GOOD, player: { health: -5, lampOil: 1 } })).toBeNull();
  });

  it('F5A-TC-02 migrate: version cũ được nâng qua bảng migration', () => {
    const old = { version: 0, bench: 'b0', letters: ['a'], hp: 3, oil: 20 };
    const out = migrate(old, {
      0: (r) => ({
        version: 1,
        lastBenchId: r['bench'],
        zones: {},
        lettersCollected: r['letters'],
        abilities: [],
        player: { health: r['hp'], lampOil: r['oil'] },
      }),
      1: MIGRATIONS[1]!,
      2: MIGRATIONS[2]!,
    });
    expect(out).toEqual({
      version: 3,
      lastBenchId: 'b0',
      zones: {},
      lettersCollected: ['a'],
      dreamSeeds: [],
      abilities: ['ability_firefly_wings'],
      dreamDust: 20,
      charms: [],
      equipped: [],
      forge: { blade: 0, lamp: 0, cloak: 0 },
      player: { health: 3, lampOil: 20 },
    });
  });

  it('F26-TC-05 bản lưu 2: bù bụi mơ cho hạt và trang; đã hạ trùm thì có Đom Đóm Mẹ', () => {
    const v2 = {
      version: 2,
      lastBenchId: 'bench_1',
      zones: { zone_rain_station: 'ASLEEP' },
      lettersCollected: ['a', 'b'],
      dreamSeeds: ['r1_1', 'r1_2', 'r1_3'],
      abilities: ['ability_firefly_wings', 'ability_mist_step'],
      player: null,
    };
    const { dust } = loadGrowth(growthJson);
    const bossCharm = 'charm_firefly';
    const won = migrate(v2)!;
    expect(won.dreamSeeds).toEqual(v2.dreamSeeds);
    expect(won.dreamDust).toBe(3 * dust.perSeed + 2 * dust.perPage);
    expect(won.charms).toEqual([bossCharm]);
    expect(won.equipped).toEqual([bossCharm]);
    expect(migrate({ ...v2, abilities: [] })!.charms).toEqual([]);
  });

  it('F26-TC-05 bản lưu 3 có trường nâng cấp sai kiểu bị từ chối', () => {
    expect(migrate({ ...GOOD, forge: { blade: 1 } })).toBeNull();
    expect(migrate({ ...GOOD, dreamDust: -3 })).toBeNull();
    expect(migrate({ ...GOOD, charms: 'x' })).toBeNull();
  });
});

describe('GameState (F5A T2)', () => {
  it('F5A-TC-03 export → import giống hệt; trường thiếu dùng mặc định', () => {
    const a = new GameState();
    a.import(GOOD);
    expect(a.lastBenchId).toBe('bench_1');
    expect(a.lettersCollected.has('rs_001')).toBe(true);
    expect(a.export()).toEqual(GOOD);
    const b = new GameState();
    b.import({ version: 1 } as unknown as SaveData);
    expect(b.export()).toEqual({
      version: SAVE_VERSION,
      lastBenchId: null,
      zones: {},
      lettersCollected: [],
      abilities: [],
      dreamSeeds: [],
      lanternsLit: [],
      dreamDust: 0,
      charms: [],
      equipped: [],
      forge: { blade: 0, lamp: 0, cloak: 0 },
      player: null,
    });
  });

  it('F30-TC-03 đèn đã thắp lưu lại; bản lưu cũ không có đèn vẫn nạp được', () => {
    const { lanternsLit, ...old } = GOOD;
    const loaded = migrate(old)!;
    expect(loaded).not.toBeNull();
    const a = new GameState();
    a.import(loaded);
    expect([...a.lanternsLit]).toEqual([]);
    a.import(GOOD);
    expect([...a.lanternsLit]).toEqual(lanternsLit);
  });

  it('F5A-TC-03 import xóa dữ liệu cũ trước khi nạp', () => {
    const a = new GameState();
    a.lettersCollected.add('old');
    a.import(GOOD);
    expect(a.lettersCollected.has('old')).toBe(false);
  });
});

describe('SaveSystem (F5A T3)', () => {
  it('F5A-TC-04 save → load đúng; chưa có save ⇒ null', () => {
    const store = new MemoryStore();
    const s = new SaveSystem(store);
    expect(s.load()).toBeNull();
    s.save(GOOD);
    expect(store.getItem(SAVE_KEY)).not.toBeNull();
    expect(s.load()).toEqual(GOOD);
    s.clear();
    expect(s.load()).toBeNull();
  });

  it('F5A-TC-05 JSON hỏng, thiếu trường, version lớn hơn ⇒ null, không ném', () => {
    const store = new MemoryStore();
    const s = new SaveSystem(store, () => {});
    store.setItem(SAVE_KEY, '{not json');
    expect(s.load()).toBeNull();
    store.setItem(SAVE_KEY, JSON.stringify({ version: 1 }));
    expect(s.load()).toBeNull();
    store.setItem(SAVE_KEY, JSON.stringify({ ...GOOD, version: 99 }));
    expect(s.load()).toBeNull();
  });

  it('F5A-TC-06 store ném lỗi khi ghi/đọc ⇒ không ném, ghi cảnh báo', () => {
    const warnings: string[] = [];
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('full');
      },
      removeItem: () => {
        throw new Error('denied');
      },
    };
    const s = new SaveSystem(broken, (m) => warnings.push(m));
    expect(() => s.save(GOOD)).not.toThrow();
    expect(s.load()).toBeNull();
    expect(() => s.clear()).not.toThrow();
    expect(warnings.length).toBe(3);
  });
});
