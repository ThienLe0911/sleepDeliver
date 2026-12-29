/** Tên ảnh của các vật dùng chung luật nhưng mỗi khu một dáng (F33 FR9). */
export interface ZoneSkin {
  lift: string;
  /** Đảo bay thì có quầng sáng đỡ dưới; ghe nổi trên nước thì không. */
  liftGlow: boolean;
  rot: string;
  spring: string;
  lanternOff: string;
  lanternOn: string;
  crook: string;
  platform: string;
  boughMid: string;
  boughEnd: string;
  boughLeaves: string;
  boughTrunk: string;
}

const FOREST: ZoneSkin = {
  lift: 'trail_lift',
  liftGlow: true,
  rot: 'trail_rot',
  spring: 'trail_spring',
  lanternOff: 'moss_lantern_off',
  lanternOn: 'moss_lantern_on',
  crook: 'moss_crook',
  platform: 'forest_platform',
  boughMid: 'bough_mid',
  boughEnd: 'bough_end',
  boughLeaves: 'bough_leaves',
  boughTrunk: 'bough_trunk',
};

const SKINS: Record<string, ZoneSkin> = {
  zone_dusk_market: {
    lift: 'dusk_boat',
    liftGlow: false,
    rot: 'dusk_pads',
    spring: 'dusk_lotus',
    lanternOff: 'dusk_lantern_off',
    lanternOn: 'dusk_lantern_on',
    crook: 'dusk_pole',
    platform: 'dusk_dock',
    boughMid: 'dusk_walk_mid',
    boughEnd: 'dusk_walk_end',
    boughLeaves: 'dusk_walk_deco',
    boughTrunk: 'dusk_stilt',
  },
};

export const zoneSkin = (zoneId: string): ZoneSkin => SKINS[zoneId] ?? FOREST;
