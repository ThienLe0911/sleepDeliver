#!/usr/bin/env python3
"""Vẽ hình Khu 3 Chợ Nổi Hoàng Hôn (F33–F35): trời chiều, nhà sàn, ghe, đèn ghe, Kình Ngư, ghe giấy, bùa.

Dùng chung cọ của make_forest_art.py và cách tạc khối của make_moss_art.py. Tất định.
Cách dùng: python3 tools/make_dusk_art.py [--preview <file.jpg>] [tên ảnh …]
"""
import math
import os
import random
import sys
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import make_forest_art as F  # noqa: E402
import make_moss_art as M  # noqa: E402
from make_forest_art import Layer, SS, medal, mix, noise, rgb  # noqa: E402
from make_moss_art import K, big, leafy, rope, small, smooth, soft  # noqa: E402
from make_moss_creatures import cols, curve, sculpt, shape, tufts  # noqa: E402

AMBER = rgb("#ffc46a")
PLANK = cols("#2a1a1e", "#5a3a34", "#94664a", "#cf9e6c", "#f4d8a0")
BAMBOO = cols("#3a2c1c", "#7a5c30", "#b8944e", "#e6cd86", "#fff2c0")
HULL = cols("#1c1420", "#3e2a34", "#6e4a44", "#a87a5a", "#e2b684")
THATCH = cols("#3a2420", "#7a5236", "#b98a50", "#ecc887")
PADS = cols("#183a34", "#2f6a4a", "#62a058", "#b4d878")
PAPER = cols("#8a6a5e", "#cfae90", "#f2dfbe", "#fff8e4", "#ffffff")
WHALE = cols("#11122a", "#20284a", "#36426a", "#5e6c94", "#c2a8b8")


# ---------- nền ----------
def sky():
    """Trời hoàng hôn cửa sông: mặt trời thấp to, mây tím cháy viền cam."""
    w, h = 1280, 720
    rng = np.random.default_rng(33)
    stops = [(0.0, "#2b1f4f"), (0.16, "#5a3370"), (0.31, "#a8507c"), (0.45, "#ec7f66"), (0.6, "#ffb35e"), (1.0, "#ffdc8c")]
    ys = np.linspace(0, 1, h)
    img = np.stack([np.interp(ys, [s[0] for s in stops], [rgb(s[1])[c] for s in stops]) for c in range(3)], -1)
    img = np.repeat(img[:, None, :], w, 1).astype(np.float32)
    yy, xx = np.mgrid[0:h, 0:w]
    dist = np.hypot(xx - w * 0.6, yy - h * 0.4)
    img += np.clip(1 - dist / 520, 0, 1)[..., None] ** 2 * np.array([96, 74, 30])
    n = noise(w, h * 5, 5, rng, 5)[::5]
    n2 = noise(w, h * 3, 9, rng, 4)[::3]
    n = n * 0.65 + n2 * 0.35
    # Trộn với chính nó lệch nửa khung: hai mép trái phải nối liền khi lặp ngang.
    side = np.clip(np.abs(2 * xx / w - 1) * 3 - 2, 0, 1)
    n = n * (1 - side) + np.roll(n, w // 2, 1) * side
    c = np.clip((n - 0.49) * 4.2, 0, 1)
    under = np.clip(np.roll(c, 5, 0) - c, 0, 1)
    env = np.clip(1.25 - np.abs(ys - 0.3) * 2.1, 0, 1)[:, None]
    tone = np.stack([np.interp(ys, [0, 0.4, 0.75, 1], v) for v in ([70, 122, 226, 255], [48, 62, 112, 178], [112, 112, 110, 120])], -1)[:, None, :]
    k = (c * env * 0.72)[..., None]
    img = img * (1 - k) + tone * k
    img += (np.clip(c - np.roll(c, -4, 0), 0, 1) * env)[..., None] * np.array([190, 104, 40])
    img += (under * env)[..., None] * np.array([40, 10, 30])
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).convert("RGBA")
    d = ImageDraw.Draw(im, "RGBA")
    r = random.Random(3)
    for _ in range(110):
        x, y, s = r.uniform(0, w), r.uniform(0, h * 0.3), r.uniform(0.4, 1.3)
        d.ellipse((x - s, y - s, x + s, y + s), fill=(255, 232, 226, r.randint(50, 190)))
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    disc = np.clip((78 - dist) / 2, 0, 1)[..., None]
    sun = np.stack([np.interp(yy, [h * 0.29, h * 0.51], v) for v in ([255, 255], [246, 196], [206, 112])], -1)
    veil = 1 - 0.55 * np.clip(c * env * 1.2, 0, 1)[..., None]
    a = a * (1 - disc * veil) + sun * disc * veil
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))


def lampion(L, x, y0, y, s, k=1.0):
    M.lamp(L, x, y0, y, s, k)


def roof(L, x, y, w, h, dark, light):
    """Mái lá dừa nước: lớp lớp so le, mép xù."""
    r = L.r
    L.poly([(x - w * 0.5, y), (x - w * 0.22, y - h), (x + w * 0.22, y - h), (x + w * 0.5, y)], dark)
    for row in range(7):
        t = row / 6
        yy = y - h * (1 - t)
        ww = w * (0.24 + 0.29 * t)
        for i in range(int(ww * 2 / 13)):
            px = x - ww + i * 13 + r.uniform(-4, 4)
            L.poly([(px - 7, yy), (px + 7, yy), (px + r.uniform(-5, 5), yy + h * r.uniform(0.16, 0.3))], mix(dark, light, r.uniform(0.08, 0.8) * (1 - 0.45 * abs(px - x + ww * 0.4) / max(1, ww))))
    L.line([(x - w * 0.23, y - h), (x + w * 0.23, y - h)], mix(dark, light, 0.8), h * 0.07)


def house(L, x, base, s, dark, light, lit=1.0):
    """Nhà sàn trên cọc: cọc xiên, sàn, vách ván, cửa sổ vàng, mái lá."""
    r = L.r
    w, floor = 300 * s, base - 260 * s
    for i in range(6):
        px = x - w * 0.46 + i * w * 0.184
        L.line([(px, floor), (px + r.uniform(-10, 10) * s, base + 20)], mix(dark, light, 0.12 + 0.12 * (i % 2)), 13 * s)
    for a, b in ((0, 2), (3, 5), (4, 1)):
        L.line([(x - w * 0.46 + a * w * 0.184, floor + 40 * s), (x - w * 0.46 + b * w * 0.184, base - 40 * s)], mix(dark, light, 0.1), 6 * s)
    top = floor - 150 * s
    L.poly([(x - w * 0.42, floor), (x - w * 0.4, top), (x + w * 0.4, top), (x + w * 0.42, floor)], mix(dark, light, 0.22))
    for i in range(16):
        px = x - w * 0.4 + i * w * 0.053
        L.line([(px, top), (px, floor)], mix(dark, light, r.uniform(0.1, 0.42)), 3 * s, 170)
    for wx, ww in ((-0.2, 0.15), (0.17, 0.2)):
        cx, hw, hh = x + wx * w, ww * w * 0.5, 40 * s
        cy = floor - 80 * s
        L.halo(cx, cy, 120 * s, AMBER, int(120 * lit))
        L.poly([(cx - hw, cy - hh), (cx + hw, cy - hh), (cx + hw, cy + hh), (cx - hw, cy + hh)], mix(rgb("#6a3a28"), rgb("#ffd890"), lit))
        L.line([(cx, cy - hh), (cx, cy + hh)], dark, 5 * s)
        L.line([(cx - hw, cy), (cx + hw, cy)], dark, 4 * s)
    L.poly([(x - w * 0.6, floor), (x + w * 0.6, floor), (x + w * 0.6, floor + 13 * s), (x - w * 0.6, floor + 13 * s)], mix(dark, light, 0.5))
    for i in range(7):
        px = x - w * 0.58 + i * w * 0.193
        L.line([(px, floor), (px, floor - 44 * s)], mix(dark, light, 0.35), 5 * s)
    L.line([(x - w * 0.6, floor - 42 * s), (x + w * 0.6, floor - 42 * s)], mix(dark, light, 0.45), 5 * s)
    roof(L, x, top + 26 * s, w * 1.22, 130 * s, mix(dark, rgb("#5a3020"), 0.3), mix(light, rgb("#ffb060"), 0.35))
    for q in (-0.56, 0.54):
        lampion(L, x + q * w, top + 10 * s, top + 74 * s, 17 * s, lit)


def boat_far(L, x, y, s, dark, light, cover=True, lit=1.0):
    """Ghe chợ nhìn nghiêng ở xa: mũi cong, mui khum, cây bẹo treo đèn."""
    pts = []
    for i in range(21):
        u = i / 10 - 1
        pts.append((x + u * 170 * s, y - (28 + 46 * abs(u) ** 3) * s))
    L.poly(pts + [(x + 118 * s, y + 8 * s), (x - 118 * s, y + 8 * s)], dark)
    L.line(pts, mix(dark, light, 0.8), 7 * s)
    if cover:
        arc = [(x - 20 * s + math.cos(a) * 84 * s, y - 34 * s - math.sin(a) * 66 * s) for a in (math.pi * i / 14 for i in range(15))]
        L.poly(arc, mix(dark, light, 0.32))
        for i in range(2, 13, 2):
            L.line([arc[i], (arc[i][0], y - 32 * s)], mix(dark, light, 0.5), 3 * s, 150)
        L.line(arc, mix(dark, light, 0.75), 6 * s)
        L.halo(x - 20 * s, y - 60 * s, 70 * s, AMBER, int(130 * lit))
    L.line([(x + 98 * s, y - 34 * s), (x + 112 * s, y - 210 * s)], mix(dark, light, 0.3), 7 * s)
    lampion(L, x + 112 * s, y - 206 * s, y - 158 * s, 17 * s, lit)


def mangrove(L, x, base, s, dark, light, leaves):
    """Cây đước: thân mảnh đứng trên chùm rễ chống cong như càng cua."""
    r = L.r
    hub = base - 210 * s
    for i in range(13):
        u = i / 6 - 1
        x1 = x + u * 210 * s + r.uniform(-14, 14) * s
        pts = [(x + u * 18 * s, hub - r.uniform(0, 70) * s), (x + u * 110 * s, hub + 30 * s), (x + (u * 190) * s, hub + 120 * s), (x1, base + 14)]
        L.line(M.smooth(pts, 6), mix(dark, light, 0.06 + 0.3 * (i % 3) / 2), (17 - abs(u) * 6) * s)
        L.line([(p[0] - 3 * s, p[1] - 2 * s) for p in M.smooth(pts, 6)[:14]], mix(dark, light, 0.6), 3 * s, 170)
    shp = L.trunk_shape(x, hub + 20 * s, -40, 60 * s, r.uniform(-0.05, 0.05))
    L.trunk(shp, 60 * s, dark, light)
    tips = []
    for i in range(6):
        p = shp[2][r.randint(9, 23)]
        L.branch(p[0], p[1], -math.pi / 2 + r.choice((-1, 1)) * r.uniform(0.8, 1.35), r.uniform(170, 300) * s, 22 * s, mix(dark, light, 0.12), 1, tips)
    for tx, ty in tips:
        L.foliage(tx, ty, r.uniform(80, 130) * s, r.uniform(38, 62) * s, leaves[0], leaves[1], 46, 17 * s)


def gleam(L, y0, col, count):
    """Vệt nắng nằm ngang trên mặt nước xa."""
    r = L.r
    for _ in range(count):
        y = r.uniform(y0, L.h)
        w = r.uniform(30, 190) * (0.4 + (y - y0) / max(1, L.h - y0))
        x = r.uniform(0, L.w)
        L.dot(x, y, w, r.uniform(1.6, 3.6), col, r.randint(50, 170))


def far():
    L = Layer(1536, 760, 931)
    r = L.r
    y = L.h * 0.8
    L.poly([(0, y), (L.w, y), (L.w, L.h), (0, L.h)], rgb("#c06a72"))
    leaves = (rgb("#6a3a66"), rgb("#d07a78"))
    for i in range(38):
        L.foliage(i * L.w / 38 + r.uniform(-20, 20), y - r.uniform(10, 90), r.uniform(70, 130), r.uniform(50, 100), *leaves, 34, 19)
    for x, s in ((190, 0.62), (690, 0.5), (1230, 0.66)):
        house(L, x * SS, y + 26, s * SS / 2 * 1.5, rgb("#5a2f58"), rgb("#d88a7c"), 0.9)
    for x in (430, 980, 1400):
        boat_far(L, x * SS, y + r.uniform(20, 60), 0.62, rgb("#4c2850"), rgb("#e09a80"))
    gleam(L, y, rgb("#ffd49a"), 120)
    L.fog(rgb("#ff9f7c"), 0.2, 1.0, 0.5, 0.36)
    L.paint(8)
    return L.done()


def middle():
    L = Layer(1536, 940, 932)
    r = L.r
    y = L.h * 0.86
    L.poly([(0, y), (L.w, y), (L.w, L.h), (0, L.h)], rgb("#7c4468"))
    dark, light = rgb("#3a2148"), rgb("#e0906e")
    leaves = (rgb("#3c2650"), rgb("#c8785e"))
    for i in range(26):
        L.foliage(r.uniform(0, L.w), r.uniform(-20, 130), r.uniform(110, 220), r.uniform(50, 90), *leaves, 48, 25)
    mangrove(L, 90 * SS, y + 20, 1.5, dark, light, leaves)
    mangrove(L, 1090 * SS, y + 20, 1.35, dark, light, leaves)
    house(L, 480 * SS, y + 20, 1.55, dark, light)
    house(L, 1380 * SS, y + 10, 1.25, dark, light)
    # Cầu ván nối hai nhà, dây đèn võng phía trên: chợ lên đèn.
    pts = [((650 + t * 560) * SS, (330 + 90 * (1 - (2 * t - 1) ** 2)) * SS) for t in (i / 24 for i in range(25))]
    L.line(pts, rgb("#2c1a34"), 4)
    for i in range(2, 24, 3):
        lampion(L, *pts[i], pts[i][1] + 46, 17, 1)
    boat_far(L, 800 * SS, y + 60, 1.35, rgb("#2e1a38"), light)
    boat_far(L, 240 * SS, y + 90, 1.1, rgb("#2e1a38"), light, False)
    gleam(L, y, rgb("#ffc48a"), 90)
    L.fog(rgb("#f08a78"), 0.25, 1.0, 0.42, 0.12)
    for _ in range(10):
        yy = r.uniform(240, 1000)
        lampion(L, r.uniform(0, L.w), yy - r.uniform(150, 420), yy, r.uniform(15, 23), r.uniform(0.8, 1))
    L.paint(10)
    return L.done()


def near():
    L = Layer(2048, 1000, 933)
    r = L.r
    dark, light = rgb("#1c1230"), rgb("#b06a62")
    leaves = (rgb("#1d1734"), rgb("#8a5a56"))
    for i in range(20):
        L.foliage(r.uniform(0, L.w), r.uniform(-30, 90), r.uniform(150, 280), r.uniform(60, 110), *leaves, 60, 30)
    mangrove(L, 330 * SS, L.h, 2.3, dark, light, leaves)
    mangrove(L, 1540 * SS, L.h, 2.6, dark, light, leaves)
    # Cọc bẹo: sào tre treo giỏ, nón và đèn, dấu của chợ nổi.
    for x, h, s in ((760, 700, 1), (1010, 560, 0.9), (1900, 640, 1)):
        x, top = x * SS, L.h - h * SS
        L.line([(x, L.h), (x + 26, top)], mix(dark, light, 0.35), 17)
        L.line([(x - 4, L.h), (x + 21, top)], mix(dark, light, 0.8), 4)
        L.line([(x + 26, top + 20), (x + 210 * s, top + 66)], mix(dark, light, 0.4), 9)
        for k in range(3):
            px, py = x + (60 + k * 62) * s, top + 34 + k * 13
            if k == 1:
                L.line([(px, py), (px, py + 70)], dark, 4)
                L.poly([(px - 52, py + 104), (px, py + 60), (px + 52, py + 104)], mix(dark, light, 0.75))
            else:
                lampion(L, px, py, py + 92, 25)
    for _ in range(26):
        x = r.uniform(0, L.w)
        for k in range(5):
            a = -math.pi / 2 + (k - 2) * 0.24 + r.uniform(-0.1, 0.1)
            ln = r.uniform(150, 330)
            tip = (x + math.cos(a) * ln, L.h + math.sin(a) * ln)
            L.poly([(x - 9, L.h), tip, (x + 9, L.h)], mix(dark, light, r.uniform(0.05, 0.5)))
    L.fog(rgb("#c86a78"), 0.4, 1.0, 0.26, 0.0)
    L.paint(10)
    return L.done()


# ---------- vật ----------
def plank_deck(im, x0, x1, y, h=26, seed=1):
    """Mặt ván: từng tấm lệch nhau, đầu ván so le, viền sáng trên."""
    d = ImageDraw.Draw(im)
    r = random.Random(seed)
    x = x0
    while x < x1:
        w = min(r.uniform(38, 62), x1 - x)
        t = r.uniform(0.2, 0.7)
        c = mix(PLANK[1], PLANK[3], t)
        dy = r.uniform(-2.5, 2.5)
        d.polygon([(x + 1, y + dy), (x + w - 1, y + dy), (x + w - 1, y + h + dy + r.uniform(-3, 5)), (x + 1, y + h + dy + r.uniform(-3, 5))], fill=c + (255,))
        d.line([(x + 1, y + dy + 2), (x + w - 1, y + dy + 2)], fill=mix(c, PLANK[4], 0.65) + (255,), width=5)
        d.line([(x + 2, y + h + dy), (x + w - 2, y + h + dy)], fill=PLANK[0] + (255,), width=4)
        for _ in range(2):
            q = y + r.uniform(9, h - 5)
            d.line([(x + 5, q), (x + w - 7, q + r.uniform(-1, 1))], fill=mix(c, PLANK[0], 0.4) + (255,), width=2)
        d.ellipse((x + w * 0.5 - 2, y + 10, x + w * 0.5 + 2, y + 14), fill=PLANK[0] + (255,))
        x += w


def dock(w):
    """Bến ván nhỏ trên cọc tre, (w + 40)×150, mặt đi ở y = 32."""
    im = big(w + 40, 150)
    W2 = im.width
    d = ImageDraw.Draw(im)
    r = random.Random(w)
    n = 3 if w < 400 else 4
    for i in range(n):
        x = 74 + i * (W2 - 148) / (n - 1)
        rope(d, [(x, 70), (x + r.uniform(-10, 10), 292)], 24, 19, BAMBOO)
        for yy in (120, 190, 250):
            d.line([(x - 12, yy), (x + 12, yy + 2)], fill=BAMBOO[0] + (255,), width=4)
    rope(d, [(60, 128), (W2 - 60, 122)], 17, 15, BAMBOO)
    for x in (60, W2 - 60):
        for k in range(4):
            d.arc((x - 18, 108 + k * 7, x + 18, 130 + k * 7), 0, 180, fill=(224, 196, 140, 255), width=5)
    rope(d, [(34, 100), (W2 - 34, 100)], 22, 22, PLANK)
    plank_deck(im, 40, W2 - 40, 64, 30, w)
    # Lưới cá vắt mép ván
    d = ImageDraw.Draw(im)
    for i in range(9):
        x = W2 * 0.62 + i * 14
        d.line([(x, 96), (x - 20, 96 + 74 * math.sin(math.pi * (i + 1) / 10))], fill=(214, 190, 150, 190), width=3)
        d.line([(x - 20, 96), (x, 96 + 74 * math.sin(math.pi * (i + 1) / 10))], fill=(214, 190, 150, 190), width=3)
    return small(im)


def walk_mid():
    """Cầu ván dài lặp ngang, 512×210, mặt đi ở y = 32."""
    im = big(512, 210)
    d = ImageDraw.Draw(im)
    for y, w, t in ((118, 25, PLANK), (150, 15, BAMBOO)):
        rope(d, [(-10, y), (1034, y)], w, w, t)
    for i in range(4):
        x = 128 + i * 256
        rope(d, [(x - 60, 120), (x, 152), (x + 60, 120)], 11, 11, BAMBOO)
        for k in range(5):
            d.arc((x - 17, 104 + k * 7, x + 17, 128 + k * 7), 0, 180, fill=(228, 200, 144, 255), width=5)
    r = random.Random(5)
    x = 0
    widths = []
    while sum(widths) < 1024:
        widths.append(r.choice((40, 48, 56)))
    widths[-1] -= sum(widths) - 1024
    for w in widths:
        c = mix(PLANK[1], PLANK[3], r.uniform(0.2, 0.72))
        dy = r.uniform(-2, 2)
        d.rectangle((x + 1, 64 + dy, x + w - 2, 98 + dy + r.uniform(-2, 5)), fill=c + (255,))
        d.line([(x + 1, 66 + dy), (x + w - 2, 66 + dy)], fill=mix(c, PLANK[4], 0.65) + (255,), width=5)
        d.line([(x + 1, 98 + dy), (x + w - 2, 98 + dy)], fill=PLANK[0] + (255,), width=4)
        for _ in range(2):
            q = 64 + r.uniform(11, 28)
            d.line([(x + 6, q), (x + w - 8, q)], fill=mix(c, PLANK[0], 0.4) + (255,), width=2)
        x += w
    # Dây leo và rong khô buông dưới cầu
    for _ in range(26):
        x = r.uniform(30, 994)
        for k in range(r.randint(3, 8)):
            leafy(d, x + math.sin(k) * 5, 130 + k * 13, r.uniform(15, 24), math.pi / 2 + r.uniform(-0.8, 0.8), PADS)
    return small(im)


def walk_end():
    """Đầu cầu: cột tre nhô lên có quấn dây, 180×210, nối vào thân cầu ở mép trái."""
    im = big(180, 210)
    d = ImageDraw.Draw(im)
    rope(d, [(-10, 118), (250, 118)], 25, 21, PLANK)
    rope(d, [(-10, 150), (210, 150)], 15, 13, BAMBOO)
    rope(d, [(250, 6), (246, 330)], 27, 23, BAMBOO)
    for yy in (40, 210, 280):
        d.line([(234, yy), (264, yy + 2)], fill=BAMBOO[0] + (255,), width=5)
    for k in range(7):
        d.arc((228, 98 + k * 8, 270, 126 + k * 8), 0, 180, fill=(232, 204, 148, 255), width=6)
    im2 = big(180, 210)
    plank_deck(im2, 0, 296, 64, 32, 9)
    im.alpha_composite(im2)
    d = ImageDraw.Draw(im)
    rope(d, [(250, 6), (249, 66)], 27, 26, BAMBOO)
    d.ellipse((236, 0, 264, 14), fill=BAMBOO[4] + (255,))
    for a in (-0.3, 0.5, 1.2):
        leafy(d, 262, 30, 40, a, PADS)
    return small(im)


def walk_deco():
    """Đồ chợ treo dưới cầu: dây đèn, vải phơi, giỏ tre. 640×400, dây treo ở y khoảng 40."""
    im = big(640, 400)
    r = random.Random(12)
    d = ImageDraw.Draw(im)
    for x0, x1, sag in ((60, 640, 120), (640, 1220, 150)):
        pts = smooth([(x0, 60), ((x0 * 3 + x1) / 4, 60 + sag * 0.72), ((x0 + x1) / 2, 60 + sag), ((x0 + x1 * 3) / 4, 60 + sag * 0.72), (x1, 60)], 10)
        d.line(pts, fill=(46, 28, 40, 255), width=5)
        for i in range(5, len(pts) - 3, 8):
            x, y = pts[i]
            if r.random() < 0.55:
                soft(im, x, y + 50, 84, (255, 178, 84), 130)
                d = ImageDraw.Draw(im)
                d.line([(x, y), (x, y + 26)], fill=(46, 28, 40, 255), width=4)
                c = r.choice((cols("#8a2c24", "#e25a3c", "#ff9a5c", "#ffe0a0"), cols("#8a4a14", "#e8932e", "#ffc860", "#fff2c0")))
                bulb = sculpt(shape((72, 72), lambda q: q.ellipse((8, 10, 64, 62), fill=255), 1.5), c, i, (4, 9), 0.3, 1.0)
                im.alpha_composite(bulb, (int(x - 36), int(y + 18)))
                d = ImageDraw.Draw(im)
                for q in (28, 78):
                    d.line([(x - 13, y + q), (x + 13, y + q)], fill=(70, 34, 30, 255), width=6)
                d.line([(x, y + 80), (x, y + 104)], fill=(226, 96, 66, 255), width=4)
            else:
                c = r.choice((cols("#6a2e4c", "#a8527a", "#e08aa0"), cols("#2a4a5c", "#4d8490", "#94c4bc"), cols("#8a5a30", "#d09a58", "#ffd898")))
                w, h = r.uniform(24, 34), r.uniform(70, 120)
                cloth = [(x - w, y + 4), (x + w, y + 8), (x + w * 0.86, y + h), (x + w * 0.2, y + h - 12), (x - w * 0.5, y + h + 6), (x - w * 1.05, y + h - 8)]
                im.alpha_composite(sculpt(shape(im.size, lambda q, cloth=cloth: q.polygon(cloth, fill=255), 1.5), c, i, (26, 3), 0.9, 0.5))
                d = ImageDraw.Draw(im)
    return small(im)


def stilt():
    """Bó cọc đỡ cầu, lặp dọc, 230×512."""
    im = big(230, 512)
    d = ImageDraw.Draw(im)
    for y in (0, 512):
        rope(d, [(110, y + 40), (350, y + 470)], 14, 14, BAMBOO)
        rope(d, [(350, y + 40), (110, y + 470)], 14, 14, BAMBOO)
    for x in (110, 350):
        rope(d, [(x, -20), (x, 1044)], 34, 34, PLANK)
        for y in range(60, 1024, 128):
            d.line([(x - 15, y), (x + 13, y + 4)], fill=PLANK[0] + (255,), width=4)
    for y in (40, 552):
        for x in (110, 350):
            for k in range(6):
                d.arc((x - 22, y - 16 + k * 8, x + 22, y + 10 + k * 8), 0, 180, fill=(226, 198, 142, 255), width=6)
    r = random.Random(4)
    for _ in range(60):
        x = r.choice((110, 350)) + r.uniform(-16, 16)
        leafy(d, x, r.uniform(0, 1010), r.uniform(18, 30), r.uniform(0.3, 2.8), PADS)
    return small(im)


def ghe(w, seed, cargo=True):
    """Ghe chở khách, 340×190 (sàn rộng 300), mặt sàn ở y = 32; mũi vẽ mắt."""
    im = big(w, 190)
    W2 = im.width
    cx = W2 / 2
    top = 64
    side = [(16, top - 34), (60, top + 10), (cx, top + 22), (W2 - 60, top + 10), (W2 - 16, top - 40), (W2 - 40, top + 66), (W2 - 130, top + 128), (cx, top + 142), (130, top + 128), (44, top + 62)]
    im.alpha_composite(sculpt(shape(im.size, lambda q: q.polygon(curve(side, 14), fill=255), 1.6), HULL, seed, (22, 3), 0.55, 1.3))
    d = ImageDraw.Draw(im)
    for k, q in ((0, 0.34), (1, 0.62)):
        pts = [(cx + u * (W2 * 0.44 - k * 26), top + 22 + 100 * q - 34 * abs(u) ** 3) for u in (i / 12 - 1 for i in range(25))]
        d.line(pts, fill=HULL[0] + (190,), width=4)
        d.line([(x, y + 4) for x, y in pts], fill=HULL[3] + (110,), width=2)
    # Viền mạn sơn đỏ, hai con mắt ghe
    rim = [(cx + u * (W2 / 2 - 22), top + 24 - 58 * abs(u) ** 4.2) for u in (i / 20 - 1 for i in range(41))]
    for c, ww, off in ((cols("#4a1420")[0], 22, 5), (rgb("#b83a34"), 15, 3), (rgb("#f08a5c"), 5, -3)):
        d.line([(x, y + off) for x, y in rim], fill=c + (255,), width=ww, joint="curve")
    for s in (-1, 1):
        ex, ey = cx + s * (W2 * 0.375), top + 44
        d.ellipse((ex - 24, ey - 14, ex + 24, ey + 14), fill=(255, 246, 224, 255), outline=(60, 26, 32, 255), width=4)
        d.ellipse((ex + s * 6 - 9, ey - 9, ex + s * 6 + 9, ey + 9), fill=(38, 22, 40, 255))
        d.ellipse((ex + s * 6 - 6, ey - 7, ex + s * 6, ey - 1), fill=(255, 255, 255, 255))
    plank_deck(im, 58, W2 - 58, top - 1, 24, seed)
    # Vệt nước ở mớn, tan dần xuống
    a = np.asarray(im).astype(np.float32).copy()
    ys = np.arange(im.height)
    k = np.clip((ys - (top + 96)) / 46, 0, 1)[:, None]
    a[..., :3] = a[..., :3] * (1 - 0.55 * k[..., None]) + np.array(rgb("#5a3260"), np.float32) * 0.55 * k[..., None]
    im = Image.fromarray(a.astype(np.uint8), "RGBA")
    return small(im)


def pads():
    """Bè lục bình, 260×130 (mặt rộng 220), mặt đi ở y = 32; hoa tím."""
    im = big(260, 130)
    r = random.Random(8)
    d = ImageDraw.Draw(im)
    for _ in range(60):
        x = r.uniform(50, 470)
        pts = M.wander(r, x, 96, math.pi / 2, r.uniform(50, 130), 0.3, 6)
        rope(d, pts, 5, 1.5, cols("#1a2430", "#33485a", "#58788a", "#84a4ae"))
    for i in range(3):
        base = shape(im.size, lambda q, i=i: q.ellipse((34 + i * 12, 58 + i * 9, 486 - i * 12, 136 - i * 6), fill=255), 2)
        im.alpha_composite(sculpt(base, tuple(mix(c, (10, 24, 36), 0.35 - i * 0.15) for c in PADS), i, (5, 5), 0.9, 0.7))
    d = ImageDraw.Draw(im)
    for i in range(64):
        x, y = r.uniform(46, 474), r.uniform(70, 112)
        s = r.uniform(24, 38)
        c = mix(PADS[1], PADS[3], r.random())
        d.ellipse((x - s, y - s * 0.34, x + s, y + s * 0.34), fill=mix(c, PADS[0], 0.55) + (255,))
        d.ellipse((x - s * 0.92, y - s * 0.36, x + s * 0.88, y + s * 0.24), fill=c + (255,))
        d.line([(x - s * 0.7, y - 1), (x + s * 0.6, y - 2)], fill=mix(c, PADS[3], 0.6) + (255,), width=2)
    for x in (92, 210, 330, 436):
        rope(d, [(x, 86), (x + r.uniform(-8, 8), 40)], 6, 4, PADS)
        for k in range(9):
            leafy(d, x + r.uniform(-9, 9), 52 - k * 4 + r.uniform(-4, 4), r.uniform(15, 23), r.uniform(-3.1, 0), cols("#5a3a8a", "#a87ae0", "#e6d0ff"))
    return small(im)


def lotus():
    """Hoa súng nảy, 190×120, chân ở đáy; lá đệm dưới."""
    im = big(190, 120)
    d = ImageDraw.Draw(im)
    for x, y, s in ((116, 214, 92), (270, 216, 86), (190, 222, 128)):
        d.ellipse((x - s, y - s * 0.2, x + s, y + s * 0.2), fill=PADS[0] + (255,))
        d.ellipse((x - s * 0.95, y - s * 0.21, x + s * 0.93, y + s * 0.13), fill=PADS[2] + (255,))
        for i in range(9):
            a = i * math.tau / 9
            d.line([(x, y - 4), (x + math.cos(a) * s * 0.85, y - 4 + math.sin(a) * s * 0.15)], fill=PADS[3] + (150,), width=3)
    petal = [cols("#8a3a72", "#d8709c", "#ffb8c8"), cols("#a84a80", "#f090ac", "#ffdce0"), cols("#c86490", "#ffb4c0", "#fff4ee")]
    for layer, (n, ln, spread) in enumerate(((9, 128, 1.45), (8, 116, 1.05), (6, 98, 0.6))):
        for i in range(n):
            u = (i / (n - 1) - 0.5) * 2
            leafy(d, 190 + u * 16, 206 - layer * 3, ln * (1 - 0.12 * abs(u)), -math.pi / 2 + u * spread, petal[layer])
    soft(im, 190, 150, 62, (255, 226, 140), 200)
    d = ImageDraw.Draw(im)
    for i in range(9):
        a = -math.pi / 2 + (i - 4) * 0.22
        d.line([(190, 188), (190 + math.cos(a) * 54, 188 + math.sin(a) * 54)], fill=(255, 224, 120, 255), width=4)
        d.ellipse((190 + math.cos(a) * 54 - 5, 188 + math.sin(a) * 54 - 5, 190 + math.cos(a) * 54 + 5, 188 + math.sin(a) * 54 + 5), fill=(255, 246, 190, 255))
    return small(im)


def ghe_lamp(lit):
    """Đèn ghe: bầu giấy đỏ cam sáu múi, chụp nón, tua chỉ. Cùng khung 130×170 với đèn lồng rêu."""
    im = big(130, 170)
    cx = 130
    d = ImageDraw.Draw(im)
    rope(d, [(cx, 0), (cx, 60)], 7, 7, BAMBOO)
    tone = cols("#8a2418", "#e8582c", "#ff9a48", "#ffe09a", "#fffbe8") if lit else cols("#2a2236", "#4a3c54", "#6e5a70", "#988494", "#c0b0b8")
    body = [(cx - 34, 88), (cx + 34, 88), (cx + 84, 130), (cx + 92, 176), (cx + 80, 224), (cx + 36, 262), (cx - 36, 262), (cx - 80, 224), (cx - 92, 176), (cx - 84, 130)]
    im.alpha_composite(sculpt(shape(im.size, lambda q: q.polygon(curve(body), fill=255), 1.4), tone, 3, (4, 14), 0.3, 0.35 if lit else 0.9))
    if lit:
        soft(im, cx, 178, 80, (255, 244, 200), 230)
        soft(im, cx, 184, 34, (255, 255, 250), 255)
    d = ImageDraw.Draw(im)
    rib = cols("#5a1c1c", "#9a3a28", "#e08048", "#ffc88a") if lit else cols("#1c1726", "#362c40", "#584a60", "#7c6c84")
    for u in (-0.94, -0.56, -0.18, 0.2, 0.58, 0.95):
        rope(d, smooth([(cx + u * 34, 90), (cx + u * 84, 130), (cx + u * 92, 176), (cx + u * 80, 224), (cx + u * 36, 260)]), 5, 5, rib)
    hat = [(cx - 78, 92), (cx, 44), (cx + 78, 92), (cx, 104)]
    im.alpha_composite(sculpt(shape(im.size, lambda q: q.polygon(hat, fill=255), 1.4), THATCH, 5, (14, 3), 0.7, 0.8))
    d = ImageDraw.Draw(im)
    rope(d, [(cx - 34, 262), (cx + 34, 262)], 14, 14, BAMBOO)
    for i in range(5):
        x = cx - 16 + i * 8
        d.line([(x, 268), (x + (i - 2) * 3, 326 - abs(i - 2) * 8)], fill=(226, 92, 62, 255) if lit else (116, 78, 92, 255), width=5)
    return small(im)


def sao():
    """Sào tre uốn treo đèn ghe, 170×330; cùng mốc với cành móc Khu 2."""
    im = big(170, 330)
    d = ImageDraw.Draw(im)
    main = smooth([(66, 660), (62, 480), (66, 300), (80, 150), (120, 64), (176, 38), (218, 46)], 12)
    rope(d, main, 21, 9, BAMBOO)
    for t in range(6, len(main) - 4, 7):
        x, y = main[t]
        d.line([(x - 11, y - 1), (x + 9, y + 3)], fill=BAMBOO[0] + (255,), width=4)
    for k in range(6):
        d.arc((44, 556 + k * 8, 88, 582 + k * 8), 0, 180, fill=(230, 200, 146, 255), width=6)
    rope(d, [(66, 590), (120, 660)], 13, 11, BAMBOO)
    rope(d, [(66, 590), (18, 660)], 13, 11, BAMBOO)
    for x, y, a in ((96, 108, -2.4), (128, 62, -1.7), (70, 260, 2.8), (72, 210, 0.2)):
        leafy(d, x, y, 38, a, PADS)
    tufts(im, lambda x, y: y > 620, 40, 22, PADS, 9)
    return small(im)


# ---------- ghe giấy và trang sổ ----------
def paper_boat():
    """Ghe gấp bằng trang thư, 130×80; mớn nước ở đáy."""
    im = big(130, 80)
    d = ImageDraw.Draw(im)
    p = PAPER

    def face(pts, a, b):
        m = shape(im.size, lambda q: q.polygon(pts, fill=255), 0.8)
        im.alpha_composite(sculpt(m, (p[a], p[b], p[min(4, b + 1)]), len(pts) + a, (9, 9), 0.15, 0.25))

    face([(82, 86), (130, 10), (180, 86)], 1, 2)
    face([(130, 10), (180, 86), (134, 92)], 0, 1)
    face([(8, 56), (84, 84), (130, 104), (178, 84), (252, 56), (206, 150), (54, 150)], 2, 3)
    face([(8, 56), (84, 84), (130, 104), (54, 150)], 1, 2)
    for pts in ([(8, 56), (84, 84), (130, 104), (178, 84), (252, 56)], [(130, 104), (130, 150)], [(130, 10), (134, 92)]):
        d.line(pts, fill=(150, 112, 96, 255), width=3)
    r = random.Random(2)
    for i in range(5):
        y = 100 + i * 9
        x = 152 + r.uniform(-4, 4)
        d.line([(x, y), (x + r.uniform(34, 52) - i * 4, y - 3)], fill=(122, 92, 116, 190), width=3)
    return small(im)


def page():
    """Trang sổ nợ, 96×84: giấy quăn góc, dòng số đỏ."""
    im = big(96, 84)
    pts = [(14, 30), (70, 16), (128, 26), (180, 14), (172, 82), (184, 146), (118, 138), (62, 154), (10, 142), (20, 86)]
    im.alpha_composite(sculpt(shape(im.size, lambda q: q.polygon(curve(pts, 6), fill=255), 1), PAPER, 7, (9, 9), 0.3, 0.5))
    d = ImageDraw.Draw(im)
    r = random.Random(3)
    for i in range(6):
        y = 42 + i * 17
        d.line([(34, y + 4), (96 + r.uniform(-12, 18), y)], fill=(130, 98, 112, 210), width=4)
        d.line([(132, y - 1), (132 + r.uniform(14, 30), y - 3)], fill=(206, 48, 52, 255), width=6)
    return small(im)


def crane():
    """Hạc giấy, 100×76, bay sang phải."""
    im = big(100, 76)

    def face(pts, a, b):
        im.alpha_composite(sculpt(shape(im.size, lambda q: q.polygon(pts, fill=255), 0.8), (PAPER[a], PAPER[b], PAPER[min(4, b + 1)]), a * 7 + len(pts), (9, 9), 0.12, 0.25))

    face([(96, 92), (60, 6), (124, 84)], 1, 2)
    face([(10, 108), (92, 84), (104, 104)], 1, 2)
    face([(72, 96), (128, 78), (150, 100), (112, 120)], 2, 3)
    face([(128, 84), (182, 40), (146, 102)], 2, 3)
    face([(182, 40), (198, 58), (174, 52)], 0, 1)
    face([(98, 100), (138, 2), (142, 88)], 3, 4)
    return small(im)


# ---------- Kình Ngư ----------
def dw_back():
    """Lưng và đầu Kình Ngư trồi khỏi nước, 760×420, mặt nước ở đáy; nhìn sang phải."""
    im = big(760, 420)
    body = [(24, 850), (60, 700), (170, 560), (340, 430), (560, 330), (800, 280), (1040, 300), (1230, 380), (1370, 500), (1452, 640), (1480, 850)]
    m = shape(im.size, lambda q: q.polygon(curve(body + [(760, 900)], 14), fill=255), 2.2)
    im.alpha_composite(sculpt(m, WHALE, 91, (26, 5), 0.5, 1.7))
    d = ImageDraw.Draw(im)
    # Bụng sáng có rãnh, khóe miệng dài, mắt hiền
    belly = [(1000, 850), (1090, 720), (1230, 640), (1380, 612), (1470, 660), (1482, 850)]
    bm = ImageChops.multiply(shape(im.size, lambda q: q.polygon(curve(belly, 12), fill=255), 6), m)
    pale = sculpt(bm, cols("#5a5f88", "#8f94b4", "#c8c4d0", "#f2e2d8"), 92, (20, 4), 0.3, 0.9)
    im.alpha_composite(pale)
    d = ImageDraw.Draw(im)
    for i in range(8):
        pts = smooth([(1040 + i * 52, 850), (1110 + i * 46, 742 + i * 4), (1236 + i * 32, 668 + i * 15)], 8)
        d.line(pts, fill=(84, 84, 124, 170), width=5)
    mouth = smooth([(1478, 616), (1400, 606), (1290, 620), (1190, 664), (1120, 690)], 10)
    d.line(mouth[7:], fill=WHALE[0] + (255,), width=10, joint="curve")
    d.line([(x, y + 9) for x, y in mouth[7:]], fill=(206, 200, 214, 150), width=4, joint="curve")
    ex, ey = 1156, 604
    soft(im, ex, ey, 74, (255, 176, 96), 95)
    d = ImageDraw.Draw(im)
    d.ellipse((ex - 34, ey - 25, ex + 34, ey + 25), fill=WHALE[0] + (255,))
    d.ellipse((ex - 24, ey - 18, ex + 24, ey + 18), fill=(255, 190, 104, 255))
    d.ellipse((ex - 10, ey - 15, ex + 14, ey + 15), fill=(40, 20, 34, 255))
    d.ellipse((ex - 6, ey - 11, ex + 3, ey - 2), fill=(255, 250, 232, 255))
    d.arc((ex - 42, ey - 40, ex + 42, ey + 34), 195, 345, fill=WHALE[3] + (255,), width=6)
    # Hà bám, rong, và những trang sổ dán trên lưng
    r = random.Random(17)
    for _ in range(120):
        x = r.uniform(120, 1400)
        t = (x - 740) / 720
        y = 300 + 420 * t * t + r.uniform(10, 150)
        s = r.uniform(5, 14)
        if m.getpixel((int(min(1519, x)), int(min(839, y)))) < 250:
            continue
        d.ellipse((x - s, y - s * 0.8, x + s, y + s * 0.8), fill=(196, 186, 190, 255))
        d.ellipse((x - s * 0.45, y - s * 0.4, x + s * 0.45, y + s * 0.36), fill=(70, 62, 92, 255))
    sheet = page().resize((150, 131), Image.LANCZOS)
    for x, y, a, k in ((250, 520, 28, 1.1), (430, 410, 20, 1.2), (640, 330, 8, 1.25), (860, 316, -4, 1.2), (1040, 372, -16, 1.05), (520, 560, 12, 1.0), (760, 480, 4, 1.15), (330, 690, 18, 0.95), (960, 520, -8, 0.95)):
        q = sheet.resize((int(150 * k), int(131 * k)), Image.LANCZOS).rotate(a, Image.BICUBIC, expand=True)
        dim = Image.new("RGBA", q.size, (96, 82, 130, 0))
        dim.putalpha(q.getchannel("A").point(lambda v: int(v * 0.42)))
        q.alpha_composite(dim)
        im.alpha_composite(q, (int(x - q.width / 2), int(y - q.height / 2)))
    tufts(im, lambda x, y: y < 330 + 420 * ((x - 740) / 720) ** 2, 120, 44, cols("#20405a", "#3f7a86", "#8fd0b8"), 95, True)
    # Mép dưới tan vào nước
    a = np.asarray(im).astype(np.float32).copy()
    ys = np.arange(im.height)
    a[..., 3] *= np.clip((im.height - ys) / 60, 0, 1)[:, None]
    return small(Image.fromarray(a.astype(np.uint8), "RGBA"))


GLYPH = {
    "0": [[(0, 0), (1, 0), (1, 2), (0, 2), (0, 0)]], "2": [[(0, 0.2), (0.5, 0), (1, 0.4), (0, 2), (1, 2)]], "3": [[(0, 0), (1, 0), (0.45, 0.8), (1, 1.4), (0.5, 2), (0, 1.8)]],
    "5": [[(1, 0), (0.1, 0), (0, 0.9), (0.8, 0.9), (1, 1.5), (0.5, 2), (0, 1.8)]], "7": [[(0, 0), (1, 0), (0.3, 2)]], "8": [[(0.5, 0), (1, 0.45), (0, 1.5), (0.5, 2), (1, 1.5), (0, 0.45), (0.5, 0)]],
    "9": [[(1, 0.7), (0.4, 1), (0, 0.5), (0.5, 0), (1, 0.5), (0.8, 2)]], "-": [[(0, 1), (1, 1)]],
}


def dw_ink():
    """Con số nợ đỏ rực trên lưng, chồng khít lên `dw_back`; mờ dần theo máu."""
    im = big(760, 420)
    glow = Image.new("L", im.size, 0)
    core = Image.new("L", im.size, 0)
    for text, x, y, s, a in (("-3072", 250, 640, 34, -0.62), ("905", 470, 462, 44, -0.36), ("-27", 720, 376, 50, -0.08), ("803", 950, 408, 42, 0.2), ("-59", 520, 640, 38, -0.2), ("7205", 770, 560, 38, 0.0), ("28", 1010, 548, 34, 0.24)):
        ca, sa = math.cos(a), math.sin(a)
        for i, ch in enumerate(text):
            for stroke in GLYPH[ch]:
                pts = [((i * 1.5 + u) * s - len(text) * 0.75 * s, (v - 1) * s) for u, v in stroke]
                pts = [(x + px * ca - py * sa, y + px * sa + py * ca) for px, py in pts]
                ImageDraw.Draw(glow).line(pts, fill=255, width=int(s * 0.42), joint="curve")
                ImageDraw.Draw(core).line(pts, fill=255, width=int(s * 0.2), joint="curve")
    for m, blur, c, k in ((glow, 20, (255, 40, 40), 0.8), (glow, 7, (255, 64, 48), 0.8), (core, 1.2, (255, 206, 170), 1)):
        lay = Image.new("RGBA", im.size, c + (0,))
        lay.putalpha(m.filter(ImageFilter.GaussianBlur(blur)).point(lambda v, k=k: int(v * k)))
        im.alpha_composite(lay)
    return small(im)


def dw_lid():
    """Mi mắt khép, cùng khung với `dw_back`."""
    im = big(760, 420)
    ex, ey = 1156, 604
    lid = sculpt(shape(im.size, lambda q: q.ellipse((ex - 38, ey - 30, ex + 38, ey + 30), fill=255), 2.5), WHALE[1:4], 31, (18, 4), 0.4, 0.8)
    im.alpha_composite(lid)
    d = ImageDraw.Draw(im)
    d.arc((ex - 32, ey - 24, ex + 32, ey + 22), 14, 166, fill=WHALE[0] + (255,), width=8)
    d.arc((ex - 32, ey - 19, ex + 32, ey + 27), 20, 160, fill=WHALE[4] + (170,), width=4)
    return small(im)


def water_strokes(w, h, seed, count, tone, alpha, wrap=True):
    """Nét cọ nằm ngang, càng xuống sâu càng dài và mờ; nối liền hai mép."""
    r = random.Random(seed)
    im = Image.new("RGBA", (w, h), tone(0.5, 0) + (0,))
    d = ImageDraw.Draw(im)
    for _ in range(count):
        t = r.random() ** 1.5
        y = 26 + t * (h - 40)
        ln, th = r.uniform(24, 110) * (0.6 + t * 1.6), r.uniform(1.5, 4.5) * (1 + t * 1.5)
        x = r.uniform(0, w)
        c = tone(t, r.random()) + (int(alpha * (1 - t * 0.75) * r.uniform(0.35, 1)),)
        for ox in (0, -w, w):
            d.ellipse((x + ox - ln / 2, y - th / 2, x + ox + ln / 2, y + th / 2), fill=c)
    return im


WATER = ("#e89a86", "#8a5a86", "#3a2f62", "#1a1a40")


def water():
    """Mặt nước cắt ngang phía trước nhân vật, 1024×512: mép gợn, trong ở trên, sâu dần xuống."""
    w, h = 1024, 512
    x = np.arange(w)
    turn = 2 * math.pi / w
    edge = 14 + 3.4 * np.sin(x * turn * 7) + 2.4 * np.sin(x * turn * 12 + 1) + 1.6 * np.sin(x * turn * 23 + 2)
    yy = np.arange(h)[:, None]
    dep = yy - edge[None, :]
    t = np.clip(dep / (h - 30), 0, 1)
    img = np.zeros((h, w, 4), np.float32)
    for c in range(3):
        img[..., c] = np.interp(t, [0, 0.12, 0.5, 1], [rgb(v)[c] for v in WATER])
    img[..., 3] = np.interp(dep, [-1, 1, 60, 190, 330], [0, 128, 158, 236, 255])
    rim = np.exp(-((dep - 2.5) / 2.4) ** 2)[..., None]
    img[..., :3] += (np.array([255, 236, 206]) - img[..., :3]) * rim * 0.9
    img[..., 3] = np.maximum(img[..., 3], rim[..., 0] * 235)
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), "RGBA")
    im.alpha_composite(water_strokes(w, h, 5, 300, lambda t, u: mix(mix(rgb("#ffcfa0"), rgb("#7a64a8"), min(1, t * 1.6)), rgb("#4a3a74"), u * 0.5), 150).filter(ImageFilter.GaussianBlur(0.8)))
    return im


def glint():
    """Vảy nắng lấp lánh, chồng sáng trên mặt nước, 1024×256."""
    im = water_strokes(1024, 256, 9, 210, lambda t, u: mix(rgb("#fff2cc"), rgb("#ffb070"), u), 235)
    return im.filter(ImageFilter.GaussianBlur(0.7))


def dw_tail():
    """Đuôi hai thùy vểnh khỏi nước, 420×330, gốc ở đáy giữa."""
    im = big(420, 330)
    pts = [(376, 660), (384, 470), (350, 340), (210, 250), (60, 150), (16, 40), (150, 74), (300, 130), (410, 218), (520, 130), (670, 66), (810, 34), (772, 150), (640, 250), (494, 336), (456, 470), (470, 660)]
    im.alpha_composite(sculpt(shape(im.size, lambda q: q.polygon(curve(pts, 10), fill=255), 2), WHALE, 97, (5, 22), 0.6, 1.2))
    tufts(im, lambda x, y: y < 200, 60, 40, cols("#20405a", "#3f7a86", "#8fd0b8"), 98, True)
    a = np.asarray(im).astype(np.float32).copy()
    a[..., 3] *= np.clip((im.height - np.arange(im.height)) / 70, 0, 1)[:, None]
    return small(Image.fromarray(a.astype(np.uint8), "RGBA"))


FOAM = cols("#6a4a80", "#b88aa8", "#ffd2bc", "#fff4e4")


def water_shape(im, pts, seed, grain):
    im.alpha_composite(sculpt(shape(im.size, lambda q: q.polygon(curve(pts, 10), fill=255), 3), cols("#4a3a78", "#7a5a9a", "#c88aa4", "#ffd0b0", "#fff6e8"), seed, grain, 0.9, 1.1))


def foam(im, seed, count, at):
    """Bọt nước: hạt nhỏ mềm chồng dày, sẫm trước sáng sau, thêm lớp mờ cho xốp."""
    r = random.Random(seed)
    lay = Image.new("RGBA", im.size, FOAM[2] + (0,))
    d = ImageDraw.Draw(lay)
    for i in range(count):
        x, y = at(r)
        s = r.uniform(2.5, 9) if r.random() < 0.8 else r.uniform(9, 16)
        d.ellipse((x - s, y - s * 0.9, x + s, y + s * 0.9), fill=mix(FOAM[1], FOAM[3], min(1, i / count + r.uniform(0, 0.35))) + (r.randint(120, 245),))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(7)))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(1.1)))


def spout():
    """Cột nước, 230×520, chân ở đáy: thân xoắn, ngọn tóe bọt."""
    im = big(230, 520)
    pts = [(60, 1040), (130, 820), (150, 520), (120, 260), (70, 120), (160, 60), (230, 20), (300, 60), (392, 120), (340, 260), (310, 520), (330, 820), (400, 1040)]
    water_shape(im, pts, 61, (3, 30))
    foam(im, 7, 420, lambda r: (230 + r.gauss(0, 0.42) * 170, 26 + abs(r.gauss(0, 1)) * 105))
    foam(im, 8, 90, lambda r: (230 + r.gauss(0, 0.4) * 130, r.uniform(240, 1000)))
    foam(im, 6, 150, lambda r: (230 + r.gauss(0, 0.5) * 170, 1010 - abs(r.gauss(0, 1)) * 40))
    d = ImageDraw.Draw(im)
    r = random.Random(7)
    for i in range(9):
        ph = r.uniform(0, 6)
        line = [(230 + math.sin(t * 5 + ph) * (52 + 26 * abs(t - 0.5)), 1030 - t * 930) for t in (k / 40 for k in range(33))]
        d.line(line, fill=(255, 238, 226, r.randint(120, 190)), width=r.randint(4, 9), joint="curve")
    a = np.asarray(im).astype(np.float32).copy()
    a[..., 3] *= 0.92 * np.clip((im.height - np.arange(im.height)) / 60, 0, 1)[:, None]
    return small(Image.fromarray(a.astype(np.uint8), "RGBA"))


def wave():
    """Ngọn sóng cuộn sang phải, 210×210, chân ở đáy."""
    im = big(210, 210)
    pts = [(6, 420), (50, 300), (90, 170), (170, 70), (270, 34), (360, 70), (392, 140), (350, 124), (292, 130), (268, 190), (300, 290), (400, 420)]
    water_shape(im, pts, 62, (4, 22))
    d = ImageDraw.Draw(im)
    r = random.Random(9)
    for i in range(6):
        d.line(smooth([(40 + i * 34, 416), (84 + i * 30, 280), (134 + i * 22, 160), (220 + i * 12, 78 + i * 6)], 8), fill=(255, 244, 232, 110), width=5, joint="curve")

    def crest(q):
        a = math.pi * (1.05 + 0.95 * q.random())
        return 260 + math.cos(a) * 130 + q.gauss(0, 16), 152 + math.sin(a) * 112 + q.gauss(0, 14)

    foam(im, 9, 260, crest)
    a = np.asarray(im).astype(np.float32).copy()
    a[..., 3] *= 0.94 * np.clip((im.height - np.arange(im.height)) / 50, 0, 1)[:, None]
    return small(Image.fromarray(a.astype(np.uint8), "RGBA"))


# ---------- bùa ----------
def sym_scale(L, c, k, m, l, d):
    k *= 74
    for q, col in ((1, d), (0.86, m), (0.5, l)):
        L.poly([(c + math.sin(t) * 0.52 * k * q, c - k * 0.1 - math.cos(t) * k * 0.42 * q + (0.26 * k * q if abs(t) > 2.6 else 0) + max(0, -math.cos(t)) * k * 0.3 * q) for t in (i / 16 * math.pi - math.pi for i in range(33))], col)
    for i in range(3):
        y = c + k * (0.02 + i * 0.14)
        L.line([(c + u * k * (0.32 - i * 0.07), y - (1 - u * u) * k * 0.1) for u in (j / 6 - 1 for j in range(13))], d, k * 0.045)


def sym_purse(L, c, k, m, l, d):
    k *= 74
    for q, col in ((1, d), (0.86, m)):
        L.dot(c, c + k * 0.2, k * 0.5 * q, k * 0.42 * q, col)
        L.poly([(c - k * 0.2 * q, c - k * 0.1), (c - k * 0.36 * q, c - k * 0.52 * q), (c, c - k * 0.42 * q), (c + k * 0.36 * q, c - k * 0.52 * q), (c + k * 0.2 * q, c - k * 0.1)], col)
    L.line([(c - k * 0.24, c - k * 0.14), (c + k * 0.24, c - k * 0.14)], l, k * 0.09)
    F.star(L, c, c + k * 0.24, k * 0.24, l)
    for x, y in ((-0.5, -0.4), (0.52, -0.3), (0.4, -0.62)):
        L.dot(c + x * k, c + y * k, k * 0.05, k * 0.05, l)


def sym_crane(L, c, k, m, l, d):
    k *= 72
    for pts, col in (([(-0.05, 0.05), (-0.45, -0.7), (0.22, 0.0)], d), ([(-0.8, 0.3), (0.0, 0.05), (0.1, 0.26)], d), ([(-0.24, 0.16), (0.24, 0.0), (0.42, 0.2), (0.1, 0.4)], m), ([(0.22, 0.04), (0.74, -0.34), (0.4, 0.22)], m), ([(0.74, -0.34), (0.9, -0.14), (0.66, -0.2)], d), ([(-0.02, 0.2), (0.3, -0.72), (0.36, 0.1)], l)):
        L.poly([(c + x * k, c + y * k) for x, y in pts], col)


BACK = {"bg_dusk_sky": sky, "bg_dusk_far": far, "bg_dusk_mid": middle, "bg_dusk_near": near}
LIT = {"dusk_dock_300": lambda: dock(300), "dusk_dock_400": lambda: dock(400), "dusk_dock_500": lambda: dock(500),
       "dusk_walk_mid": walk_mid, "dusk_walk_end": walk_end, "dusk_walk_deco": walk_deco, "dusk_stilt": stilt,
       "dusk_boat": lambda: ghe(340, 5), "dusk_pads": pads, "dusk_lotus": lotus, "dusk_pole": sao, "dw_back": dw_back, "dw_tail": dw_tail}
PLAIN = {"dusk_lantern_off": lambda: ghe_lamp(False), "dusk_lantern_on": lambda: ghe_lamp(True), "paper_boat": paper_boat,
         "dw_page": page, "dw_crane": crane, "dw_ink": dw_ink, "dw_lid": dw_lid, "dusk_water": water, "dusk_glint": glint, "dw_spout": spout, "dw_wave": wave}
CHARMS = {"charm_scale": (sym_scale, "#5fb8c8"), "charm_purse": (sym_purse, "#d890e0"), "charm_crane": (sym_crane, "#f0c890")}
ALL = {**BACK, **LIT, **PLAIN, **{n: (lambda n=n: medal(*CHARMS[n], 990)) for n in CHARMS}}


def job(args):
    name, preview = args
    im = ALL[name]()
    if preview:
        return name, im
    if name in BACK:
        M.save(im, f"backgrounds/dusk/{name}_albedo.webp", 76)
    elif name in CHARMS:
        M.save(im, f"ui/{name}.webp", 90)
    elif name in PLAIN:
        M.save(im, f"sprites/dusk/{name}.webp", 86)
    else:
        im = im.crop((0, 0, im.width // 2 * 2, im.height // 2 * 2))
        M.save(im, f"sprites/dusk/{name}_albedo.webp", 82)
        M.save(F.normal_from(im).resize((im.width // 2, im.height // 2)), f"sprites/dusk/{name}_normal.webp", 66)
    return name, None


def main():
    names = [n for n in ALL if n in sys.argv] or list(ALL)
    preview = "--preview" in sys.argv
    with Pool(4) as pool:
        done = pool.map(job, [(n, preview) for n in names], chunksize=1)
    if preview:
        W, x, y, row = 1900, 0, 0, 0
        spots = []
        for _, im in done:
            k = min(1, 940 / im.width)
            im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
            if x + im.width > W:
                x, y, row = 0, y + row + 8, 0
            spots.append((im, x, y))
            x += im.width + 8
            row = max(row, im.height)
        sheet = Image.new("RGB", (W, y + row), (150, 96, 116))
        for im, px, py in spots:
            sheet.paste(im, (px, py), im if im.mode == "RGBA" else None)
        sheet.save(sys.argv[sys.argv.index("--preview") + 1], quality=88)


if __name__ == "__main__":
    main()
