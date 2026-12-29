#!/usr/bin/env python3
"""Vẽ hình Khu 2 Rừng Đèn Lồng Rêu (F30–F32): nền cây khổng lồ treo đèn, đèn lồng, nụ dây leo, Mẹ Rễ, bùa.

Dùng chung cọ của make_forest_art.py và cách tạc khối của make_moss_creatures.py. Tất định.
Cách dùng: python3 tools/make_moss_art.py [--preview <file.jpg>] [tên ảnh …]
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
from make_forest_art import Layer, SS, medal, mix, rgb  # noqa: E402
from make_moss_creatures import MOSS, cols, curve, sculpt, shape, tufts  # noqa: E402

ROOT = os.path.join(HERE, "..", "public", "assets")
AMBER = rgb("#ffc46a")
WOOD = cols("#1a1614", "#3d3128", "#6d5743", "#a48a66", "#dccaa0")
PALE = cols("#5a463a", "#a58a6c", "#dcc6a0", "#f7ebcf", "#fffaf0")
K = 2  # các mảnh tạc vẽ to gấp đôi


# ---------- nền ----------
def lamp(L, x, y0, y1, s, k=1.0):
    """Đèn lồng nhỏ treo ở xa: dây mảnh, bầu sáng ấm và quầng."""
    L.line([(x, y0), (x, y1 - s)], rgb("#16282a"), max(2, s * 0.07), 200)
    L.halo(x, y1, s * 4.2, AMBER, int(105 * k))
    L.dot(x, y1, s * 0.72, s * 0.9, mix(rgb("#3a2a1e"), AMBER, 0.45 * k))
    L.dot(x, y1, s * 0.5, s * 0.72, mix(rgb("#5a3c22"), AMBER, k))
    L.dot(x - s * 0.08, y1 + s * 0.1, s * 0.24, s * 0.4, mix(AMBER, (255, 255, 240), 0.75 * k))
    for q in (-0.86, 0.84):
        L.line([(x - s * 0.36, y1 + s * q), (x + s * 0.36, y1 + s * q)], rgb("#241a16"), max(2, s * 0.16))


def titan(L, x, width, dark, light, leaves, hollow=None):
    """Thân cây khổng lồ: rễ bạnh, rêu bám dọc, u gỗ; có thể có hốc sáng đèn."""
    r = L.r
    s = L.trunk_shape(x, L.h, -30, width, r.uniform(-0.03, 0.03))
    for side in (-1, 1):
        for k in range(3):
            a = side * (0.35 + k * 0.26)
            pts = [(x + side * width * 0.28, L.h - width * (1.25 - k * 0.3))]
            for i in range(1, 9):
                t = i / 8
                pts.append((x + side * width * (0.28 + t * (0.55 + abs(a))), L.h - width * (1.25 - k * 0.3) * (1 - t) ** 1.7))
            for i in range(8):
                L.line(pts[i:i + 2], mix(dark, light, 0.08 * k), width * 0.2 * (1 - i / 11))
                L.line([(p[0] - 3, p[1] - width * 0.05) for p in pts[i:i + 2]], mix(dark, light, 0.4), width * 0.025, 150)
    L.trunk(s, width, dark, light)
    mid = s[2]
    for i in range(3, 25):
        cx, y, w = mid[i]
        if r.random() < 0.75:
            L.foliage(cx - w * r.uniform(0.2, 0.5), y, w * r.uniform(0.08, 0.17), width * r.uniform(0.05, 0.13), *leaves, 30, width * 0.05)
        if r.random() < 0.13:
            # Nấm bậc thang bám mép thân: vài tai lệch nhau, dưới tối trên sáng
            for q in range(r.randint(2, 4)):
                px, py = cx + w * r.uniform(0.38, 0.5), y + q * width * r.uniform(0.08, 0.13)
                s0 = width * r.uniform(0.05, 0.1)
                L.dot(px, py + s0 * 0.16, s0, s0 * 0.3, mix(dark, leaves[1], 0.3))
                L.dot(px, py, s0, s0 * 0.24, mix(leaves[1], (255, 220, 170), 0.3))
    if hollow:
        hx, hy, hs = hollow
        for q in range(9):
            L.dot(hx - q * hs * 0.012, hy + q * hs * 0.03, hs * (1.12 - q * 0.05), hs * (1.62 - q * 0.075), mix(mix(dark, light, 0.5), mix(dark, (0, 0, 0), 0.45), min(1, q / 4)))
        L.halo(hx, hy + hs * 0.75, hs * 1.15, AMBER, 200)
        L.halo(hx, hy + hs * 0.4, hs * 2.6, AMBER, 70)
        for q in range(6):
            L.vine(hx + (q - 2.5) * hs * 0.3, hy - hs * 1.35 + abs(q - 2.5) * hs * 0.2, hs * r.uniform(0.4, 1.1), leaves[0], leaves[1], hs * 0.13)


def canopy_mass(L, y, count, dark, light, size):
    r = L.r
    for _ in range(count):
        rx = r.uniform(90, 190) * size
        L.foliage(r.uniform(0, L.w), r.uniform(-20, y), rx, rx * 0.5, dark, light, 60, 20 * size)


def far():
    L = Layer(1536, 860, 911)
    leaves = (rgb("#1f5a58"), rgb("#5fae96"))
    canopy_mass(L, 190, 26, rgb("#1d5658"), rgb("#4f9c8c"), 1.0)
    for i, x in enumerate((150, 520, 830, 1200, 1430)):
        titan(L, x * SS, (120, 84, 150, 96, 70)[i] * SS, rgb("#235056"), rgb("#5f9f98"), leaves)
    L.fog(rgb("#5fa99a"), 0.1, 1.0, 0.86, 0.35)
    r = L.r
    for _ in range(26):
        y = r.uniform(170, 1060)
        lamp(L, r.uniform(0, L.w), y - r.uniform(130, 420), y, r.uniform(9, 17), r.uniform(0.55, 0.9))
    L.paint(9)
    return L.done()


def middle():
    L = Layer(1536, 980, 912)
    leaves = (rgb("#123e3c"), rgb("#58a874"))
    canopy_mass(L, 170, 24, rgb("#12393a"), rgb("#3f8a6c"), 1.25)
    titan(L, 330 * SS, 230 * SS, rgb("#163a3e"), rgb("#5a978a"), leaves, (345 * SS, 560 * SS, 74))
    titan(L, 900 * SS, 120 * SS, rgb("#183f42"), rgb("#5a978a"), leaves)
    titan(L, 1270 * SS, 180 * SS, rgb("#163a3e"), rgb("#5a978a"), leaves)
    # Cầu dây giữa hai thân, treo đèn: có ai đó từng sống trên cao.
    pts = [((400 + t * 780) * SS, (330 + 130 * (1 - (2 * t - 1) ** 2)) * SS) for t in (i / 26 for i in range(27))]
    for off, w in ((0, 9), (-52, 4)):
        L.line([(x, y + off) for x, y in pts], rgb("#142a2c"), w)
    for i, (x, y) in enumerate(pts[1:-1]):
        L.line([(x, y - 52), (x, y + 8)], rgb("#142a2c"), 4)
        L.line([(x - 20, y + 3), (x + 20, y + 3)], rgb("#3d5a4e"), 9)
        if i % 6 == 3:
            lamp(L, x, y, y + 76, 20)
    L.fog(rgb("#4f9a8c"), 0.25, 1.0, 0.72, 0.1)
    r = L.r
    for _ in range(15):
        y = r.uniform(230, 1250)
        lamp(L, r.uniform(0, L.w), y - r.uniform(180, 520), y, r.uniform(17, 27), r.uniform(0.75, 1))
    for _ in range(12):
        L.fern(r.uniform(0, L.w), L.h, r.uniform(100, 190), rgb("#15403e"), rgb("#4d9a72"))
    L.paint(10)
    return L.done()


def near():
    L = Layer(2048, 1000, 913)
    leaves = (rgb("#0c2b29"), rgb("#4f9a5c"))
    canopy_mass(L, 110, 20, rgb("#0b2726"), rgb("#2f7450"), 1.5)
    titan(L, 260 * SS, 210 * SS, rgb("#0b2325"), rgb("#437d70"), leaves)
    titan(L, 1330 * SS, 280 * SS, rgb("#0b2325"), rgb("#437d70"), leaves, (1300 * SS, 610 * SS, 92))
    r = L.r
    L.grass(L.h, 420, 90, rgb("#0a2422"), rgb("#2f6e4a"))
    for _ in range(18):
        L.fern(r.uniform(0, L.w), L.h - 4, r.uniform(110, 230), rgb("#0c2a28"), rgb("#3f8a58"))
    for _ in range(11):
        x = r.uniform(0, L.w)
        for k in range(r.randint(2, 4)):
            L.mushroom(x + k * r.uniform(24, 50), L.h - r.uniform(0, 14), r.uniform(34, 96), rgb("#b8657e"), rgb("#ffc9a0"))
    for x, y, s in ((560, 420, 34), (820, 610, 28), (1040, 330, 38), (1720, 480, 32), (1900, 640, 26)):
        lamp(L, x * SS, 0, y * SS, s)
    L.fog(rgb("#4a9484"), 0.35, 1.0, 0.3, 0.0)
    L.paint(10)
    return L.done()


# ---------- vật ----------
def big(w, h):
    return Image.new("RGBA", (w * K, h * K), (0, 0, 0, 0))


def small(im):
    return F.bleed(im.resize((im.width // K, im.height // K), Image.LANCZOS))


def rope(d, pts, w0, w1, tone=WOOD, step=3.0):
    """Rễ hay cành tròn: ba lớp sẫm, thân, sáng dọc theo đường `pts`."""
    path = []
    for a, b in zip(pts, pts[1:]):
        n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / step))
        path += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    path.append(pts[-1])
    n = len(path)
    for col, k, off in ((tone[0], 1.0, 0), (tone[1], 0.84, 0.06), (tone[2], 0.6, 0.16), (tone[3], 0.26, 0.3)):
        for i, (x, y) in enumerate(path):
            q = (w0 + (w1 - w0) * (i / n) ** 0.8) / 2
            ox, oy = -q * off * 0.7, -q * off
            d.ellipse((x + ox - q * k, y + oy - q * k, x + ox + q * k, y + oy + q * k), fill=col + (255,))


def wander(r, x, y, a, ln, bend, n=12, pull=None):
    pts = [(x, y)]
    for _ in range(n):
        a += r.uniform(-bend, bend)
        if pull is not None:
            a += (pull - a) * 0.12
        x, y = x + math.cos(a) * ln / n, y + math.sin(a) * ln / n
        pts.append((x, y))
    return pts


def smooth(pts, n=8):
    out = []
    p = [pts[0], *pts, pts[-1]]
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1], p[i], p[i + 1], p[i + 2]
        for j in range(n):
            t = j / n
            out.append(tuple(0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in (0, 1)))
    out.append(pts[-1])
    return out


def soft(im, x, y, r, col, alpha):
    g = np.mgrid[-r:r, -r:r]
    f = (1 - np.hypot(*g) / r).clip(0, 1) ** 2 * alpha
    lay = Image.new("RGBA", (2 * r, 2 * r), col + (0,))
    lay.putalpha(Image.fromarray(f.astype(np.uint8)))
    full = Image.new("RGBA", im.size)
    full.paste(lay, (int(x - r), int(y - r)))
    im.alpha_composite(full)


def lantern(lit):
    """Đèn lồng giấy dầu bọc trong khung cành đan, 130×170 (thân đèn rộng khoảng 96)."""
    im = big(130, 170)
    cx = 130
    d = ImageDraw.Draw(im)
    rope(d, [(cx, 0), (cx, 58)], 7, 7)
    tone = cols("#8a3c14", "#e8892e", "#ffc35c", "#fff0b8", "#fffdf0") if lit else cols("#1e2a2c", "#36484a", "#55696a", "#7f9490", "#a6b8ae")
    body = [(cx - 40, 74), (cx + 40, 74), (cx + 84, 130), (cx + 90, 190), (cx + 60, 254), (cx - 60, 254), (cx - 90, 190), (cx - 84, 130)]
    im.alpha_composite(sculpt(shape(im.size, lambda q: q.polygon(curve(body), fill=255), 1.4), tone, 3, (5, 9), 0.35, 0.35 if lit else 0.9))
    if lit:
        soft(im, cx, 178, 74, (255, 252, 224), 235)
        soft(im, cx, 196, 34, (255, 255, 250), 255)
    d = ImageDraw.Draw(im)
    for u in (-0.92, -0.45, 0.02, 0.5, 0.94):
        pts = [(cx + u * 44, 74), (cx + u * 84, 130), (cx + u * 90, 190), (cx + u * 60, 254)]
        rope(d, smooth(pts), 7.5, 6)
    for y, w in ((74, 48), (254, 64)):
        rope(d, [(cx - w, y), (cx, y + 5), (cx + w, y)], 15, 15)
    rope(d, smooth([(cx - 88, 156), (cx, 172), (cx + 88, 154)]), 5, 5)
    for x, y, a in ((cx - 30, 70, -2.4), (cx + 12, 64, -1.0), (cx + 40, 76, -0.2), (cx - 52, 82, 2.8)):
        leafy(d, x, y, 34, a)
    # Tua rễ dưới đáy
    r = random.Random(4)
    for i in range(5):
        rope(d, wander(r, cx - 40 + i * 20, 258, math.pi / 2, r.uniform(26, 60), 0.2, 6), 4.5, 1.5)
    tufts(im, lambda x, y: 60 < y < 96, 50, 22, MOSS, 6, True)
    return small(im)


def leafy(d, x, y, s, a, tone=MOSS):
    pts = []
    for i in range(13):
        t = i / 12
        pts.append((t, math.sin(math.pi * t ** 0.8) * 0.33))
    full = pts + [(t, -w) for t, w in reversed(pts)]
    c, n = math.cos(a), math.sin(a)

    def at(u, v):
        return x + (u * c - v * n) * s, y + (u * n + v * c) * s

    d.polygon([at(*p) for p in full], fill=tone[1] + (255,))
    d.polygon([at(*p) for p in pts] + [at(1, 0), at(0, 0)], fill=tone[2] + (255,))
    d.line([at(0, 0), at(1, 0)], fill=tone[0] + (255,), width=3)


def crook():
    """Cành uốn móc treo đèn, 170×330: gốc ở (34, 330), mỏ móc ở (110, 26)."""
    im = big(170, 330)
    d = ImageDraw.Draw(im)
    main = smooth([(66, 660), (56, 500), (74, 330), (56, 180), (84, 70), (150, 26), (214, 40), (220, 54)], 12)
    r = random.Random(8)
    for side in (-1, 1):
        for k in range(2):
            rope(d, smooth([(64, 600 - k * 30), (64 + side * 30, 636), (64 + side * (50 + k * 14), 660)]), 20, 7)
    rope(d, main, 30, 9)
    rope(d, smooth([(70, 560), (92, 430), (56, 340), (84, 230), (60, 140), (92, 70)], 12), 11, 4)
    for t in (10, 22, 31, 40, 52, 61, 70):
        x, y = main[t]
        leafy(d, x, y, r.uniform(30, 46), r.choice((-2.6, -0.5, 0.4, 2.7)) + r.uniform(-0.3, 0.3))
    tufts(im, lambda x, y: y > 600, 60, 26, MOSS, 9)
    return small(im)


def bud(opened):
    """Nụ dây leo rủ từ trên, 150×230; tâm nụ ở (75, 165)."""
    im = big(150, 230)
    cx, cy = 150, 330
    d = ImageDraw.Draw(im)
    vine = smooth([(120, 0), (168, 80), (130, 170), (cx, cy - 50)], 14)
    rope(d, vine, 9, 12, cols("#16301e", "#2c5a30", "#4f8f45", "#a6d86c"))
    r = random.Random(2)
    for i in range(4, len(vine) - 4, 5):
        leafy(d, *vine[i], r.uniform(28, 42), r.choice((-0.4, 3.5)) + r.uniform(-0.4, 0.4))
    petal = cols("#5a2a3a", "#b4566a", "#ffb08a") if opened else cols("#1f3a2c", "#3d6a46", "#6c9a62")
    count = 7
    for layer in (0, 1):
        for i in range(count):
            u = (i / (count - 1) - 0.5) * 2
            a = math.pi / 2 + u * ((1.9 - layer * 0.45) if opened else (0.42 - layer * 0.16))
            leafy(d, cx, cy - 34 + layer * 6, (96 - layer * 16) if opened else 104 - abs(u) * 14, a, petal)
    if opened:
        soft(im, cx, cy + 4, 60, (255, 226, 150), 235)
        soft(im, cx, cy + 4, 24, (255, 255, 244), 255)
        for i in range(9):
            a = math.pi / 2 + (i - 4) * 0.3
            ImageDraw.Draw(im).line([(cx, cy - 8), (cx + math.cos(a) * 58, cy + math.sin(a) * 58)], fill=(255, 238, 180, 230), width=3)
    else:
        soft(im, cx, cy + 30, 26, (160, 220, 150), 90)
    d = ImageDraw.Draw(im)
    for a in (-0.5, 0.35, 2.8, 3.6):
        leafy(d, cx, cy - 42, 40, a)
    return small(im)


def root_spike():
    """Bó rễ trồi, 200×280, chân ở đáy ảnh."""
    im = big(200, 280)
    d = ImageDraw.Draw(im)
    r = random.Random(17)
    for k, (x, a, ln, w) in enumerate(((110, -1.95, 330, 44), (296, -1.2, 340, 44), (150, -1.75, 440, 56), (252, -1.4, 420, 54), (200, -1.57, 530, 72))):
        pts = smooth(wander(r, x, 566, a, ln, 0.17, 7, -math.pi / 2), 8)
        rope(d, pts, w, 3)
        for t in (0.35, 0.6):
            q = pts[int(len(pts) * t)]
            rope(d, smooth(wander(r, *q, a + r.choice((-0.9, 0.9)), 90, 0.2, 5)), w * 0.26, 2)
    tufts(im, lambda x, y: y > 420, 130, 32, MOSS, 5)
    soft(im, 200, 556, 130, (255, 190, 100), 70)
    return small(im)


# ---------- Mẹ Rễ ----------
def mr_trunk():
    """Gốc đại thụ rỗng ôm lấy bà, 900×1000: vòm hốc ở giữa."""
    L = Layer(900, 1000, 921)
    r = L.r
    w, h = L.w, L.h
    out = [(150, h), (330, h * 0.8), (420, h * 0.5), (380, h * 0.2), (300, -60), (w - 300, -60), (w - 400, h * 0.22), (w - 420, h * 0.52), (w - 320, h * 0.8), (w - 150, h)]
    body = sculpt(shape((w, h), lambda d: d.polygon(curve(out + [(w / 2, h + 60)]), fill=255), 2), cols("#0c1716", "#1d2f2a", "#3a5145", "#6c8468", "#a9b98c"), 5, (3, 26), 0.9, 1.0)
    L.im.alpha_composite(body)
    L.d = ImageDraw.Draw(L.im)
    for side in (-1, 1):
        for k in range(5):
            x0, y0 = w / 2 + side * (w * 0.28 - k * 20), h * (0.62 + k * 0.05)
            pts = smooth([(x0 - side * 26, y0 - 260), (x0, y0), (x0 + side * (110 + k * 24), h * (0.82 + k * 0.02)), (x0 + side * (250 + k * 60), h * 0.965), (min(w - 14, max(14, x0 + side * (420 + k * 50))), h - 8)])
            n = len(pts) // 4
            rope(L.d, pts[:n + 1][::-1], 86 - k * 8, 4, cols("#101b19", "#22342d", "#3a5145", "#5f7a62"))
            rope(L.d, pts[n:], 86 - k * 8, 14, cols("#101b19", "#263a31", "#4a6350", "#84997a"))
    hollow = [(w * 0.27, h + 40), (w * 0.27, h * 0.62), (w * 0.34, h * 0.4), (w * 0.5, h * 0.3), (w * 0.66, h * 0.4), (w * 0.73, h * 0.62), (w * 0.73, h + 40)]
    pts = curve(hollow)
    L.d.polygon(pts, fill=(14, 22, 24, 255))
    # Viền hốc là mấy bó rễ vặn vào nhau, không phải một vành đều.
    for k in range(5):
        ph = k * 1.3
        ring = [(w / 2 + (x - w / 2) * (1.03 + 0.05 * math.sin(i / 7 + ph)), h + (y - h) * (1.02 + 0.03 * math.cos(i / 6 + ph))) for i, (x, y) in enumerate(pts) if y < h]
        rope(L.d, ring[:len(ring) // 2 + 6], 40 - k * 4, 26 - k * 3, cols("#0f1a18", "#2b4035", "#526b55", "#8fa583"))
        rope(L.d, ring[::-1][:len(ring) // 2 + 6], 40 - k * 4, 26 - k * 3, cols("#0f1a18", "#2b4035", "#526b55", "#8fa583"))
    m = shape((w, h), lambda d: d.polygon(pts, fill=255), 30)
    glow = Image.new("RGBA", (w, h), (232, 150, 74, 0))
    yy = np.linspace(0, 1, h)[:, None]
    glow.putalpha(Image.fromarray((np.asarray(m) * (np.clip(yy - 0.35, 0, 1) * 0.62)).astype(np.uint8)))
    L.im.alpha_composite(glow)
    L.d = ImageDraw.Draw(L.im)
    for i in range(26):
        x = r.uniform(w * 0.3, w * 0.7)
        L.vine(x, h * (0.31 + abs(x / w - 0.5) * 0.45), r.uniform(60, 330), rgb("#0f2a26"), rgb("#5fa06a"), 14)
    for i, (x, y) in enumerate(pts):
        if y < h * 0.95 and r.random() < 0.5:
            L.foliage(x + (x - w / 2) * 0.07, y - 26, r.uniform(24, 62), r.uniform(18, 40), rgb("#16382e"), rgb("#79bd74"), 40, 15)
    for side in (-1, 1):
        for _ in range(16):
            x, y = w / 2 + side * r.uniform(w * 0.2, w * 0.3), r.uniform(h * 0.02, h * 0.6)
            L.vine(x, y, r.uniform(90, 420), rgb("#16382e"), rgb("#6fb070"), r.uniform(12, 20))
    for x, y, s in ((230, 900, 32), (300, 560, 24), (1490, 760, 30), (1560, 420, 22), (1420, 1020, 28)):
        lamp(L, x, y - 220, y, s)
    # Mép trên tan dần vào tối.
    a = np.asarray(L.im).astype(np.float32).copy()
    a[..., 3] *= np.clip(np.arange(h) / (h * 0.22), 0, 1)[:, None]
    L.im = Image.fromarray(a.astype(np.uint8), "RGBA")
    return L.done()


def mr_base():
    """Váy rễ, 640×260, chân ở đáy, eo ở (320, 20)."""
    im = big(640, 260)
    d = ImageDraw.Draw(im)
    r = random.Random(12)
    order = sorted(range(26), key=lambda i: -abs(i - 12.5))
    for i in order:
        u = (i - 12.5) / 12.5
        x0 = 640 + u * 130
        x1 = 640 + u * 560 + r.uniform(-30, 30)
        mid = 640 + u * 270
        pts = smooth([(x0, 30 + abs(u) * 30), (mid, 190 + abs(u) * 90), ((mid + x1) / 2, 400 + r.uniform(-20, 20)), (x1, 508)])
        rope(d, pts, 60 - abs(u) * 14, 13, tuple(mix(c, (0, 0, 0), abs(u) * 0.25) for c in WOOD), 5)
    tufts(im, lambda x, y: y > 340 + 60 * math.sin(x / 90), 520, 40, MOSS, 13)
    tufts(im, lambda x, y: y < 150, 170, 38, MOSS, 14, True)
    for _ in range(26):
        x, y = r.uniform(150, 1130), r.uniform(300, 480)
        for i in range(5):
            leafy(ImageDraw.Draw(im), x, y, 16, i * math.tau / 5, cols("#b4566a", "#ffd0c0", "#fff2e0"))
        ImageDraw.Draw(im).ellipse((x - 5, y - 5, x + 5, y + 5), fill=(255, 214, 110, 255))
    return small(im)


def mr_torso():
    """Thân trên thon, 260×270; eo ở (130, 262), cổ ở (130, 34)."""
    im = big(260, 270)
    pts = [(220, 60), (300, 60), (400, 104), (420, 170), (366, 280), (344, 400), (380, 530), (140, 530), (176, 400), (154, 280), (100, 170), (120, 104)]
    im.alpha_composite(sculpt(shape(im.size, lambda d: d.polygon(curve(pts), fill=255)), WOOD[1:] + (PALE[2],), 31, (3, 22), 0.55, 1.3))
    d = ImageDraw.Draw(im)
    rope(d, smooth([(236, 0), (238, 50), (232, 96)]), 40, 46, PALE)
    rope(d, smooth([(284, 0), (282, 50), (290, 96)]), 40, 46, PALE)
    d.rectangle((236, 0, 284, 90), fill=PALE[1] + (255,))
    # Áo rêu phủ kín thân, khăn choàng và hoa
    tufts(im, lambda x, y: y > 170, 900, 46, cols("#1d3f28", "#3c7038", "#7db258"), 34, True)
    tufts(im, lambda x, y: 70 + abs(x - 260) * 0.35 < y < 210 + 40 * math.cos((x - 260) / 60), 520, 44, MOSS, 32, True)
    r = random.Random(33)
    for _ in range(12):
        x, y = r.uniform(130, 390), r.uniform(110, 210)
        for i in range(5):
            leafy(d, x, y, 18, i * math.tau / 5 + 0.3, cols("#a85a78", "#ffc4b8", "#fff0e0"))
        d.ellipse((x - 5, y - 5, x + 5, y + 5), fill=(255, 214, 110, 255))
    return small(im)


def mr_arm():
    """Tay phải của bà (phía x dương) gập ôm vào lòng, 200×220; vai ở (150, 24), bàn tay ở (36, 178)."""
    im = big(200, 220)
    d = ImageDraw.Draw(im)
    rope(d, smooth([(300, 44), (356, 150), (338, 260), (280, 330)]), 62, 46, WOOD[1:])
    rope(d, smooth([(280, 330), (200, 366), (116, 356), (76, 350)]), 48, 32, WOOD[1:])
    for i, (dx, dy) in enumerate(((-54, -34), (-66, -8), (-60, 18), (-40, 36))):
        rope(d, smooth([(84, 346 + i * 6), (84 + dx * 0.55, 346 + dy * 0.7 + i * 5), (84 + dx, 346 + dy + 12)]), 19, 9, PALE)
    tufts(im, lambda x, y: y < 130, 120, 38, MOSS, 41, True)
    for x, y, a in ((330, 250, 0.3), (296, 330, 1.0), (180, 372, 1.7)):
        leafy(d, x, y, 40, a)
    return small(im)


def mr_head():
    """Gương mặt gỗ nhạt hiền từ dưới vương miện cành, 340×350; cằm/cổ ở (170, 320). Mắt nhắm."""
    im = big(340, 350)
    r = random.Random(51)
    d = ImageDraw.Draw(im)
    cx = 340
    # Vương miện: cành uốn lên hai bên như sừng mềm
    for side in (-1, 1):
        for k, (dx, up, w) in enumerate(((60, 300, 34), (104, 250, 28), (136, 170, 22))):
            pts = smooth([(cx + side * dx, 300), (cx + side * (dx + 40 + k * 14), 300 - up * 0.45), (cx + side * (dx + 20 + k * 40), 300 - up * 0.8), (cx + side * (dx + 74 + k * 40), 312 - up)])
            rope(d, pts, w, 5)
            for t in (0.45, 0.7, 0.98):
                x, y = pts[int((len(pts) - 1) * t)]
                for _ in range(3):
                    leafy(d, x, y, r.uniform(28, 44), r.uniform(-3, 0))
    # Tóc rêu sau mặt
    hair = Image.new("L", im.size, 0)
    ImageDraw.Draw(hair).ellipse((cx - 168, 190, cx + 168, 600), fill=255)
    im.alpha_composite(sculpt(hair.filter(ImageFilter.GaussianBlur(3)), cols("#0c1c16", "#16301f", "#25482b", "#3f7040"), 52, (4, 20), 0.9, 0.9))
    face = [(cx, 232), (cx + 78, 250), (cx + 116, 330), (cx + 112, 424), (cx + 76, 530), (cx + 26, 598), (cx - 26, 598), (cx - 76, 530), (cx - 112, 424), (cx - 116, 330), (cx - 78, 250)]
    mask = shape(im.size, lambda q: q.polygon(curve(face), fill=255), 1.6)
    im.alpha_composite(sculpt(mask, PALE, 53, (3, 30), 0.22, 1.5))
    # Hốc mắt, sống mũi, gò má: mảng sáng tối mềm chồng lên
    shade = Image.new("RGBA", im.size, (92, 56, 46, 0))
    m = Image.new("L", im.size, 0)
    q = ImageDraw.Draw(m)
    for s in (-1, 1):
        q.ellipse((cx + s * 54 - 44, 380, cx + s * 54 + 44, 430), fill=120)
        q.polygon([(cx + s * 12, 400), (cx + s * 22, 476), (cx + s * 8, 484)], fill=95)
    q.ellipse((cx - 30, 478, cx + 30, 494), fill=105)
    q.ellipse((cx - 36, 536, cx + 36, 550), fill=70)
    shade.putalpha(m.filter(ImageFilter.GaussianBlur(11)))
    im.alpha_composite(shade)
    hi = Image.new("RGBA", im.size, (255, 252, 236, 0))
    m = Image.new("L", im.size, 0)
    q = ImageDraw.Draw(m)
    q.polygon([(cx - 8, 330), (cx + 4, 330), (cx + 7, 474), (cx - 13, 474)], fill=150)
    q.ellipse((cx - 84, 432, cx - 44, 466), fill=120)
    q.ellipse((cx - 14, 560, cx + 10, 578), fill=120)
    hi.putalpha(m.filter(ImageFilter.GaussianBlur(8)))
    im.alpha_composite(hi)
    for s in (-1, 1):
        soft(im, cx + s * 70, 460, 42, (236, 120, 104), 110)
    d = ImageDraw.Draw(im)
    ink = (66, 36, 34, 255)
    for s in (-1, 1):
        lid = [(cx + s * 54 + u * 36, 404 + (1 - u * u) * 16) for u in (i / 10 - 1 for i in range(21))]
        for i in range(20):
            d.line(lid[i:i + 2], fill=ink, width=int(4 + 4 * (1 - abs(i - 10) / 10)))
        for u in (-0.75, -0.3, 0.2, 0.7):
            x, y = cx + s * 54 + u * 36, 406 + (1 - u * u) * 16
            d.line([(x, y), (x + u * 9 + s * 3, y + 14)], fill=ink, width=4)
        brow = smooth([(cx + s * 22, 352), (cx + s * 56, 336), (cx + s * 92, 356)])
        rope(d, brow, 8, 3, cols("#3a2a22", "#5a4032", "#7a5a44", "#94745a"))
    lip = [(cx + u * 27, 522 + 5 * (1 - u * u) - 2 * u * u) for u in (i / 8 - 1 for i in range(17))]
    d.polygon([(cx + u * 26, 522 - 8 * (1 - u * u) + 4 * math.exp(-(u * 5) ** 2)) for u in (i / 8 - 1 for i in range(17))] + lip[::-1], fill=(186, 98, 90, 255))
    d.polygon(lip + [(cx + u * 23, 524 + 14 * (1 - u * u)) for u in (1 - i / 8 for i in range(17))], fill=(214, 128, 112, 255))
    d.line(lip, fill=(110, 48, 50, 255), width=4)
    # Vòng rêu hoa trên trán, tóc mai
    for i in range(46):
        a = math.pi + math.pi * (i + 0.5) / 46
        x, y = cx + math.cos(a) * 122, 330 + math.sin(a) * 104
        for _ in range(5):
            leafy(d, x + r.uniform(-12, 12), y + r.uniform(-12, 12), r.uniform(24, 42), r.uniform(-3.1, 0.2), MOSS)
    for s in (-1, 1):
        for k in range(4):
            pts = smooth(wander(r, cx + s * (106 + k * 8), 330, math.pi / 2 + s * 0.1, 190 + k * 26, 0.12, 8, math.pi / 2))
            for p in pts[::5]:
                leafy(d, *p, r.uniform(22, 34), math.pi / 2 + r.uniform(-0.6, 0.6))
    for i, a in enumerate((-2.75, -2.3, -1.85, -1.4, -0.95, -0.4)):
        x, y = cx + math.cos(a) * 126, 330 + math.sin(a) * 108
        size = 24 + 8 * (i % 2)
        for k in range(6):
            leafy(d, x, y, size, k * math.tau / 6 + i, cols("#b4566a", "#ffc8b4", "#fff4e4"))
        d.ellipse((x - 7, y - 7, x + 7, y + 7), fill=(255, 210, 100, 255))
    return small(im)


def mr_eyes():
    """Mắt mở sáng hổ phách, đặt chồng lên `mr_head` (cùng khung 340×350)."""
    im = big(340, 350)
    cx = 340
    for s in (-1, 1):
        x, y = cx + s * 54, 412
        d = ImageDraw.Draw(im)
        eye = [(x + u * 39, y - 21 * (1 - u * u)) for u in (i / 10 - 1 for i in range(21))] + [(x + u * 39, y + 17 * (1 - u * u)) for u in (1 - i / 10 for i in range(21))]
        # Che đường mi nhắm bằng màu da rồi mới vẽ mắt
        d.ellipse((x - 48, y - 30, x + 48, y + 32), fill=(222, 198, 160, 255))
        d.polygon([(px + (px - x) * 0.08, py + (py - y) * 0.2) for px, py in eye], fill=(62, 34, 32, 255))
        d.polygon(eye, fill=(255, 190, 84, 255))
        d.ellipse((x - 17, y - 18, x + 17, y + 16), fill=(255, 240, 180, 255))
        d.ellipse((x - 7, y - 13, x + 7, y + 11), fill=(92, 40, 24, 255))
        d.ellipse((x - 10, y - 14, x - 2, y - 6), fill=(255, 255, 250, 255))
    a = im.getchannel("A").filter(ImageFilter.GaussianBlur(3))
    im.putalpha(ImageChops.darker(a, im.getchannel("A")))
    return small(im)


def mr_strand():
    """Một lọn tóc liễu, 70×330, gốc ở (35, 0)."""
    im = big(70, 330)
    d = ImageDraw.Draw(im)
    r = random.Random(61)
    pts = smooth([(70, 0), (78, 150), (62, 300), (76, 460), (68, 620)], 16)
    rope(d, pts, 9, 3, cols("#16301e", "#2c5a30", "#4f8f45", "#a6d86c"))
    for i in range(3, len(pts), 2):
        t = i / len(pts)
        for s in (-1, 1):
            leafy(d, *pts[i], (44 - 20 * t) * r.uniform(0.8, 1.1), math.pi / 2 + s * r.uniform(0.35, 0.75))
    return small(im)


def mr_box():
    """Hộp nhạc gỗ khảm, nắp mở, 150×150; đáy giữa ở (75, 146)."""
    im = big(150, 150)
    d = ImageDraw.Draw(im)
    gold = cols("#6a3c14", "#b87a28", "#f0bc58", "#fff0b4")
    lid = sculpt(shape(im.size, lambda q: q.polygon([(44, 40), (246, 24), (258, 142), (40, 150)], fill=255), 2), cols("#3a1c22", "#74343c", "#b05a54", "#e09a7c"), 71, (12, 3), 0.4, 0.8)
    im.alpha_composite(lid)
    d.rounded_rectangle((64, 56, 236, 136), 10, fill=(38, 22, 32, 255), outline=gold[2] + (255,), width=4)
    for i in range(7):
        a = -math.pi / 2 + (i - 3) * 0.42
        d.line([(150, 130), (150 + math.cos(a) * 62, 130 + math.sin(a) * 62)], fill=(236, 190, 110, 150), width=3)
    soft(im, 150, 140, 90, (255, 206, 120), 210)
    d = ImageDraw.Draw(im)
    # Trụ kim và lược thép
    d.rounded_rectangle((70, 140, 230, 182), 18, fill=gold[1] + (255,))
    d.rounded_rectangle((70, 143, 230, 160), 10, fill=gold[2] + (255,))
    r = random.Random(3)
    for _ in range(46):
        x, y = r.uniform(80, 222), r.uniform(144, 178)
        d.ellipse((x - 2, y - 2, x + 2, y + 2), fill=(255, 250, 214, 255))
    box = sculpt(shape(im.size, lambda q: q.rounded_rectangle((36, 176, 264, 288), 12, fill=255), 2), cols("#3a1c22", "#7a3a40", "#bc665c", "#eeb08c"), 72, (14, 3), 0.4, 0.9)
    im.alpha_composite(box)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((36, 176, 264, 288), 12, outline=gold[1] + (255,), width=6)
    d.rounded_rectangle((52, 192, 248, 274), 8, outline=gold[2] + (255,), width=3)
    for i in range(8):
        leafy(d, 150, 233, 30, i * math.tau / 8, gold)
    d.ellipse((140, 223, 160, 243), fill=(255, 246, 206, 255))
    for x in (76, 224):
        for i in range(4):
            leafy(d, x, 233, 17, i * math.tau / 4 + 0.78, gold)
    return small(im)


# ---------- bùa ----------
def sym_spore(L, c, k, m, l, d):
    k *= 66
    for i, (dx, dy, s) in enumerate(((0, 0, 0.34), (-0.36, 0.2, 0.18), (0.36, 0.16, 0.2), (-0.2, -0.36, 0.15), (0.28, -0.32, 0.13), (0.02, 0.42, 0.13))):
        L.dot(c + dx * k, c + dy * k, s * k, s * k, d)
        L.dot(c + dx * k, c + dy * k, s * k * 0.82, s * k * 0.82, m)
        L.dot(c + dx * k - s * k * 0.25, c + dy * k - s * k * 0.28, s * k * 0.36, s * k * 0.36, l)
        for q in range(7):
            a = q * math.tau / 7 + i
            L.dot(c + dx * k + math.cos(a) * s * k * 1.22, c + dy * k + math.sin(a) * s * k * 1.22, k * 0.025, k * 0.025, l)


def sym_wick(L, c, k, m, l, d):
    k *= 72
    L.line([(c + math.sin(i / 3) * k * 0.1, c + k * (0.62 - i * 0.07)) for i in range(13)], d, k * 0.2)
    L.line([(c + math.sin(i / 3) * k * 0.1, c + k * (0.62 - i * 0.07)) for i in range(13)], m, k * 0.12)
    for q, col in ((1, d), (0.82, m), (0.48, l)):
        L.poly([(c + math.sin(t * math.pi) * (0.3 if s else -0.3) * k * q * (1 - t * 0.35), c + k * (0.1 - t * 0.86 * q)) for s, r in ((1, range(11)), (0, range(10, -1, -1))) for t in (i / 10 for i in r)], col)


def sym_musicbox(L, c, k, m, l, d):
    k *= 78
    L.poly([(c - k * 0.5, c + k * 0.05), (c + k * 0.5, c + k * 0.05), (c + k * 0.44, c + k * 0.55), (c - k * 0.44, c + k * 0.55)], d)
    L.poly([(c - k * 0.42, c + k * 0.12), (c + k * 0.42, c + k * 0.12), (c + k * 0.37, c + k * 0.48), (c - k * 0.37, c + k * 0.48)], m)
    L.dot(c, c + k * 0.3, k * 0.1, k * 0.1, l)
    for x, y in ((-0.2, -0.12), (0.24, -0.26)):
        L.line([(c + (x + 0.09) * k, c + y * k), (c + (x + 0.09) * k, c + (y - 0.42) * k), (c + (x + 0.24) * k, c + (y - 0.32) * k)], d, k * 0.11)
        L.line([(c + (x + 0.09) * k, c + y * k), (c + (x + 0.09) * k, c + (y - 0.42) * k), (c + (x + 0.24) * k, c + (y - 0.32) * k)], l, k * 0.06)
        L.dot(c + x * k, c + y * k, k * 0.13, k * 0.1, d)
        L.dot(c + x * k, c + y * k, k * 0.1, k * 0.07, l)


BACK = {"bg_moss_far": far, "bg_moss_mid": middle, "bg_moss_near": near}
LIT = {"moss_crook": crook, "root_spike": root_spike, "mr_trunk": mr_trunk, "mr_base": mr_base,
       "mr_torso": mr_torso, "mr_arm": mr_arm, "mr_head": mr_head, "mr_strand": mr_strand, "mr_box": mr_box}
PLAIN = {"moss_lantern_off": lambda: lantern(False), "moss_lantern_on": lambda: lantern(True),
         "vine_bud": lambda: bud(False), "vine_bud_open": lambda: bud(True), "mr_eyes": mr_eyes}
CHARMS = {"charm_spore": (sym_spore, "#9fd86a"), "charm_wick": (sym_wick, "#ff9a4a"), "charm_musicbox": (sym_musicbox, "#e08a9a")}
ALL = {**BACK, **LIT, **PLAIN, **{n: (lambda n=n: medal(*CHARMS[n], 880)) for n in CHARMS}}


def save(im, rel, quality):
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, "WEBP", quality=quality, method=6, exact=False)


def job(args):
    name, preview = args
    im = ALL[name]()
    if preview:
        return name, im
    if name in BACK:
        save(im, f"backgrounds/moss/{name}_albedo.webp", 74)
    elif name in CHARMS:
        save(im, f"ui/{name}.webp", 90)
    elif name in PLAIN:
        save(im, f"sprites/moss/{name}.webp", 88)
    else:
        im = im.crop((0, 0, im.width // 2 * 2, im.height // 2 * 2))
        save(im, f"sprites/moss/{name}_albedo.webp", 80)
        save(F.normal_from(im).resize((im.width // 2, im.height // 2)), f"sprites/moss/{name}_normal.webp", 66)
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
        sheet = Image.new("RGB", (W, y + row), (64, 104, 106))
        for im, px, py in spots:
            sheet.paste(im, (px, py), im if im.mode == "RGBA" else None)
        sheet.save(sys.argv[sys.argv.index("--preview") + 1], quality=88)


if __name__ == "__main__":
    main()
