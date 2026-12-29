import rainMusic from '../../data/audio/music_rain_station.json';
import mossMusic from '../../data/audio/music_lantern_moss.json';
import duskMusic from '../../data/audio/music_dusk_market.json';
import inspectorBoss from '../../data/bosses/ticket_inspector.json';
import rootBoss from '../../data/bosses/mother_root.json';
import whaleBoss from '../../data/bosses/debt_whale.json';
import rainParallax from '../../data/visuals/parallax_rain_station.json';
import mossParallax from '../../data/visuals/parallax_lantern_moss.json';
import duskParallax from '../../data/visuals/parallax_dusk_market.json';
import rainZone from '../../data/zones/zone_rain_station.json';
import mossZone from '../../data/zones/zone_lantern_moss.json';
import duskZone from '../../data/zones/zone_dusk_market.json';
import { loadZoneData, type ZoneData } from '../data_types/zone_data';

/** Mọi thứ thuộc riêng một khu (ADR 015): dữ liệu thô, người dùng tự nạp và kiểm. */
export interface ZoneBundle {
  zone: ZoneData;
  music: unknown;
  boss: unknown;
  parallax: unknown;
  parallaxFile: string;
}

const RAW = [
  {
    zone: rainZone,
    music: rainMusic,
    boss: inspectorBoss,
    parallax: rainParallax,
    parallaxFile: 'parallax_rain_station.json',
  },
  {
    zone: mossZone,
    music: mossMusic,
    boss: rootBoss,
    parallax: mossParallax,
    parallaxFile: 'parallax_lantern_moss.json',
  },
  {
    zone: duskZone,
    music: duskMusic,
    boss: whaleBoss,
    parallax: duskParallax,
    parallaxFile: 'parallax_dusk_market.json',
  },
];

const BUNDLES: ReadonlyMap<string, ZoneBundle> = new Map(
  RAW.map((r) => [
    r.zone.zoneId,
    { ...r, zone: loadZoneData(r.zone, `${r.zone.zoneId}.json`) } satisfies ZoneBundle,
  ]),
);

export const ALL_ZONES: readonly ZoneData[] = [...BUNDLES.values()].map((b) => b.zone);

/** Khu lạ (phòng thử) dùng Khu 1. */
export function zoneBundle(zoneId: string): ZoneBundle {
  return BUNDLES.get(zoneId) ?? BUNDLES.get(rainZone.zoneId)!;
}
