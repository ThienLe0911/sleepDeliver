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


# ---------- Mẹ Rễ ----------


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
LIT = {"moss_crook": crook}
PLAIN = {"moss_lantern_off": lambda: lantern(False), "moss_lantern_on": lambda: lantern(True)}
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
