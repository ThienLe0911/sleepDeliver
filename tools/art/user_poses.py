"""Vị trí từng tư thế trên ba bảng asset của người chơi (F40): ô cắt và tùy chọn tách nền."""

FOX = {"aura": 80, "speck": 40, "pocket": 34, "hole_px": 14, "tidy": True}
POSES = {
    # Lam
    "lam_sit": ("allies", (62, 224, 165, 338), {**FOX, "floor": 327}),
    "lam_reach": ("allies", (48, 386, 186, 474), {**FOX, "floor": 465}),
    "lam_tuck": ("allies", (190, 386, 322, 476), {**FOX, "floor": 466}),
    "lam_stretch": ("allies", (322, 386, 448, 474), {**FOX, "floor": 465}),
    "lam_rise": ("allies", (50, 538, 170, 640), {**FOX, "floor": 632}),
    "lam_apex": ("allies", (434, 520, 556, 612), FOX),
    "lam_drop": ("allies", (562, 540, 668, 636), {**FOX, "floor": 627}),
    "lam_crouch": ("allies", (678, 550, 786, 642), {**FOX, "floor": 633}),
    "lam_ready": ("allies", (58, 694, 192, 806), {**FOX, "floor": 797}),
    "lam_cut": ("allies", (476, 694, 604, 806), {**FOX, "floor": 797, "erase": [(592, 694, 604, 768)]}),
    "lam_sweep": ("allies", (700, 694, 842, 806), {**FOX, "floor": 797, "erase": [(700, 782, 712, 806)]}),
    "lam_bare": ("allies", (846, 694, 978, 806), {**FOX, "floor": 797}),
    "lam_mist": ("allies", (62, 858, 196, 946), {"aura": 60, "veil": 95, "speck": 40}),
    "lam_ghost": ("allies", (200, 858, 334, 946), {"aura": 60, "veil": 95, "speck": 40}),
    "lam_flow": ("allies", (334, 858, 482, 944), {"aura": 60, "veil": 95, "speck": 40}),
    "lam_reform": ("allies", (640, 860, 778, 948), {**FOX, "floor": 943}),
    "lam_sleep": ("allies", (68, 1006, 190, 1082), {**FOX, "erase": [(173, 1052, 190, 1080)]}),
    # Bơ
    "bo_a": ("allies", (1044, 232, 1130, 322), {"aura": 70, "speck": 12}),
    "bo_b": ("allies", (1156, 230, 1236, 318), {"aura": 70, "speck": 12}),
    "bo_c": ("allies", (1258, 230, 1340, 318), {"aura": 70, "speck": 12}),
    "bo_d": ("allies", (1378, 230, 1458, 318), {"aura": 70, "speck": 12}),
    # Người đồng hành
    "an_big": ("allies", (1038, 580, 1204, 780), {"tol": 18, "floor": 770, "aura": 70, "aura_px": 45, "speck": 100, "aura_box": (1145, 580, 1204, 670)}),
    "an_read": ("allies", (1334, 626, 1444, 778), {"tol": 18, "floor": 768, "speck": 60}),
    "an_wave": ("allies", (1452, 626, 1558, 778), {"tol": 18, "floor": 768, "speck": 60}),
    "an_soul": ("allies", (1564, 622, 1682, 778), {"aura": 60, "floor": 768}),
    "an_fade": ("allies", (1684, 630, 1782, 764), {"aura": 60}),
    "keeper_stand": ("allies", (1018, 884, 1196, 1086), {"tol": 18, "floor": 1078, "aura": 70, "aura_px": 45, "speck": 100, "aura_box": (1158, 884, 1196, 980)}),
    "keeper_fire": ("allies", (1200, 946, 1326, 1084), {"tol": 18, "aura": 60, "aura_px": 30, "speck": 100}),
    "keeper_forge": ("allies", (1442, 946, 1552, 1080), {"tol": 18, "speck": 300}),
    "keeper_cat": ("allies", (1550, 942, 1644, 1074), {"tol": 18, "speck": 300}),
    "ronin": ("allies", (1738, 886, 1884, 1094), {"tol": 15, "floor": 1079, "speck": 300, "erase": [(1874, 1000, 1890, 1094)]}),
    # Quái Khu 1
    "wisp_big": ("monsters", (1300, 160, 1430, 340), {"aura": 90, "speck": 6}),
    "wisp_a": ("monsters", (1458, 188, 1550, 268), {"aura": 90, "speck": 4}),
    "wisp_c": ("monsters", (1654, 188, 1746, 268), {"aura": 90, "speck": 4}),
    "wisp_warn": ("monsters", (1556, 316, 1648, 394), {"aura": 90, "speck": 4}),
    "wisp_dive": ("monsters", (1654, 316, 1746, 394), {"aura": 90, "speck": 4}),
    "wisp_dim": ("monsters", (1458, 442, 1550, 522), {"aura": 60, "speck": 4}),
    "wisp_bubble": ("monsters", (1556, 442, 1648, 522), {"tol": 14, "speck": 30}),
    "wisp_sleep": ("monsters", (1654, 442, 1746, 522), {"aura": 70, "speck": 60}),
    "mush_a": ("monsters", (1458, 636, 1550, 738), {"aura": 50, "speck": 200}),
    "mush_warn": ("monsters", (1666, 636, 1756, 738), {"aura": 60, "speck": 200}),
    "mush_boom": ("monsters", (1762, 636, 1854, 738), {"aura": 110}),
    "mush_puff": ("monsters", (1860, 636, 1950, 738), {"aura": 60}),
    "mush_land": ("monsters", (1556, 786, 1646, 872), {"tol": 20, "speck": 200, "floor": 876}),
    "mush_sleep": ("monsters", (1654, 786, 1744, 876), {"tol": 22, "speck": 300, "floor": 871}),
    # Thạch Vệ
    "golem_big": ("monsters", (44, 168, 330, 536), {"tol": 16, "speck": 200, "floor": 524, "teal": True}),
}
GX = [(346, 494), (494, 641), (641, 789), (789, 936), (936, 1084), (1084, 1231)]


def _golem(name, col, top, bottom, line_y, **extra):
    a, b = GX[col]
    POSES[name] = ("monsters", (a + 3, top, b - 3, bottom),
                   {"tol": 17, "speck": 14, "lines": [((a + b) / 2, line_y)], **extra})


for i, n in enumerate(["golem_idle", None, "golem_raise", "golem_slam", "golem_quake", "golem_ring"]):
    if n:
        _golem(n, i, 188, 330, 258)
for i, n in enumerate(["golem_angry", "golem_rage", "golem_split", "golem_float", "golem_storm", "golem_roots"]):
    _golem(n, i, 555, 707, 629)
for i, n in enumerate(["golem_kneel", None, "golem_dream", "golem_bloom"]):
    if n:
        _golem(n, i, 753, 885, 818)
GOB = {"walk": 210, "swing": 309, "cold": 439, "stone": 538, "moss": 638, "sit": 767, "doze": 866, "nap": 966}
for n, x in GOB.items():
    top = 978 if n == "swing" else 994
    POSES[f"goblin_{n}"] = ("monsters", (x + 3, top, x + 97, 1089),
                            {"tol": 16, "speck": 60, "lines": [(x + 50, 1041), (x + 50, 992)], "teal": True,
                             "erase": [(309, 978, 357, 986), (309, 978, 351, 991)] if n == "swing" else []})
POSES["goblin_big"] = ("monsters", (36, 955, 186, 1106), {"tol": 15, "speck": 100, "floor": 1098})


def _row(prefix, names, xs, top, bottom, opts):
    for name, x in zip(names, xs):
        POSES[f"{prefix}_{name}"] = ("zones", (x + 6, top + 5, x + (106 if xs is WIDE else 97), bottom - 5), dict(opts))


WIDE = [1032, 1153, 1274, 1395, 1516]
TIGHT = [1029, 1141, 1253, 1365, 1477]
_row("yawn", ["still", "smile", "yawn", "rest", "sleep"], WIDE, 189, 274, {"tol": 20, "speck": 60, "teal": True, "erase": [(1100, 230, 1120, 262), (1343, 190, 1384, 266), (1331, 224, 1344, 262)]})
_row("stag", ["stand", "walk", "charge", "sleep"], WIDE, 314, 399, {"tol": 18, "speck": 60, "teal": True, "erase": [(1101, 376, 1140, 395), (1312, 384, 1330, 394)]})
_row("moth", ["a", "b", "shine", "sleep"], WIDE, 438, 523, {"tol": 18, "speck": 60, "aura": 60})
_row("fish", ["swim", "leap", "gulp", "bite", "sleep"], TIGHT, 616, 690, {"tol": 20, "speck": 60})
_row("hat", ["hover", "tilt", "fly", "dizzy", "sleep"], TIGHT, 727, 800, {"tol": 20, "speck": 60, "teal": True})
_row("boat", ["idle", "drift", "red", "ram", "sleep"], WIDE, 838, 911, {"tol": 20, "speck": 40, "aura": 90, "aura_px": 40})
POSES["stag_sleep"][2]["mirror"] = True
