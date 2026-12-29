import { describe, expect, it } from 'vitest';
import tuningJson from '../../../data/world/lantern_tuning.json';
import worldJson from '../../../data/world/world_map.json';
import { newSwingId, type AttackInfo } from '../../../src/combat/attack_info';
import { loadLanternTuning } from '../../../src/data_types/lantern_tuning';
import { loadWorldMap } from '../../../src/data_types/world_map';
import { roomHintText, roomHint } from '../../../src/world/room_hint';
import { Lantern } from '../../../src/world/lantern';
import { t } from '../../../src/core/i18n/text';
import { ALL_ZONES, zoneBundle } from '../../../src/zones/zone_catalog';
import { MOSS, reg } from './trail_rooms_spec';

const TUNING = loadLanternTuning(tuningJson, 'lantern_tuning.json');
const blow = (kindles = false): AttackInfo => ({
  damage: 1,
  knockbackPxS: 0,
  hitStopS: 0,
  shakeStrength: 0,
  parryable: false,
  grantsOil: false,
  ownerId: 'lam',
  faction: 'player',
  swingId: newSwingId(),
  ...(kindles ? { kindles: true as const } : {}),
});

describe('Rừng Đèn Lồng Rêu: bản đồ và đèn (F30)', () => {
  it('F30-TC-01 năm phòng, hai trại, bốn trang, 36 hạt, một trùm; lối vào chỉ mở khi khu 1 đã ngủ', () => {
    expect(MOSS).toHaveLength(5);
    expect(MOSS.flatMap((r) => r.benches)).toHaveLength(2);
    expect(MOSS.flatMap((r) => r.letters)).toHaveLength(4);
    expect(MOSS.filter((r) => r.boss)).toHaveLength(1);
    const seeds = MOSS.flatMap((r) => r.trail.seeds);
    expect(seeds).toHaveLength(36);
    expect(seeds.filter((s) => s.vine)).toHaveLength(5);
    expect(MOSS.flatMap((r) => r.letters).filter((l) => l.vine)).toHaveLength(1);
    const ids = loadWorldMap(worldJson).rooms.map((r) => r.id);
    expect(ids.filter((id) => id.startsWith('l'))).toHaveLength(5);
    const door = reg.get('f07_boss_arena').exits.find((e) => e.toRoom === 'l1_moss_path');
    expect(door?.whenAsleep).toBe(true);
    expect(reg.get('l1_moss_path').exits.map((e) => e.toRoom)).toContain('f07_boss_arena');
    for (const r of MOSS) expect(r.visual, r.id).toBe('parallax_lantern_moss');
  });

  it('F30-TC-01 ba loại quái mới đều có mặt, mỗi loại ít nhất ba con', () => {
    const foes = MOSS.flatMap((r) => r.enemies);
    for (const kind of ['yawn_cap', 'rot_stag', 'oil_moth'])
      expect(foes.filter((e) => e.kind === kind).length, kind).toBeGreaterThanOrEqual(3);
  });

  it('F30-TC-03 chém một nhát là cháy, báo đúng một lần, không nhận đòn nữa', () => {
    const l = new Lantern({ id: 'a', x: 0, y: 0 }, TUNING, false);
    let lit = 0;
    l.onKindled = () => (lit += 1);
    expect(l.hurtbox).not.toBeNull();
    expect(l.takeHit(blow())).toBe(1);
    expect([l.lit, l.warmth, lit]).toEqual([true, 1, 1]);
    expect(l.hurtbox).toBeNull();
    expect(l.takeHit(blow())).toBe(0);
    l.reset();
    expect([l.lit, lit]).toEqual([true, 1]);
  });

  it('F30-TC-03 đèn đã lưu thì cháy sẵn; đèn đấu trường không tính vào bùa', () => {
    expect(new Lantern({ id: 'a', x: 0, y: 0 }, TUNING, true).hurtbox).toBeNull();
    const ids = reg.lanternsIn('zone_lantern_moss');
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.some((id) => id.startsWith('l5_'))).toBe(false);
    expect(ids).toHaveLength(21);
  });

  it('F30-TC-03 biển tên phòng đếm đèn, nhắc chỗ cần Dây Leo', () => {
    const room = reg.get('l1_moss_path');
    const none = new Set<string>();
    const some = roomHint(room, none, () => false, new Set([room.trail.lanterns[0]!.id]));
    expect([some.lamps, some.lampTotal, some.vine]).toEqual([1, 5, true]);
    expect(roomHintText(some, t)).toContain('1/5');
    const all = roomHint(
      room,
      new Set(room.trail.seeds.map((s) => s.id)),
      () => true,
      new Set(room.trail.lanterns.map((l) => l.id)),
    );
    expect(all.vine).toBe(false);
  });

  it('F30-TC-05 mỗi khu có nhạc, trùm, kỹ năng, bùa riêng', () => {
    expect(ALL_ZONES.map((z) => z.zoneId)).toEqual([
      'zone_rain_station',
      'zone_lantern_moss',
      'zone_dusk_market',
    ]);
    for (const k of ['music', 'boss', 'ability', 'charm', 'endingKey'] as const)
      expect(new Set(ALL_ZONES.map((z) => z[k])).size, k).toBe(3);
    expect(zoneBundle('zone_lantern_moss').zone.ability).toBe('ability_firefly_vine');
    expect(zoneBundle('khu_la').zone.zoneId).toBe('zone_rain_station');
  });
});
