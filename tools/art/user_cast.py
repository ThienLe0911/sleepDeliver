"""Quái, trùm và nhân vật phụ theo bộ hình của người chơi (F40): khớp và chuyển động từng clip."""
from math import cos, exp, pi, sin

import numpy as np
from art_puppet import blend, ease, move, ramp, scale, turn
from user_fox import J

TAU = 2 * pi
SPINE = [("b", "m", 14, 0), ("m", "t", 14, 0)]
WINGS = [("t", "b", 7, 1), ("rl", "wl", 9, 0), ("sl", "vl", 6, 0), ("rr", "wr", 8, 0), ("sr", "vr", 5, 0)]
MUSH = [("t", "c", 24, 1), ("c", "m", 9, 0), ("m", "b", 8, 0)]
FISH = [("a", "m", 11, 0), ("m", "n", 13, 0)]
STAG = [("hp", "ch", 12, 0.4), ("ch", "hd", 6, 0.6), ("hd", "no", 7, 1), ("hd", "a1", 6, 1), ("hd", "a2", 6, 1),
        ("ch", "f1", 5, 0.6), ("f1", "f2", 3, 0.6), ("ch", "g1", 4, -0.6), ("g1", "g2", 3, -0.6),
        ("hp", "b1", 6, 0.6), ("b1", "b2", 3, 0.6), ("hp", "c1", 4, -0.6), ("c1", "c2", 3, -0.6)]
OGRE = [("hp", "ch", 22, 0), ("ch", "nk", 14, 0.3), ("hd", "no", 20, 1),
        ("s1", "e1", 11, 1), ("e1", "h1", 10, 1), ("h1", "cl", 15, 1.4), ("h1", "cb", 6, 1.2),
        ("s2", "e2", 8, -0.4), ("e2", "h2", 8, -0.4),
        ("hp", "k1", 10, 0.2), ("k1", "p1", 7, 0.2), ("hp", "k2", 11, 0), ("k2", "p2", 8, 0)]
GIANT = [("hp", "ch", 48, 0), ("ch", "nk", 34, 0.3), ("nk", "hd", 34, 1),
         ("s1", "e1", 30, 0.8), ("e1", "h1", 28, 0.8), ("s2", "e2", 24, 0.6), ("e2", "h2", 26, 0.6),
         ("hp", "k1", 28, 0.2), ("k1", "p1", 26, 0.2), ("hp", "k2", 28, 0.2), ("k2", "p2", 26, 0.2)]
ELDER = [("b", "m", 40, 0), ("m", "t", 34, 0), ("l0", "l1", 10, 1)]


def post(x, top, bottom, cx=None):
    """Trục đứng: đáy, giữa, đỉnh."""
    return {"b": (x, bottom), "m": (x, (top + bottom) / 2), "t": (cx or x, top)}


# tên: (gốc, khớp, xương, cỡ phóng)
POSE = {
    "wisp_big": ((1365, 275), J("b=1365,312 m=1365,272 c=1360,225 t=1356,172"), [("b", "m", 34, 0), ("m", "c", 26, 0), ("c", "t", 14, 0)], 1),
    "wisp_warn": ((1605, 367), J("b=1608,386 m=1605,366 c=1594,346 t=1578,325"), [("b", "m", 16, 0), ("m", "c", 13, 0), ("c", "t", 8, 0)], 2.1),
    "wisp_dive": ((1712, 365), J("b=1728,378 m=1712,364 c=1692,350 t=1668,332"), [("b", "m", 16, 0), ("m", "c", 13, 0), ("c", "t", 8, 0)], 2.1),
    "wisp_dim": ((1504, 495), J("b=1504,512 m=1504,494 c=1502,472 t=1502,452"), [("b", "m", 16, 0), ("m", "c", 13, 0), ("c", "t", 8, 0)], 2.1),
    "wisp_bubble": ((1602, 483), post(1602, 455, 512), SPINE, 1.75),
    "wisp_sleep": ((1698, 493), post(1698, 474, 512), SPINE, 1.9),
    "mush_a": ((1503, 730), J("t=1503,653 c=1503,684 m=1505,702 b=1499,729"), MUSH, 1),
    "mush_warn": ((1711, 730), J("t=1711,650 c=1711,684 m=1713,702 b=1706,729"), MUSH, 1),
    "mush_boom": ((1808, 730), post(1808, 645, 729), SPINE, 1),
    "mush_puff": ((1905, 730), post(1905, 645, 729), SPINE, 1),
    "mush_land": ((1599, None), post(1599, 822, 871), SPINE, 1),
    "mush_sleep": ((1700, None), post(1698, 833, 874), SPINE, 1),
    "goblin_big": ((118, 1099), J("hd=128,990 no=140,1000 nk=118,1010 ch=112,1026 hp=118,1056 s1=84,1006 e1=70,1036 h1=78,1066 cl=124,1086 cb=52,1054 s2=148,1012 e2=162,1040 h2=166,1068 k1=96,1078 p1=92,1096 k2=138,1074 p2=146,1096"), OGRE, 1),
    "goblin_swing": ((353, None), {**post(352, 1012, 1085), "h": (393, 1027), "w": (358, 988)}, [("b", "m", 18, 0), ("m", "t", 18, 0), ("h", "w", 9, 0.5)], 1.6),
    "goblin_sit": ((818, None), post(816, 1020, 1083), SPINE, 1.6),
    "goblin_doze": ((915, None), post(912, 1020, 1083), SPINE, 1.6),
    "goblin_nap": ((1012, None), post(1010, 1036, 1082), SPINE, 1.6),
    "golem_big": ((200, 524), J("hd=210,190 nk=207,258 ch=202,300 hp=205,388 s1=118,270 e1=92,345 h1=92,455 s2=272,275 e2=292,360 h2=302,455 k1=165,450 p1=145,515 k2=238,450 p2=246,510"), GIANT, 1),
    "golem_raise": ((721, None), {**post(721, 220, 322), "s1": (690, 240), "h1": (684, 205), "s2": (752, 240), "h2": (758, 205)}, [("b", "m", 24, 0), ("m", "t", 20, 0.4), ("s1", "h1", 18, 0), ("s2", "h2", 18, 0)], 2.75),
    "golem_slam": ((868, 320), post(866, 230, 318), [("b", "m", 24, 0), ("m", "t", 24, 0)], 2.75),
    "golem_quake": ((1010, 320), post(1010, 225, 318), [("b", "m", 24, 0), ("m", "t", 24, 0)], 2.75),
    "golem_rage": ((567, None), post(567, 562, 700), [("b", "m", 24, 0), ("m", "t", 24, 0)], 2.65),
    "golem_kneel": ((420, None), post(420, 772, 880), [("b", "m", 24, 0), ("m", "t", 24, 0)], 2.75),
    "golem_bloom": ((862, None), post(862, 772, 880), [("b", "m", 24, 0), ("m", "t", 24, 0)], 2.75),
    "keeper_stand": ((1088, None), {**post(1098, 890, 1075), "l0": (1108, 1000), "l1": (1108, 1045)}, ELDER, 1),
    "keeper_forge": ((1492, None), post(1492, 950, 1070), [("b", "m", 34, 0), ("m", "t", 30, 0)], 1.32),
    "ronin": ((1808, None), {**post(1812, 895, 1078), "l0": (1775, 975), "l1": (1757, 1060)}, ELDER, 1),
    "yawn_still": ((1090, None), J("b=1090,264 m=1090,238 t=1080,204"), [("b", "m", 13, 0), ("m", "t", 22, 0)], 1),
    "yawn_smile": ((1206, None), J("b=1206,264 m=1206,238 t=1196,204"), [("b", "m", 13, 0), ("m", "t", 22, 0)], 1),
    "yawn_yawn": ((1318, None), J("b=1318,264 m=1318,238 t=1306,204"), [("b", "m", 13, 0), ("m", "t", 22, 0)], 1),
    "yawn_sleep": ((1566, None), post(1566, 216, 262), SPINE, 1),
    "stag_stand": ((1080, None), J("hp=1065,358 ch=1086,358 hd=1103,356 no=1113,364 a1=1093,326 a2=1119,331 f1=1090,376 f2=1092,391 g1=1082,376 g2=1083,390 b1=1060,374 b2=1057,391 c1=1067,376 c2=1066,390"), STAG, 1),
    "stag_walk": ((1206, None), J("hp=1190,358 ch=1220,358 hd=1238,358 no=1249,365 a1=1218,326 a2=1246,332 f1=1216,375 f2=1214,391 g1=1231,373 g2=1229,386 b1=1180,375 b2=1172,392 c1=1194,376 c2=1199,390"), STAG, 1),
    "stag_charge": ((1330, None), J("hp=1318,358 ch=1344,358 hd=1360,360 no=1369,367 a1=1342,326 a2=1370,332 f1=1346,375 f2=1355,391 g1=1352,372 g2=1364,387 b1=1302,372 b2=1283,381 c1=1311,373 c2=1303,383"), STAG, 1),
    "stag_sleep": ((1450, None), post(1452, 345, 390), SPINE, 1),
    "moth_a": ((1092, 502), J("t=1097,470 b=1088,503 rl=1086,484 wl=1058,460 sl=1085,492 vl=1066,496 rr=1100,480 wr=1120,464 sr=1100,492 vr=1106,498"), WINGS, 1),
    "moth_shine": ((1330, 502), J("t=1330,462 b=1329,500 rl=1322,476 wl=1295,459 sl=1322,488 vl=1303,490 rr=1338,476 wr=1364,460 sr=1338,488 vr=1354,490"), WINGS, 1),
    "moth_sleep": ((1450, 503), post(1450, 474, 502), SPINE, 1),
    "fish_swim": ((1074, 674), J("a=1042,658 m=1070,658 n=1100,660"), FISH, 1),
    "fish_gulp": ((1304, 674), J("a=1272,660 m=1300,658 n=1330,658"), FISH, 1),
    "fish_bite": ((1414, 674), J("a=1383,660 m=1410,658 n=1440,660"), FISH, 1),
    "fish_sleep": ((1532, 678), J("a=1500,670 m=1530,665 n=1562,667"), FISH, 1),
    "hat_hover": ((1084, 777), post(1088, 744, 784, 1074), SPINE, 1),
    "hat_tilt": ((1200, 777), post(1204, 744, 784, 1190), SPINE, 1),
    "hat_fly": ((1306, 780), J("b=1282,778 m=1306,768 t=1332,752"), SPINE, 1),
    "hat_dizzy": ((1416, 780), J("b=1396,780 m=1416,768 t=1440,745"), SPINE, 1),
    "hat_sleep": ((1526, 789), post(1528, 752, 787), SPINE, 1),
    "boat_drift": ((1205, 897), {**post(1205, 875, 896), "l0": (1222, 882), "l1": (1229, 850)}, [("b", "m", 24, 0), ("m", "t", 24, 0), ("l0", "l1", 9, 1)], 1),
    "boat_red": ((1326, 897), {**post(1326, 875, 896), "l0": (1344, 882), "l1": (1351, 850)}, [("b", "m", 24, 0), ("m", "t", 24, 0), ("l0", "l1", 9, 1)], 1),
    "boat_ram": ((1448, 897), {**post(1448, 875, 896), "l0": (1466, 882), "l1": (1473, 850)}, [("b", "m", 24, 0), ("m", "t", 24, 0), ("l0", "l1", 9, 1)], 1),
    "boat_sleep": ((1571, 897), post(1571, 865, 896), SPINE, 1),
    "bo_a": ((1098, 277), J("t=1099,277 b=1076,306 rl=1092,272 wl=1054,247 sl=1090,278 vl=1062,280 rr=1102,268 wr=1121,246 sr=1100,290 vr=1098,304"), WINGS, 1),
}

# nhân vật: (px thế giới mỗi px nguồn, scale khi vẽ, các clip: (số khung, lặp, giây hoặc fps cũ))
ACTORS = {
    "wisp": (1.08, 1.2, {"fly": (16, 10.0), "warn": (8, 25.0), "dive": (8, 25.0), "sleep": (12, 5.0), "burst": (12, None, 0.5)}),
    "mushroom": (1.55, 1.2, {"float": (21, 8), "drift": (12, 5), "warn": (10, None, 0.4), "pulse": (9, None, 0.35), "hurt": (11, None, 0.3), "death": (17, None, 0.9)}),
    "goblin": (1.36, 1.2, {"stone": (1, 1), "walk": (20, 14), "warn": (11, None, 0.55), "strike": (4, None, 0.2), "recover": (11, None, 0.9), "hurt": (10, None, 0.3), "death": (19, None, 1.0)}),
    "golem": (0.78, 1.1, {"idle": (21, 8), "rage": (16, 9), "slam": (28, None, 1.5), "hurt": (8, None, 0.4), "death": (24, None, 2.4)}),
    "keeper": (0.98, 1.1, {"idle": (12, 5), "brew": (12, 5)}),
    "ronin": (0.98, 1.1, {"idle": (12, 5)}),
    "bo": (0.95, 1.1, {"fly": (8, 22), "glow": (8, 26)}),
    "yawncap": (2.95, 1.6, {"nod": (16, 4.71), "inhale": (10, None, 0.9), "yawn": (18, None, 3.2), "hurt": (7, None, 0.26), "death": (16, None, 1.1)}),
    "stag": (3.7, 1.7, {"walk": (14, 9.33), "paw": (14, None, 0.8), "charge": (12, 28.57), "pant": (12, 12.0), "hurt": (6, None, 0.26), "death": (13, None, 1.1)}),
    "moth": (2.1, 1.4, {"fly": (10, 33.33), "cling": (10, 12.5), "death": (12, None, 1.1)}),
    "coinfish": (2.4, 1.5, {"leap": (16, None, 1.15), "swim": (10, 14.29), "hurt": (6, None, 0.26), "death": (14, None, 1.1)}),
    "leafhat": (2.45, 1.5, {"hover": (14, 6.36), "tilt": (10, None, 0.7), "fly": (8, 30.77), "dizzy": (12, 10.0), "hurt": (6, None, 0.26), "death": (13, None, 1.1)}),
    "ghostboat": (3.5, 1.7, {"drift": (14, 5.38), "back": (12, None, 1.0), "ram": (8, 16.0), "idle": (12, 6.67), "hurt": (6, None, 0.26), "death": (13, None, 1.1)}),
}
ZONE = {**{a: "zone_rain_station" for a in ("mushroom", "goblin", "golem", "keeper", "ronin")},
        **{a: "zone_lantern_moss" for a in ("yawncap", "stag", "moth")},
        **{a: "zone_dusk_market" for a in ("coinfish", "leafhat", "ghostboat")}}


class Cast:
    def __init__(self, joints):
        self.p = joints

    def s(self, u, lag=0.0, n=1):
        return sin(u * TAU * n - lag)

    def fade(self, a, b, k):
        return [(a[0], 1 - k, a[1]), (b[0], k, b[1])]

    def bend(self, j, deg, sx=1.0, sy=1.0, pivot="b"):
        """Uốn cả hình quanh gốc, đỉnh nghiêng nhiều hơn thân."""
        base = np.array([0.0, 0.0]) if pivot is None else j[pivot]
        j = scale(j, sx, sy, base)
        j = turn(j, " ".join(k for k in j if k != "b"), base, deg * 0.5)
        return turn(j, " ".join(k for k in j if k in ("t", "c", "hd")), "m", deg * 0.5)

    # --- Ma Trơi ---
    def flame(self, j, u, wave=8.0, n=1):
        j = turn(j, "c t", "m", wave * 0.5 * self.s(u, 0, n))
        return turn(j, "t", "c", wave * 1.8 * self.s(u, 1.3, n))

    def wisp_fly(self, u):
        j = scale(self.flame(self.p["wisp_big"], u, 9), 1 - 0.02 * self.s(u), 1 + 0.03 * self.s(u))
        return [("wisp_big", 1, j)]

    def wisp_warn(self, u):
        j = turn(self.p["wisp_warn"], "*", (0, 0), 26)
        return [("wisp_warn", 1, scale(self.flame(j, u, 7, 2), 1 + 0.06 * self.s(u, 0, 2), 1 + 0.06 * self.s(u, 1, 2)))]

    def wisp_dive(self, u):
        j = turn(self.p["wisp_dive"], "*", (0, 0), 52)
        return [("wisp_dive", 1, scale(self.flame(j, u, 7, 2), 1, 1.06 + 0.05 * self.s(u, 1, 2)))]

    def wisp_sleep(self, u):
        return [("wisp_sleep", 1, scale(self.p["wisp_sleep"], 1 + 0.03 * self.s(u), 1 - 0.045 * self.s(u), (0, 34)))]

    def wisp_burst(self, u):
        k = ramp(u, 0.18, 0.5)
        dim = scale(self.flame(self.p["wisp_dim"], u, 7), 1 - 0.1 * k, 1 - 0.1 * k)
        size = 0.7 + 0.35 * ease(u) + 0.03 * self.s(u, 0, 2)
        orb = scale(self.p["wisp_bubble"], size, size)
        return self.fade(("wisp_dim", dim), ("wisp_bubble", orb), k)

    # --- Nấm Dù ---
    def stem(self, j, u, deg=9.0, n=1):
        j = turn(j, "m b", "c", deg * 0.5 * self.s(u, 0.8, n))
        return turn(j, "b", "m", deg * 1.6 * self.s(u, 1.9, n))

    def mushroom_float(self, u):
        b = self.s(u)
        j = self.stem(self.p["mush_a"], u, 8)
        j = move(j, "t", 0, -1.6 * b)
        return [("mush_a", 1, {k: v + np.array([0, -2.2 * self.s(u, 0.9)]) for k, v in scale(j, 1 + 0.025 * b, 1 - 0.02 * b, (0, -46)).items()})]

    def mushroom_drift(self, u):
        return [("mush_a", 1, self.stem(move(self.p["mush_a"], "t c", 1.4 * self.s(u), 0), u, 12))]

    def mushroom_warn(self, u):
        k = ramp(u, 0, 0.35)
        shake = sin(u * TAU * 4) * u * 1.4
        grow = 1 + 0.12 * ease(u)
        a = scale(self.p["mush_a"], 1 + 0.08 * k, 1 - 0.08 * k, (0, -40))
        w = move(scale(self.stem(self.p["mush_warn"], u, 7, 2), grow, 0.94 + 0.12 * u, (0, -40)), "t c m b", shake, 0)
        return self.fade(("mush_a", a), ("mush_warn", w), k)

    def mushroom_pulse(self, u):
        if u < 0.5:
            k = ramp(u, 0, 0.16)
            size = 0.75 + 0.55 * ease(u * 2)
            boom = scale(self.p["mush_boom"], size, size, (0, -43))
            return self.fade(("mush_warn", scale(self.p["mush_warn"], 1.15, 1.02, (0, -40))), ("mush_boom", boom), k)
        k = ramp(u, 0.5, 0.85)
        size = 1.3 + 0.1 * u
        back = scale(self.p["mush_a"], 0.86 + 0.14 * k, 0.86 + 0.14 * k, (0, -40))
        return [("mush_puff", 1 - k, scale(self.p["mush_puff"], size, size, (0, -43))), ("mush_a", k, back)]

    def mushroom_hurt(self, u):
        k = exp(-u * 4) * cos(u * 14)
        j = scale(self.p["mush_a"], 1 + 0.2 * k, 1 - 0.22 * k, (0, -40))
        return [("mush_a", 1, turn(j, "m b", "c", -30 * k))]

    def mushroom_death(self, u):
        fall = ease(u / 0.4) if u < 0.4 else 1
        a = scale(self.stem(self.p["mush_a"], u, 14), 1, 1 - 0.3 * fall, (0, 0))
        land = scale(self.p["mush_land"], 1 + 0.1 * exp(-((u - 0.45) / 0.08) ** 2), 1 - 0.14 * exp(-((u - 0.45) / 0.08) ** 2))
        if u < 0.6:
            return self.fade(("mush_a", a), ("mush_land", land), ramp(u, 0.28, 0.42))
        return self.fade(("mush_land", land), ("mush_sleep", self.p["mush_sleep"]), ramp(u, 0.6, 0.76))

    # --- Yêu Tinh Đá ---
    def ogre(self, breath=0.0, lean=0.0, head=0.0, arm=0.0, fore=0.0, club=0.0, off=0.0, sink=0.0):
        j = self.p["goblin_big"]
        upper = "ch nk hd no s1 e1 h1 cl cb s2 e2 h2"
        j = turn(move(j, upper, 0, -breath + sink), upper, "hp", lean)
        j = move(j, "hp", 0, sink)
        j = turn(j, "hd no", "nk", head)
        j = turn(j, "e1 h1 cl cb", "s1", arm)
        j = turn(j, "h1 cl cb", "e1", fore)
        j = turn(j, "cl cb", "h1", club)
        return turn(j, "e2 h2", "s2", off)

    def goblin_stone(self, u):
        return [("goblin_big", 1, self.p["goblin_big"])]

    def goblin_walk(self, u):
        s = self.s(u)
        j = self.ogre(1.6 * abs(cos(u * TAU)), 3 + 1.5 * self.s(u, 0, 2), -2 + 2 * self.s(u, 0.6, 2), 4 * s, 3 * s, 2 * self.s(u, 1), -11 * s)
        step, lift1, lift2 = 5 * s, max(0, cos(u * TAU)) * 5, max(0, -cos(u * TAU)) * 5
        j = move(move(j, "p1", step, -lift1), "k1", step * 0.6, -lift1 * 0.6)
        return [("goblin_big", 1, move(move(j, "p2", -step, -lift2), "k2", -step * 0.6, -lift2 * 0.6))]

    def _raised(self, back=0.0, sy=1.0):
        j = scale(self.p["goblin_swing"], 1, sy)
        return turn(turn(j, "m t h w", "b", -back), "w", "h", -back * 1.4)

    def goblin_warn(self, u):
        a = self.ogre(2 * u, -9 * ramp(u, 0, 0.4), -6 * ramp(u, 0, 0.4), -28 * ramp(u, 0, 0.4), -20 * ramp(u, 0, 0.4), 0, 14 * u)
        w = ramp(u, 0.4, 1)
        return self.fade(("goblin_big", a), ("goblin_swing", self._raised(10 * w + 1.2 * sin(u * 40) * w, 1 + 0.05 * w)), ramp(u, 0.3, 0.5))

    def goblin_strike(self, u):
        k = ease(u)
        up = turn(self._raised(10 - 40 * k, 1 - 0.1 * k), "w", "h", 60 * k)
        down = self.ogre(0, 17, 8, -16, -10, -12, -14, 6)
        return self.fade(("goblin_swing", up), ("goblin_big", down), ramp(u, 0.3, 0.75))

    def goblin_recover(self, u):
        k = 1 - ramp(u, 0.45, 1)
        pant = 1.5 * self.s(u, 0, 2)
        return [("goblin_big", 1, self.ogre(pant, 17 * k, 8 * k + 2 * self.s(u, 0.8, 2) * k, -16 * k, -10 * k, -12 * k, -14 * k, 6 * k))]

    def goblin_hurt(self, u):
        k = exp(-u * 3.2) * (1 - u)
        return [("goblin_big", 1, self.ogre(0, -15 * k, -16 * k, -22 * k, -14 * k, -8 * k, 24 * k, 2 * k))]

    def goblin_death(self, u):
        sink = ramp(u, 0, 0.3)
        a = scale(self.ogre(0, 8 * sink, 14 * sink, 6 * sink, 0, 0, -8 * sink, 6 * sink), 1 + 0.05 * sink, 1 - 0.2 * sink)
        sit = scale(self.p["goblin_sit"], 1, 1 + 0.1 * (1 - ramp(u, 0.25, 0.42)))
        if u < 0.5:
            return self.fade(("goblin_big", a), ("goblin_sit", sit), ramp(u, 0.2, 0.36))
        doze = self.bend(self.p["goblin_doze"], -8 * ramp(u, 0.6, 0.8))
        if u < 0.72:
            return self.fade(("goblin_sit", self.bend(sit, -6 * ramp(u, 0.5, 0.65))), ("goblin_doze", doze), ramp(u, 0.52, 0.64))
        return self.fade(("goblin_doze", doze), ("goblin_nap", self.p["goblin_nap"]), ramp(u, 0.74, 0.86))

    # --- Thạch Vệ ---
    def giant(self, u=0.0, breath=1.0, lean=0.0, arms=0.0, sink=0.0):
        j = self.p["golem_big"]
        b = self.s(u) * breath
        upper = "ch nk hd s1 e1 h1 s2 e2 h2"
        j = turn(move(j, upper, 0, -3.2 * b + sink), upper, "hp", lean)
        j = move(j, "hp", 0, sink)
        j = turn(j, "hd", "nk", 2.2 * self.s(u, 0.8) * breath + lean * 0.6)
        j = move(j, "s1 s2", 0, -1.6 * self.s(u, 0.4) * breath)
        j = turn(turn(j, "e1 h1", "s1", 2.4 * self.s(u, 0.7) * breath + arms), "h1", "e1", 3 * self.s(u, 1.2) * breath + arms * 0.6)
        return turn(turn(j, "e2 h2", "s2", -2.4 * self.s(u, 0.7) * breath - arms), "h2", "e2", -3 * self.s(u, 1.2) * breath - arms * 0.6)

    def golem_idle(self, u):
        return [("golem_big", 1, self.giant(u))]

    def golem_rage(self, u):
        j = self.p["golem_rage"]
        return [("golem_rage", 1, self.bend(j, 1.6 * self.s(u, 0.5), 1 + 0.012 * self.s(u, 0, 2), 1 + 0.02 * self.s(u, 0, 2)))]

    def golem_slam(self, u):
        base = self.giant(0, 1, 0, 22 * ramp(u, 0, 0.16), 6 * ramp(u, 0, 0.14))
        up = ramp(u, 0.12, 0.42)
        high = scale(self.p["golem_raise"], 1 - 0.03 * up, 0.94 + 0.12 * up)
        if u < 0.3:
            return self.fade(("golem_big", base), ("golem_raise", high), ramp(u, 0.1, 0.24))
        drop = ramp(u, 0.44, 0.54)
        high = scale(high, 1 + 0.06 * drop, 1 - 0.22 * drop)
        hit = exp(-((u - 0.55) / 0.05) ** 2)
        low = scale(self.p["golem_slam"], 1 + 0.06 * hit, 1 - 0.08 * hit)
        if u < 0.62:
            return self.fade(("golem_raise", high), ("golem_slam", low), ramp(u, 0.46, 0.54))
        back = ramp(u, 0.72, 0.94)
        low = scale(self.p["golem_slam"], 1 - 0.03 * back, 1 + 0.14 * back)
        return self.fade(("golem_slam", low), ("golem_big", self.giant(0, 1, 0, 22 * (1 - back), 12 * (1 - back))), ramp(u, 0.76, 0.9))

    def golem_hurt(self, u):
        k = exp(-u * 3) * (1 - u)
        return [("golem_big", 1, self.giant(0, 1, -7 * k, 14 * k, 5 * k))]

    def golem_death(self, u):
        k = ramp(u, 0, 0.3)
        big = scale(self.giant(u, 1, 5 * k, 8 * k, 18 * k), 1 + 0.03 * k, 1 - 0.16 * k)
        kneel = scale(self.p["golem_kneel"], 1, 1.1 - 0.1 * ramp(u, 0.25, 0.45))
        if u < 0.55:
            return self.fade(("golem_big", big), ("golem_kneel", kneel), ramp(u, 0.24, 0.42))
        return self.fade(("golem_kneel", kneel), ("golem_bloom", self.p["golem_bloom"]), ramp(u, 0.62, 0.95))

    # --- người trong rừng ---
    def keeper_idle(self, u):
        j = self.bend(self.p["keeper_stand"], 1.1 * self.s(u), 1, 1 + 0.008 * self.s(u, 0.6))
        return [("keeper_stand", 1, turn(j, "l1", "l0", 5 * self.s(u, 1.2)))]

    def keeper_brew(self, u):
        return [("keeper_forge", 1, self.bend(self.p["keeper_forge"], 1.6 * self.s(u), 1, 1 + 0.012 * self.s(u, 0.6)))]

    def ronin_idle(self, u):
        j = self.bend(self.p["ronin"], 0.7 * self.s(u), 1, 1 + 0.008 * self.s(u, 0.6))
        return [("ronin", 1, turn(j, "l1", "l0", 6 * self.s(u, 1.4)))]

    # --- cánh ---
    def flap(self, j, a):
        for tip, root, k in (("wl", "rl", 1), ("vl", "sl", 0.8), ("wr", "rr", -1), ("vr", "sr", -0.8)):
            j = turn(j, tip, root, a * k)
        return j

    def bo_fly(self, u):
        return [("bo_a", 1, turn(self.flap(self.p["bo_a"], 24 * self.s(u)), "b", "t", 7 * self.s(u, 1)))]

    def bo_glow(self, u):
        return [("bo_a", 1, scale(self.flap(self.p["bo_a"], 30 * self.s(u)), 1.1, 1.1))]

    def moth_fly(self, u):
        return [("moth_a", 1, {k: v + np.array([0, 1.6 * self.s(u, 1)]) for k, v in self.flap(self.p["moth_a"], 26 * self.s(u)).items()})]

    def moth_cling(self, u):
        return [("moth_shine", 1, self.flap(self.p["moth_shine"], 9 * self.s(u)))]

    def moth_death(self, u):
        a = turn(self.flap(self.p["moth_a"], 20 * sin(u * 30) * (1 - u)), "*", (0, -16), 50 * ramp(u, 0, 0.5))
        return self.fade(("moth_a", a), ("moth_sleep", scale(self.p["moth_sleep"], 1, 1 - 0.1 * (1 - ramp(u, 0.5, 0.8)))), ramp(u, 0.36, 0.56))

    # --- Khu 2 ---
    def yawncap_nod(self, u):
        return [("yawn_still", 1, self.bend(self.p["yawn_still"], 4 * self.s(u), 1 + 0.015 * self.s(u, 0.8), 1 - 0.025 * self.s(u, 0.8)))]

    def yawncap_inhale(self, u):
        k = ease(u)
        return self.fade(("yawn_still", self.bend(self.p["yawn_still"], -8 * k)),
                         ("yawn_smile", self.bend(self.p["yawn_smile"], -11 * k, 1 + 0.09 * k, 1 + 0.07 * k)), ramp(u, 0, 0.25))

    def yawncap_yawn(self, u):
        k = ramp(u, 0, 0.12) - ramp(u, 0.8, 1)
        w = 0.02 * sin(u * TAU * 4)
        y = self.bend(self.p["yawn_yawn"], 9 * k, 1 + 0.05 * k + w, 1 - 0.06 * k - w)
        if u < 0.5:
            return self.fade(("yawn_smile", self.bend(self.p["yawn_smile"], -11 + 20 * k, 1.09, 1.07)), ("yawn_yawn", y), ramp(u, 0, 0.1))
        return self.fade(("yawn_yawn", y), ("yawn_still", self.p["yawn_still"]), ramp(u, 0.84, 0.96))

    def yawncap_hurt(self, u):
        k = exp(-u * 3) * cos(u * 9)
        return [("yawn_still", 1, self.bend(self.p["yawn_still"], -15 * k, 1 + 0.12 * k, 1 - 0.14 * k))]

    def yawncap_death(self, u):
        a = self.bend(self.p["yawn_still"], 26 * ease(u / 0.5), 1, 1 - 0.12 * ease(u / 0.5))
        hit = exp(-((u - 0.5) / 0.1) ** 2)
        return self.fade(("yawn_still", a), ("yawn_sleep", scale(self.p["yawn_sleep"], 1 + 0.08 * hit, 1 - 0.12 * hit)), ramp(u, 0.36, 0.54))

    def legs(self, j, u, reach, lift, order=(0, 0.5, 0.25, 0.75)):
        for leg, d in zip("fgbc", order):
            a = (u + d) * TAU
            j = move(j, leg + "2", reach * cos(a), -lift * max(0, -sin(a)))
            j = move(j, leg + "1", reach * 0.5 * cos(a), -lift * 0.5 * max(0, -sin(a)))
        return j

    def stag_walk(self, u):
        j = move(self.p["stag_stand"], "hp ch hd no a1 a2", 0, -0.7 * self.s(u, 0, 2))
        j = turn(j, "hd no a1 a2", "ch", 2.5 * self.s(u, 0.7, 2))
        return [("stag_stand", 1, self.legs(j, u, 4.5, 4))]

    def stag_paw(self, u):
        k = ramp(u, 0, 0.25)
        j = turn(self.p["stag_walk"], "hd no a1 a2", "ch", 22 * k + 2 * self.s(u, 0, 2))
        j = move(j, "ch f1 g1", 0, 1.5 * k)
        j = move(j, "g2", -5 * self.s(u, 0, 2), -4 * max(0, self.s(u, 1, 2)))
        return [("stag_walk", 1, move(j, "hp ch hd no a1 a2 b1 c1", -3 * ramp(u, 0.7, 1), 0))]

    def stag_charge(self, u):
        j = self.p["stag_charge"]
        c = cos(u * TAU)
        j = turn(j, "hd no a1 a2", "ch", 14 + 3 * self.s(u))
        j = turn(j, "ch hd no a1 a2 f1 g1", "hp", 3.5 * self.s(u))
        j = move(move(j, "f2 g2", -7 * (0.5 - 0.5 * c), -4 * max(0, -self.s(u))), "f1 g1", -3 * (0.5 - 0.5 * c), 0)
        j = move(move(j, "b2 c2", 9 * (0.5 - 0.5 * c), -4 * max(0, self.s(u))), "b1 c1", 4 * (0.5 - 0.5 * c), 0)
        return [("stag_charge", 1, {k: v + np.array([0, -1.6 - 1.6 * c]) for k, v in j.items()})]

    def stag_pant(self, u):
        j = move(self.p["stag_stand"], "ch hp", 0, 0.9 * self.s(u))
        return [("stag_stand", 1, turn(j, "hd no a1 a2", "ch", 24 + 4 * self.s(u, 0.7)))]

    def stag_hurt(self, u):
        k = exp(-u * 3) * (1 - u)
        j = turn(self.p["stag_stand"], "ch hd no a1 a2 f1 f2 g1 g2", "hp", -12 * k)
        return [("stag_stand", 1, turn(j, "hd no a1 a2", "ch", -16 * k))]

    def stag_death(self, u):
        k = ramp(u, 0, 0.45)
        j = scale(turn(self.p["stag_stand"], "hd no a1 a2", "ch", 20 * k), 1.04, 1 - 0.35 * k)
        z = scale(self.p["stag_sleep"], 1, 1.08 - 0.08 * ramp(u, 0.4, 0.8))
        return self.fade(("stag_stand", j), ("stag_sleep", z), ramp(u, 0.34, 0.56))

    # --- Khu 3 ---
    def wave(self, j, u, deg=12.0, n=1):
        j = turn(j, "a", "m", deg * self.s(u, 0, n))
        return turn(j, "n", "m", -deg * 0.35 * self.s(u, 0.8, n))

    def coinfish_swim(self, u):
        return [("fish_swim", 1, self.wave(self.p["fish_swim"], u, 13))]

    def coinfish_leap(self, u):
        ang = -58 + 116 * u
        k = ramp(u, 0.2, 0.36) - ramp(u, 0.7, 0.85)
        spin = lambda j: turn(self.wave(j, u, 12, 3), "*", (0, -16), ang)
        return self.fade(("fish_swim", spin(self.p["fish_swim"])), ("fish_bite", spin(self.p["fish_bite"])), k)

    def coinfish_hurt(self, u):
        k = exp(-u * 3)
        return [("fish_gulp", 1, turn(self.wave(self.p["fish_gulp"], u, 24 * k, 2), "*", (0, -16), -18 * k))]

    def coinfish_death(self, u):
        k = ramp(u, 0.1, 0.5)
        return self.fade(("fish_gulp", turn(self.wave(self.p["fish_gulp"], u, 14 * (1 - k), 2), "*", (0, -16), 14 * k)),
                         ("fish_sleep", self.wave(self.p["fish_sleep"], u, 4 * (1 - u))), ramp(u, 0.3, 0.5))

    def leafhat_hover(self, u):
        j = turn(self.p["hat_hover"], "*", (0, -14), 5 * self.s(u))
        return [("hat_hover", 1, {k: v + np.array([0, -1.8 * self.s(u, 1)]) for k, v in j.items()})]

    def leafhat_tilt(self, u):
        k = ease(u)
        a = turn(self.p["hat_tilt"], "*", (0, -14), -14 * k + 3 * sin(u * 34) * k)
        f = turn(self.p["hat_fly"], "*", (0, -12), -10 * (1 - k))
        return self.fade(("hat_tilt", a), ("hat_fly", f), ramp(u, 0.72, 0.95))

    def leafhat_fly(self, u):
        j = turn(self.p["hat_fly"], "*", (0, -12), 11 * self.s(u))
        return [("hat_fly", 1, scale(j, 1 + 0.07 * self.s(u, 0.5), 1 - 0.12 * self.s(u, 0.5), (0, -12)))]

    def leafhat_dizzy(self, u):
        return [("hat_dizzy", 1, turn(self.p["hat_dizzy"], "*", (0, -8), 11 * self.s(u)))]

    def leafhat_hurt(self, u):
        k = exp(-u * 3) * cos(u * 8)
        return [("hat_tilt", 1, scale(turn(self.p["hat_tilt"], "*", (0, -14), -26 * k), 1 + 0.1 * k, 1 - 0.12 * k, (0, -14)))]

    def leafhat_death(self, u):
        k = ease(u / 0.55)
        a = turn(self.p["hat_dizzy"], "*", (0, -8), -50 * k)
        hit = exp(-((u - 0.6) / 0.1) ** 2)
        return self.fade(("hat_dizzy", a), ("hat_sleep", scale(self.p["hat_sleep"], 1 + 0.06 * hit, 1 - 0.12 * hit)), ramp(u, 0.42, 0.6))

    def hull(self, name, u, roll, lamp, bob=0.8, tip=0.0):
        j = turn(self.p[name], "l1", "l0", lamp * self.s(u, 1.1))
        j = turn(j, "*", (0, -8), roll * self.s(u) + tip)
        return {k: v + np.array([0, bob * self.s(u, 0.9)]) for k, v in j.items()}

    def ghostboat_drift(self, u):
        return [("boat_drift", 1, self.hull("boat_drift", u, 1.8, 5))]

    def ghostboat_back(self, u):
        k = ease(u)
        return self.fade(("boat_drift", self.hull("boat_drift", u, 1.8, 5, 0.8, -7 * k)),
                         ("boat_red", self.hull("boat_red", u, 1, 9, 0.6, -11 * k)), ramp(u, 0.05, 0.3))

    def ghostboat_ram(self, u):
        return [("boat_red", 1, self.hull("boat_red", u, 1.6, 6, 0.9, 6))]

    def ghostboat_idle(self, u):
        return [("boat_ram", 1, self.hull("boat_ram", u, 2.2, 8, 0.9, 2))]

    def ghostboat_hurt(self, u):
        k = exp(-u * 3) * cos(u * 9)
        return [("boat_drift", 1, self.hull("boat_drift", u, 1, 14, 0.5, -10 * k))]

    def ghostboat_death(self, u):
        a = self.hull("boat_drift", u, 3 * (1 - u), 8, 0.6, 5 * ease(u / 0.5))
        return self.fade(("boat_drift", a), ("boat_sleep", turn(self.p["boat_sleep"], "*", (0, -8), 2.5 * sin(u * 14) * (1 - u))), ramp(u, 0.3, 0.55))
