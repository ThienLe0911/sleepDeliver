#!/usr/bin/env python3
"""Dựng sprite quái Khu 2 (F30): Nấm Ngáp, Hươu Gỗ Mục, Đom Đóm Ăn Sáng. Vẽ hoàn toàn bằng mã.

Mỗi con là vài mảnh tạc sẵn (`sculpt`) cộng chân tay cành cây, dựng tư thế theo thời gian như
tools/make_wood_spirit.py. Ghi sheet albedo + normal và mục `sheets`, `actors` của sprite_actors.json.

Cách dùng: python3 tools/make_moss_creatures.py [--preview <file.jpg>] [tên con …]   (cần Pillow, NumPy)
"""
import json
import math
import os
import random
import sys
from functools import lru_cache
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import make_wood_spirit as W  # noqa: E402
from make_forest_art import noise, rgb  # noqa: E402

REL = "assets/sprites/moss"
ZONE = "zone_lantern_moss"
TAU = math.tau
ease = W.ease
PART = 3  # mảnh tạc to gấp ba cỡ trong game
RES = 0.74  # cỡ xuất so với cỡ trong game: máy quay đứng xa nên không cần hơn, sheet nhẹ gần một nửa


# ---------- tạc khối ----------
def sculpt(mask, cols, seed, grain=(5, 5), rough=0.5, puff=1.0, light=(-0.5, -0.72)):
    """Mặt nạ phẳng → khối tròn có vân: dựng độ cao, chiếu sáng từ trên trái rồi tra dải màu."""
    w, h = mask.size
    m = np.asarray(mask).astype(np.float32) / 255
    ht = np.zeros_like(m)
    for r, k in ((w / 60, 0.5), (w / 18, 1.2), (w / 7, 2.4)):
        ht += np.asarray(mask.filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255 * k * w / 42 * puff
    rng = np.random.default_rng(seed)
    gx, gy = grain
    n = Image.fromarray(noise(max(8, w // gx), max(8, h // gy), 8, rng, 4)).resize((w, h), Image.BICUBIC)
    n = np.asarray(n) - 0.5
    ht += n * rough * w / 40
    dy, dx = np.gradient(ht)
    ln = np.sqrt(dx * dx + dy * dy + 0.16)
    lit = (dx * light[0] * -1 + dy * light[1] * -1) / ln
    lit = 0.5 + 0.46 * lit + n * 0.22
    lit = lit.clip(0, 1)
    stops = np.linspace(0, 1, len(cols))
    img = np.stack([np.interp(lit, stops, [c[i] for c in cols]) for i in range(3)] + [m * 255], -1)
    return Image.fromarray(img.clip(0, 255).astype(np.uint8), "RGBA")


def shape(size, fn, blur=1.2):
    m = Image.new("L", size, 0)
    fn(ImageDraw.Draw(m))
    return m.filter(ImageFilter.GaussianBlur(blur))


def curve(pts, n=10):
    """Đường Catmull-Rom khép kín qua các điểm."""
    out = []
    k = len(pts)
    for i in range(k):
        a, b, c, d = pts[i - 1], pts[i], pts[(i + 1) % k], pts[(i + 2) % k]
        for j in range(n):
            t = j / n
            out.append(tuple(0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in (0, 1)))
    return out


def tufts(im, zone, count, size, cols, seed, down=False):
    """Rêu mọc trong vùng `zone(x, y)`: lá nhỏ chồng nhau, chóp sáng."""
    r = random.Random(seed)
    d = ImageDraw.Draw(im)
    a = im.getchannel("A")
    done = 0
    for _ in range(count * 12):
        x, y = r.uniform(0, im.width - 1), r.uniform(0, im.height - 1)
        if not zone(x, y) or a.getpixel((int(x), int(y))) < 200:
            continue
        ang = r.uniform(0.5, 2.6) if down else r.uniform(-2.9, -0.2)
        s = size * r.uniform(0.6, 1.3)
        t = r.random()
        col = tuple(int(p + (q - p) * t) for p, q in zip(cols[0], cols[-1]))
        tip = (x + math.cos(ang) * s, y + math.sin(ang) * s)
        nx, ny = -math.sin(ang) * s * 0.22, math.cos(ang) * s * 0.22
        mx, my = x + math.cos(ang) * s * 0.4, y + math.sin(ang) * s * 0.4
        d.polygon([(x, y), (mx + nx, my + ny), tip, (mx - nx, my - ny)], fill=col + (255,))
        done += 1
        if done >= count:
            break
    return im


def cols(*hexes):
    return tuple(rgb(h) for h in hexes)


def canvas(size):
    return Image.new("RGBA", size, (0, 0, 0, 0))


def frame_canvas():
    return canvas((W.CW * W.SS, W.CH * W.SS))


def put(cv, part, at, rot=0, sx=1.0, sy=1.0, shade=1.0):
    im, pivot = part
    W.place(cv, im, pivot, at, 1 / PART, rot, sx, sy, shade)


def finish(cv):
    return W.rim(cv).resize((round(W.CW * RES), round(W.CH * RES)), Image.LANCZOS)


MOSS = cols("#234a2c", "#4f8f45", "#a6d86c")

# ---------- Nấm Ngáp ----------
CAP = cols("#2c1836", "#5d2f5c", "#a34f74", "#e08a8c", "#ffd2b0")
FLESH = cols("#5a4a4c", "#a08a78", "#dcc8a4", "#fff2d4")


@lru_cache(None)
def yawn_parts():
    w, h = 660, 400
    dome = [(20, 285), (60, 170), (170, 66), (330, 26), (490, 66), (600, 170), (640, 285), (560, 330), (330, 350), (100, 330)]
    cap = sculpt(shape((w, h), lambda d: d.polygon(curve(dome), fill=255)), CAP, 3, (6, 9), 0.4, 1.5)
    # Đốm nấm: đĩa sáng nhô lên, ép dẹt theo độ cong của mũ.
    r = random.Random(5)
    for x, y, s in ((210, 130, 44), (345, 88, 52), (478, 142, 40), (128, 222, 30), (288, 214, 36), (420, 240, 30), (556, 226, 28), (404, 50, 18), (250, 62, 16)):
        k = 1 - abs(x - 330) / 620
        spot = sculpt(shape((s * 3, s * 3), lambda d, s=s, k=k: d.ellipse((s * 1.5 - s * k, s * 1.5 - s * 0.72, s * 1.5 + s * k, s * 1.5 + s * 0.72), fill=255), 1.6), cols("#a8685e", "#f0c49a", "#fff6dc"), r.randint(0, 99), (5, 5), 0.3, 1.4)
        cap.alpha_composite(spot.rotate(-(x - 330) * 0.09, Image.BICUBIC), (int(x - s * 1.5), int(y - s * 1.5)))
    tufts(cap, lambda x, y: y < 60 + abs(x - 330) * 0.5 and x < 360, 130, 24, MOSS, 8)
    # Phiến nấm dưới mũ.
    gills = canvas((w, 120))
    d = ImageDraw.Draw(gills)
    d.ellipse((60, -40, 600, 100), fill=(74, 44, 66, 255))
    for i in range(43):
        u = i / 21 - 1
        d.line([(330 + u * 90, -6), (330 + u * 262, 28 + 62 * math.sqrt(max(0, 1 - u * u)))], fill=(188, 132, 128, 255) if i % 2 else (120, 78, 92, 255), width=5)
    gills.putalpha(ImageChops.multiply(gills.getchannel("A"), shape((w, 120), lambda d: d.ellipse((62, -40, 598, 100), fill=255), 1.5)))
    body = [(150, 10), (260, 6), (330, 60), (368, 190), (372, 300), (320, 366), (200, 380), (80, 366), (28, 300), (32, 190), (70, 60)]
    stem = sculpt(shape((400, 400), lambda d: d.polygon(curve(body), fill=255)), FLESH, 11, (7, 4), 0.35, 1.4)
    tufts(stem, lambda x, y: y > 330, 90, 26, MOSS, 9)
    return {"cap": (cap, (330, 300)), "gills": (gills, (330, 20)), "stem": (stem, (200, 372))}


YAWN = dict(sq=0, mouth=0, tilt=0, cap=0, eye=0, x=0, drop=0, arm=0)


def yawn_draw(q):
    q = {**YAWN, **q}
    p = yawn_parts()
    cv = frame_canvas()
    sx, sy = 1 + q["sq"] * 0.5, 1 - q["sq"]
    x, top = q["x"], -112 * sy
    lean = q["tilt"]
    d = ImageDraw.Draw(cv)
    for s in (-1, 1):
        W.twig(d, W.bez((x + s * 30, -8), (x + s * 48, -14), (x + s * 58, 0)), 13, 5, W.BARK_BACK)
    put(cv, p["stem"], (x, 0), lean * 0.4, sx, sy)
    head = (x + lean * 1.1, top + 18 + q["drop"])
    put(cv, p["gills"], (head[0], head[1] - 6), lean + q["cap"], sx, 1 + q["mouth"] * 0.2)
    put(cv, p["cap"], (head[0], head[1] - 2), lean + q["cap"], sx * (1 + q["mouth"] * 0.05), 1 + q["mouth"] * 0.06 - q["sq"] * 0.4)
    # Mặt ngái ngủ: mắt nhắm cong, má hồng, miệng mở thành hang tối có lưỡi.
    fx, fy = x + 8 + lean * 0.5, -58 * sy
    d = ImageDraw.Draw(cv)
    for s in (-1, 1):
        W.add_glow(cv, fx + s * 34, fy + 14, 13, (255, 120, 120), 0.5)
    d = ImageDraw.Draw(cv)
    m = q["mouth"]
    for s in (-1, 1):
        ex, ey = fx + s * 23, fy - 5 - m * 9
        k = 4.5 * (1 - 1.8 * m) if q["eye"] < 0.5 else 0
        if q["eye"] >= 0.5:
            X, Y = W.P(ex, ey)
            r = 6 * W.SS
            d.ellipse((X - r, Y - r, X + r, Y + r), fill=(38, 22, 34, 255))
            d.ellipse((X - r * 0.1, Y - r * 0.75, X + r * 0.6, Y - r * 0.05), fill=(255, 244, 222, 255))
        else:
            pts = [W.P(ex + u * 10, ey + (1 - u * u) * k) for u in (i / 6 - 1 for i in range(13))]
            d.line(pts, fill=(52, 28, 40, 255), width=8, joint="curve")
            for u in (-0.7, 0, 0.7):
                a, b = W.P(ex + u * 10, ey + (1 - u * u) * k), W.P(ex + u * 14, ey + (1 - u * u) * k + 5)
                d.line([a, b], fill=(52, 28, 40, 255), width=5)
    X, Y = W.P(fx, fy + 17 + m * 5)
    rx, ry = (6 + 15 * m) * W.SS, (2 + 21 * m) * W.SS
    d.ellipse((X - rx - 4, Y - ry - 4, X + rx + 4, Y + ry + 4), fill=(120, 66, 70, 255))
    d.ellipse((X - rx, Y - ry, X + rx, Y + ry), fill=(46, 14, 34, 255))
    if m > 0.2:
        d.ellipse((X - rx * 0.7, Y + ry * 0.15, X + rx * 0.7, Y + ry * 1.0), fill=(212, 92, 104, 255))
        W.add_glow(cv, fx, fy + 14 + m * 5, 24 * m, (196, 255, 150), 0.65 * m)
    for s in (-1, 1):
        a = q["arm"]
        d = ImageDraw.Draw(cv)
        hand = (x + s * (60 + a * 8), -38 - a * 52)
        W.twig(d, W.bez((x + s * 48, -44), (x + s * 66, -34 - a * 10), hand), 13, 10, FLESH[:3])
    return finish(cv)


def yawn_nod(t):
    b = math.sin(TAU * t)
    dip = max(0, math.sin(TAU * t * 0.5)) ** 3
    return yawn_draw(dict(sq=b * 0.025, tilt=math.sin(TAU * t) * 2.5, drop=dip * 5, cap=b * 1.6, mouth=0.05 + 0.05 * b))


def yawn_inhale(t):
    k = ease(t)
    return yawn_draw(dict(sq=-0.12 * k, mouth=0.55 * k, tilt=-7 * k, cap=-4 * k, arm=k * 0.6, x=math.sin(t * 40) * 0.8 * k))


def yawn_yawn(t):
    a = ease(min(1, t / 0.14))
    back = ease((t - 0.78) / 0.22) if t > 0.78 else 0
    k = a * (1 - back)
    w = math.sin(t * TAU * 5) * 0.5 * k
    return yawn_draw(dict(sq=0.1 * k - 0.12 * (1 - a), mouth=0.1 + 0.9 * k + w * 0.06, tilt=6 * k - 7 * (1 - a) + w, cap=5 * k, arm=1 * k, drop=-6 * k))


def yawn_hurt(t):
    k = math.sin(math.pi * (0.3 + 0.7 * t))
    return yawn_draw(dict(sq=0.16 * k, tilt=-11 * k, cap=-8 * k, eye=1, mouth=0.28 * k, arm=0.8 * k, x=-6 * k))


def yawn_death(t):
    k = ease(t)
    b = math.sin(t * TAU * 1.5) * (1 - t)
    return yawn_draw(dict(sq=0.26 * k + b * 0.05, tilt=9 * k + b * 6, drop=26 * k, cap=7 * k, mouth=0.35 * math.sin(math.pi * min(1, t * 1.6)) ** 2))


# ---------- Hươu Gỗ Mục ----------
ROT = cols("#241a18", "#4a372c", "#7d6148", "#b99a70", "#e6d3a4")


@lru_cache(None)
def stag_parts():
    def wood(size, pts, seed, puff=1.5):
        return sculpt(shape(size, lambda d: d.polygon(curve(pts), fill=255)), ROT, seed, (16, 3), 0.8, puff)

    torso = wood((560, 330), [(30, 150), (70, 78), (160, 58), (270, 84), (370, 62), (460, 40), (530, 96), (536, 190), (480, 282), (400, 300), (310, 262), (210, 214), (130, 236), (62, 226)], 21)
    # Hốc mục trên sườn: tối, có nấm sáng mọc trong.
    d = ImageDraw.Draw(torso)
    d.ellipse((252, 126, 346, 200), fill=(150, 116, 78, 255))
    d.ellipse((256, 132, 344, 200), fill=(40, 24, 24, 255))
    d.ellipse((264, 140, 338, 196), fill=(16, 11, 18, 255))
    tufts(torso, lambda x, y: y < 62 + 16 * math.sin(x / 40) + abs(x - 280) * 0.13, 240, 34, MOSS, 22)
    tufts(torso, lambda x, y: 90 < y < 150 and x < 130, 60, 26, MOSS, 23, True)
    for x, y, s in ((280, 186, 24), (302, 192, 34), (324, 184, 20)):
        X = ImageDraw.Draw(torso)
        X.polygon([(x - s * 0.12, y), (x - s * 0.08, y - s * 0.7), (x + s * 0.08, y - s * 0.7), (x + s * 0.12, y)], fill=(210, 236, 214, 255))
        X.pieslice((x - s * 0.55, y - s * 1.25, x + s * 0.55, y - s * 0.25), 180, 360, fill=(104, 226, 206, 255))
        X.pieslice((x - s * 0.4, y - s * 1.2, x + s * 0.2, y - s * 0.5), 180, 360, fill=(196, 255, 240, 255))
    neck = wood((230, 330), [(24, 296), (40, 170), (96, 60), (160, 22), (204, 60), (196, 150), (206, 250), (180, 312), (90, 322)], 24)
    tufts(neck, lambda x, y: x > 120 and y > 120, 110, 36, MOSS, 25, True)
    thigh = wood((190, 230), [(20, 70), (70, 14), (140, 20), (176, 80), (150, 160), (110, 222), (76, 214), (50, 150)], 27, 1.8)
    head = wood((330, 230), [(30, 96), (70, 40), (140, 30), (210, 66), (290, 104), (312, 140), (296, 172), (220, 178), (140, 176), (70, 168), (32, 136)], 26, 1.7)
    d = ImageDraw.Draw(head)
    d.ellipse((276, 116, 306, 136), fill=(22, 14, 18, 255))
    d.line([(226, 166), (268, 160), (300, 162)], fill=(28, 18, 20, 255), width=6)
    # Sừng là cành khô thật: phân nhánh, còn vài lá và đốm nấm.
    horn = canvas((420, 420))
    d = ImageDraw.Draw(horn)
    r = random.Random(31)

    def grow(x, y, a, ln, wd, depth):
        pts = [(x, y)]
        for i in range(9):
            a += r.uniform(-0.1, 0.1) - 0.035
            x, y = x + math.cos(a) * ln / 9, y + math.sin(a) * ln / 9
            pts.append((x, y))
        for col, k, off in ((ROT[0], 1, 0), (ROT[2], 0.7, 0.14), (ROT[4], 0.25, 0.26)):
            for i in range(40):
                u = i / 39 * 9
                j = min(8, int(u))
                px = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * (u - j)
                py = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * (u - j)
                q = wd * (1 - u / 9 * 0.72) / 2
                d.ellipse((px - q * k - q * off, py - q * k - q * off, px + q * k - q * off, py + q * k - q * off), fill=col + (255,))
        if depth:
            for at, da in ((3, -0.95), (6, 0.7)):
                grow(*pts[at], a + da + r.uniform(-0.15, 0.15), ln * 0.56, wd * 0.6, depth - 1)
        else:
            for _ in range(2):
                b = a + r.uniform(-1.2, 1.2)
                s = r.uniform(18, 30)
                c = MOSS[r.randint(1, 2)]
                d.polygon([(x, y), (x + math.cos(b - 0.4) * s * 0.6, y + math.sin(b - 0.4) * s * 0.6), (x + math.cos(b) * s, y + math.sin(b) * s), (x + math.cos(b + 0.4) * s * 0.6, y + math.sin(b + 0.4) * s * 0.6)], fill=c + (255,))

    grow(150, 400, -1.75, 330, 32, 2)
    return {"torso": (torso, (280, 160)), "neck": (neck, (110, 280)), "head": (head, (84, 110)), "horn": (horn, (150, 396)), "thigh": (thigh, (98, 70))}


STAG = dict(x=0, y=0, pitch=0, neck=0, head=0, feet=((-66, 0), (-46, 0), (46, 0), (66, 0)), jaw=0, eye=1.0, hot=0, ear=0, legs=1)
HIP = ((-52, -6), (-46, -4), (56, -2), (62, -4))


def stag_draw(q):
    q = {**STAG, **q}
    p = stag_parts()
    cv = frame_canvas()
    th = math.radians(q["pitch"])
    c, s = math.cos(th), math.sin(th)

    def rel(x, y):
        return q["x"] + x * c - y * s, -112 + q["y"] + x * s + y * c

    d = ImageDraw.Draw(cv)

    def leg(i, tone):
        a, f = rel(*HIP[i]), q["feet"][i]
        a = (a[0], a[1] + 14)
        rear = i < 2
        k = W.limb(a, (f[0], f[1] - 3), 50, 52, 1 if rear else -1)
        # Đùi to dần xuống cổ chân, có mắt gối và móng.
        W.twig(d, W.bez(a, ((a[0] + k[0]) / 2 + (-5 if rear else 3), (a[1] + k[1]) / 2), k), 22 if rear else 18, 11, tone)
        if tone is near:
            put(cv, p["thigh"], (a[0], a[1] - 4), math.degrees(math.atan2(a[0] - k[0], k[1] - a[1])) + q["pitch"], 0.95 if rear else 0.8, 0.92 if rear else 0.8)
        W.twig(d, W.bez(k, ((k[0] + f[0]) / 2 + (4 if rear else -2), (k[1] + f[1]) / 2), (f[0], f[1] - 5)), 11.5, 7.5, tone)
        W.twig(d, [(f[0] - 1, f[1] - 7), (f[0] + 5, f[1] - 3)], 9, 8, W.BARK_BACK)
        W.leaf(d, k[0], k[1], 13, 2.0, MOSS)

    far = tuple(tuple(int(v * 0.62) for v in ROT[i]) for i in (0, 1, 2))
    near = (ROT[0], ROT[2], ROT[4])
    head_at = rel(78 + math.sin(math.radians(q["neck"])) * 0, -14)
    nr = q["neck"] + q["pitch"]
    a = math.radians(nr)
    tip = (head_at[0] + 26 * math.cos(a) + 82 * math.sin(a), head_at[1] - 82 * math.cos(a) + 26 * math.sin(a))
    hr = q["head"] + nr * 0.4
    ha = math.radians(hr)

    def on(x, y):
        return tip[0] + x * math.cos(ha) - y * math.sin(ha), tip[1] + x * math.sin(ha) + y * math.cos(ha)

    leg(0, far)
    leg(2, far)
    put(cv, p["horn"], on(8, -20), hr + 14, shade=0.6)
    put(cv, p["torso"], rel(0, 0), q["pitch"])
    d = ImageDraw.Draw(cv)
    tail = rel(-82, -18)
    for i in range(5):
        W.leaf(d, tail[0], tail[1], 24 - i * 2, 2.2 + i * 0.22 + q["ear"] * 0.02, MOSS)
    put(cv, p["neck"], head_at, nr)
    leg(1, near)
    leg(3, near)
    d = ImageDraw.Draw(cv)
    W.leaf(d, *on(-6, -20), 30, math.radians(hr) - 2.7 + q["ear"] * 0.03, (ROT[0], ROT[2], ROT[3]))
    put(cv, p["head"], tip, hr)
    put(cv, p["horn"], on(2, -18), hr)
    ex, ey = on(20, -12)
    if q["eye"] > 0.1:
        col = (255, 110, 60) if q["hot"] > 0.5 else (255, 206, 96)
        W.add_glow(cv, ex, ey, 10 + 5 * q["hot"], col, 0.7 * q["eye"])
        d = ImageDraw.Draw(cv)
        X, Y = W.P(ex, ey)
        r = 4.6 * W.SS
        d.ellipse((X - r, Y - r * q["eye"], X + r, Y + r * q["eye"]), fill=(255, 238, 190, 255))
        d.ellipse((X - r * 0.1, Y - r * 0.5 * q["eye"], X + r * 0.6, Y + r * 0.5 * q["eye"]), fill=(60, 24, 20, 255))
    else:
        d = ImageDraw.Draw(cv)
        d.line([W.P(ex - 6, ey - 1), W.P(ex, ey + 2), W.P(ex + 6, ey)], fill=(24, 14, 14, 255), width=6, joint="curve")
    if q["jaw"] > 0:
        for i in range(3):
            W.add_glow(cv, *on(66 + i * 13 * q["jaw"], 14 + i * 3), 9 + i * 5, (214, 236, 214), 0.34 * q["jaw"] * (1 - i * 0.25))
    return finish(cv)


def gait(t, reach, lift, order, duty=0.6):
    feet = []
    for i, base in enumerate((-60, -44, 48, 66)):
        u = (t + order[i]) % 1
        if u < duty:
            feet.append((base + reach * (1 - 2 * u / duty), 0))
        else:
            k = (u - duty) / (1 - duty)
            feet.append((base + reach * (2 * ease(k) - 1), -math.sin(math.pi * k) * lift))
    return tuple(feet)


def stag_walk(t):
    b = math.sin(TAU * t * 2)
    return stag_draw(dict(feet=gait(t, 17, 13, (0, 0.5, 0.75, 0.25)), y=b * 1.6, neck=34 + math.sin(TAU * t) * 5, head=24 + b * 2, ear=b * 6, eye=0.75))


def stag_paw(t):
    dip = ease(min(1, t / 0.25))
    u = (t * 3) % 1
    foot = (66 + 20 * math.sin(TAU * u), -20 * max(0, math.cos(TAU * u)))
    back = ease((t - 0.8) / 0.2) if t > 0.8 else 0
    return stag_draw(dict(feet=((-74, 0), (-54, 0), (44, 0), foot), y=8 * dip + 5 * back, x=-8 * dip - 10 * back, pitch=5 * dip, neck=52 * dip, head=18 * dip, hot=1, ear=14 * dip, jaw=0.5 + 0.5 * math.sin(TAU * t * 2)))


def stag_charge(t):
    b = math.sin(TAU * t)
    return stag_draw(dict(feet=gait(t, 46, 30, (0.0, 0.12, 0.55, 0.67), 0.42), y=-4 + b * 7, pitch=4 + math.cos(TAU * t) * 5, neck=60 + b * 3, head=14, hot=1, ear=24, x=4))


def stag_pant(t):
    b = math.sin(TAU * t)
    return stag_draw(dict(y=9 + b * 3, pitch=3 + b, neck=44 + b * 5, head=26 + b * 3, jaw=0.5 + 0.5 * b, eye=0.5, ear=-10 - b * 4))


def stag_hurt(t):
    k = math.sin(math.pi * (0.3 + 0.7 * t))
    return stag_draw(dict(x=-10 * k, pitch=-6 * k, neck=-6 * k, head=-16 * k, eye=0.3, ear=-20 * k))


def stag_death(t):
    k = ease(t / 0.75)
    f = ease((t - 0.2) / 0.8) if t > 0.2 else 0
    feet = ((-78 + 10 * f, 0), (-40 - 24 * f, 0), (40 + 34 * f, 0), (70 + 20 * f, 0))
    return stag_draw(dict(feet=feet, y=62 * k, pitch=2 * math.sin(math.pi * t), neck=8 + 58 * f, head=16 + 14 * f, eye=max(0, 0.7 - t * 1.6), ear=-16 * f))


# ---------- Đom Đóm Ăn Sáng ----------
WING = cols("#3a2436", "#7a4a4e", "#c98a5c", "#f6d28a", "#fff2c4")
FUR = cols("#2a1c26", "#5c4142", "#a07a5c", "#e8cfa0")


@lru_cache(None)
def moth_parts():
    def wing(size, pts, seed, eye):
        w = sculpt(shape(size, lambda d: d.polygon(curve(pts), fill=255)), WING, seed, (3, 14), 0.5, 0.8)
        d = ImageDraw.Draw(w)
        x, y, r = eye
        for k, c in ((1, (58, 30, 48)), (0.74, (255, 196, 92)), (0.46, (40, 22, 44)), (0.2, (190, 255, 236))):
            d.ellipse((x - r * k, y - r * k, x + r * k, y + r * k), fill=c + (255,))
        # Diềm sẫm có chấm sáng dọc mép cánh.
        a = w.getchannel("A")
        edge = ImageChops.subtract(a, a.filter(ImageFilter.MinFilter(17)).filter(ImageFilter.GaussianBlur(3)))
        dark = Image.new("RGBA", size, (52, 28, 46, 0))
        dark.putalpha(edge.point(lambda v: int(v * 0.8)))
        w.alpha_composite(dark)
        return w

    up = wing((250, 220), [(12, 196), (30, 110), (110, 30), (220, 12), (238, 70), (196, 150), (110, 206)], 41, (164, 82, 28))
    low = wing((190, 190), [(12, 20), (90, 14), (172, 60), (160, 130), (118, 176), (70, 130), (26, 80)], 42, (112, 84, 20))
    body = sculpt(shape((120, 200), lambda d: d.polygon(curve([(60, 8), (96, 40), (98, 90), (84, 150), (60, 192), (36, 150), (22, 90), (24, 40)]), fill=255)), FUR, 43, (3, 8), 0.7, 1.4)
    tufts(body, lambda x, y: y < 96, 160, 24, (FUR[1], FUR[3]), 44, True)
    return {"up": (up, (14, 192)), "low": (low, (14, 22)), "body": (body, (60, 80))}


def moth_draw(flap, tilt=20, glow=1.0, y=0.0, fold=0.0, sleepy=False):
    p = moth_parts()
    cv = frame_canvas()
    c, s = math.cos(math.radians(tilt)), math.sin(math.radians(tilt))
    cy = -30 + y

    def at(x, yy):
        return x * c - yy * s, cy + x * s + yy * c

    # Cánh xa vẽ trước, ép ngang theo nhịp vỗ; hai cánh lệch nhịp một chút cho mềm.
    for side, shade in ((-1, 0.72), (1, 1.0)):
        w = side * (0.34 + 0.66 * abs(math.cos(flap))) * (1 - 0.45 * fold)
        up = -26 * math.sin(flap) - 40 * fold
        put(cv, p["low"], at(side * 4, 4), tilt * 0.6 + side * (18 + up * 0.7), w * 0.92, 0.95, shade)
        put(cv, p["up"], at(side * 5, -8), tilt * 0.6 + side * (up + 6), w, 1, shade)
    put(cv, p["body"], at(0, 0), tilt)
    bx, by = at(0, 22)
    W.add_glow(cv, bx, by, 30 * (0.7 + 0.3 * glow), (255, 180, 70), 0.75 * glow)
    W.add_glow(cv, bx, by, 13, (255, 246, 206), 0.95 * glow)
    d = ImageDraw.Draw(cv)
    for side in (-1, 1):
        X, Y = W.P(*at(side * 6, -23))
        r = 4.6 * W.SS
        if sleepy:
            d.line([(X - r, Y), (X, Y + r * 0.5), (X + r, Y)], fill=(26, 16, 26, 255), width=5, joint="curve")
        else:
            d.ellipse((X - r, Y - r, X + r, Y + r), fill=(24, 14, 30, 255))
            d.ellipse((X - r * 0.1, Y - r * 0.7, X + r * 0.6, Y), fill=(255, 250, 230, 255))
        tip, mid = at(side * (19 + 3 * math.sin(flap)), -50), at(side * 6, -44)
        pts = W.bez(at(side * 3, -27), mid, tip)
        W.twig(d, pts, 2.6, 1.4, FUR[:3])
        for i in range(4, 14, 2):
            W.twig(d, [pts[i], (pts[i][0] + side * 4, pts[i][1] + 3)], 1.6, 0.8, FUR[1:])
    return finish(cv)


def moth_fly(t):
    a = TAU * t
    return moth_draw(a, 16 + math.sin(a) * 3, 0.8 + 0.2 * math.cos(a), math.sin(a) * 4)


def moth_cling(t):
    a = TAU * t
    return moth_draw(math.sin(a) * 0.5, -14 + math.sin(a) * 2, 0.75 + 0.25 * math.sin(a * 2), 0, 0.55)


def moth_death(t):
    k = ease(t)
    return moth_draw(TAU * t * 2 * (1 - k * 0.6), 16 + 40 * k, 1 - 0.75 * k, 14 * k, 0.6 * k, True)


# tên: (cw, ch, ox, oy, {clip: (hàm, khung, lặp, giây)}, scale)
BEASTS = {
    "yawncap": (290, 250, 150, 228, {
        "nod": (yawn_nod, 16, True, 3.4), "inhale": (yawn_inhale, 10, False, 0.9), "yawn": (yawn_yawn, 18, False, 3.2),
        "hurt": (yawn_hurt, 7, False, 0.26), "death": (yawn_death, 16, False, 1.1)}, 1.0),
    "stag": (520, 430, 210, 400, {
        "walk": (stag_walk, 14, True, 1.5), "paw": (stag_paw, 14, False, 0.8), "charge": (stag_charge, 12, True, 0.42),
        "pant": (stag_pant, 12, True, 1.0), "hurt": (stag_hurt, 6, False, 0.26), "death": (stag_death, 13, False, 1.1)}, 0.86),
    "moth": (200, 180, 100, 130, {
        "fly": (moth_fly, 10, True, 0.3), "cling": (moth_cling, 10, True, 0.8), "death": (moth_death, 12, False, 1.1)}, 0.92),
}


def stage(beast):
    W.CW, W.CH, W.OX, W.OY = BEASTS[beast][:4]


def frame(args):
    beast, clip, i = args
    stage(beast)
    fn, n, loop, _ = BEASTS[beast][4][clip]
    return fn(i / n if loop else i / (n - 1))


def packed(args):
    beast, clip, frames = args
    W.CW, W.CH, W.OX, W.OY = (round(v * RES) for v in BEASTS[beast][:4])
    return W.pack(clip, frames, beast, REL, 72, 55)


def main():
    names = [b for b in BEASTS if b in sys.argv] or list(BEASTS)
    if "--preview" in sys.argv:
        per = 8
        jobs = [(b, c, round(k * (v[1] - 1) / (per - 1))) for b in names for c, v in BEASTS[b][4].items() for k in range(per)]
        with Pool(4) as pool:
            done = pool.map(frame, jobs, chunksize=2)
        cw, ch = max(f.width for f in done), max(f.height for f in done)
        sheet = Image.new("RGB", (per * cw, len(jobs) // per * ch), (44, 74, 78))
        for j, f in enumerate(done):
            sheet.paste(f, (j % per * cw, j // per * ch), f)
        k = min(1, 1900 / sheet.width)
        sheet.resize((int(sheet.width * k), int(sheet.height * k)), Image.LANCZOS).save(sys.argv[sys.argv.index("--preview") + 1], quality=90)
        return
    os.makedirs(os.path.join(W.ROOT, "public", REL), exist_ok=True)
    jobs = [(b, c, i) for b in names for c, v in BEASTS[b][4].items() for i in range(v[1])]
    with Pool(4) as pool:
        done = pool.map(frame, jobs, chunksize=2)
        groups, k = [], 0
        for b in names:
            for c, v in BEASTS[b][4].items():
                groups.append((b, c, done[k:k + v[1]]))
                k += v[1]
        packs = pool.map(packed, groups, chunksize=1)
    with open(W.DATA, encoding="utf-8") as f:
        data = json.load(f)
    for (b, c, _), s in zip(groups, packs):
        data["sheets"][f"{b}_{c}"] = {**s, "zone": ZONE}
    for b in names:
        data["actors"][b] = {"scale": round(BEASTS[b][5] / RES, 4), "facesLeft": False, "clips": {
            c: {"sheet": f"{b}_{c}", "from": 0, "count": n, "loop": loop, **({"fps": round(n / dur, 2)} if loop else {"durationS": dur})}
            for c, (_, n, loop, dur) in BEASTS[b][4].items()}}
    with open(W.DATA, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


if __name__ == "__main__":
    main()
