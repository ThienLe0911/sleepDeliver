#!/usr/bin/env python3
"""Vẽ nền Rừng Vĩnh Dạ kiểu tranh sương mù (F22). Tất định theo hạt giống, không cần mạng.

Cách dùng: python3 -I tools/make_forest_art.py [thư mục ra] [tên ảnh...]; không ghi tên thì vẽ hết.
Cần Pillow (có WebP) và numpy. Mọi lớp lặp được theo chiều ngang.
"""
import math
import os
import random
import sys
from functools import partial

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "assets")
SS = 2  # vẽ gấp đôi rồi thu nhỏ cho mịn


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(int(x + (y - x) * t) for x, y in zip(a, b))


def noise(w, h, cells, rng, octaves=4):
    """Nhiễu giá trị lặp ngang, 0..1."""
    out = np.zeros((h, w), np.float32)
    amp, total = 1.0, 0.0
    for o in range(octaves):
        cx = cells * 2**o
        cy = max(2, int(cx * h / w) + 1)
        g = rng.random((cy, cx)).astype(np.float32)
        g = np.concatenate([g, g[:, :1]], 1)
        im = Image.fromarray(g).resize((w + w // cx, h), Image.BICUBIC)
        out += np.asarray(im)[:, :w] * amp
        total += amp
        amp *= 0.5
    out /= total
    return np.clip((out - out.min()) / (out.max() - out.min()), 0, 1)


class Layer:
    """Một lớp nền lặp ngang; mọi hình vẽ được chép sang hai mép."""

    def __init__(self, w, h, seed):
        self.w, self.h = w * SS, h * SS
        self.out = (w, h)
        self.im = Image.new("RGBA", (self.w, self.h), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)
        self.r = random.Random(seed)
        self.np = np.random.default_rng(seed)

    def _wrap(self, pts):
        xs = [p[0] for p in pts]
        yield pts
        if min(xs) < 0:
            yield [(x + self.w, y) for x, y in pts]
        if max(xs) > self.w:
            yield [(x - self.w, y) for x, y in pts]

    def poly(self, pts, c, a=255):
        for q in self._wrap(pts):
            self.d.polygon(q, fill=(*c, a))

    def line(self, pts, c, width, a=255):
        for q in self._wrap(pts):
            self.d.line(q, fill=(*c, a), width=max(1, int(width)), joint="curve")

    def dot(self, x, y, rx, ry, c, a=255):
        for dx in (0, self.w, -self.w):
            if -rx < x + dx < self.w + rx:
                self.d.ellipse((x + dx - rx, y - ry, x + dx + rx, y + ry), fill=(*c, a))

    def leaf(self, x, y, size, ang, c, a=255):
        ca, sa = math.cos(ang), math.sin(ang)
        k = size * 0.32
        pts = [(size, 0), (size * 0.2, k), (-size * 0.8, k * 0.3), (-size * 0.8, -k * 0.3), (size * 0.2, -k)]
        self.poly([(x + px * ca - py * sa, y + px * sa + py * ca) for px, py in pts], c, a)

    def trunk_shape(self, x, base, top, width, lean=0.0):
        """Hình thân cây cổ thụ: loe gốc, mép gồ ghề. Trả mép trái, mép phải và trục."""
        r = self.r
        n = 26
        left, right, mid = [], [], []
        ph1, ph2 = r.random() * 9, r.random() * 9
        for i in range(n + 1):
            t = i / n
            y = base + (top - base) * t
            flare = 1 + 1.3 * math.exp(-t * 9)
            w = width * flare * (1 - 0.35 * t)
            cx = x + lean * t * (base - top) + math.sin(t * 5 + ph1) * width * 0.16
            wob = math.sin(t * 17 + ph2) * width * 0.05
            left.append((cx - w / 2 + wob, y))
            right.append((cx + w / 2 + wob * 0.6, y))
            mid.append((cx, y, w))
        return left, right, mid

    def trunk(self, shape, width, dark, light):
        """Tô thân: vỏ cây và viền sáng bên trái (trăng ở phía đó)."""
        r = self.r
        left, right, mid = shape
        n = len(mid) - 1
        self.poly(left + right[::-1], dark)
        for _ in range(int(width / 5) + 6):
            u = r.uniform(-0.46, 0.46)
            i0 = r.randrange(0, n - 6)
            ln = r.randrange(5, 14)
            seg = [(mid[i][0] + mid[i][2] * u + r.uniform(-2, 2), mid[i][1])
                   for i in range(i0, min(n, i0 + ln))]
            shade = mix(dark, light, max(0, 0.42 - u) * r.uniform(0.25, 0.75))
            self.line(seg, shade, width * r.uniform(0.02, 0.07), 200)
        self.line([(p[0] + width * 0.05, p[1]) for p in left], light, width * 0.06, 170)

    def branch(self, x, y, ang, length, width, c, depth, tips):
        r = self.r
        pts = [(x, y)]
        a = ang
        for _ in range(6):
            a += r.uniform(-0.22, 0.22)
            x += math.cos(a) * length / 6
            y += math.sin(a) * length / 6
            pts.append((x, y))
        n = len(pts)
        up, down = [], []
        for i, (px, py) in enumerate(pts):
            q, o = pts[min(n - 1, i + 1)], pts[max(0, i - 1)]
            t = math.atan2(q[1] - o[1], q[0] - o[0]) + math.pi / 2
            k = width * (1 - 0.72 * i / (n - 1)) / 2
            up.append((px + math.cos(t) * k, py + math.sin(t) * k))
            down.append((px - math.cos(t) * k, py - math.sin(t) * k))
        self.poly(up + down[::-1], c)
        self.dot(x, y, width * 0.14, width * 0.14, c)
        tips.append((x, y))
        if depth > 0:
            for _ in range(r.randint(2, 3)):
                p = pts[r.randint(2, 6)]
                self.branch(p[0], p[1], a + r.uniform(-0.9, 0.9), length * r.uniform(0.5, 0.75),
                            width * 0.55, c, depth - 1, tips)

    def foliage(self, x, y, rx, ry, dark, light, count, size):
        r = self.r
        self.dot(x, y, rx * 0.8, ry * 0.75, dark)
        for i in range(count):
            t = i / count
            a = r.random() * math.tau
            q = math.sqrt(r.random())
            px, py = x + math.cos(a) * rx * q, y + math.sin(a) * ry * q
            up = max(0.0, min(1.0, 0.5 - (py - y) / (ry * 2)))
            c = mix(dark, light, up * t * r.uniform(0.35, 1.0))
            self.leaf(px, py, size * r.uniform(0.6, 1.4), r.uniform(-0.5, 3.6), c)

    def vine(self, x, y, length, c, leafc, size):
        r = self.r
        sway = r.uniform(-0.12, 0.12) * length
        pts = [(x + math.sin(i / 12 * 2.4) * sway, y + length * i / 12) for i in range(13)]
        self.line(pts, c, size * 0.35)
        for p in pts[1:]:
            for _ in range(2):
                self.leaf(p[0], p[1], size * r.uniform(0.6, 1.1), r.uniform(0.4, 2.7), mix(c, leafc, r.random()))

    def grass(self, y, count, height, dark, light):
        r = self.r
        for _ in range(count):
            x = r.uniform(0, self.w)
            h = height * r.uniform(0.4, 1.2)
            b = r.uniform(-0.45, 0.45) * h
            w = h * 0.07 + 1
            self.poly([(x - w, y), (x + b, y - h), (x + w, y)], mix(dark, light, r.random() ** 1.5))

    def fern(self, x, y, size, dark, light):
        r = self.r
        for k in range(7):
            a = -math.pi / 2 + (k - 3) * 0.36 + r.uniform(-0.1, 0.1)
            px, py = x, y
            for i in range(10):
                a += (0.05 if k > 3 else -0.05 if k < 3 else 0)
                px += math.cos(a) * size / 10
                py += math.sin(a) * size / 10
                s = size * 0.17 * (1 - i / 11)
                c = mix(dark, light, i / 12 + r.uniform(0, 0.25))
                self.leaf(px, py, s, a + 1.1, c)
                self.leaf(px, py, s, a - 1.1, c)

    def mushroom(self, x, y, s, cap, glow):
        self.poly([(x - s * 0.13, y), (x - s * 0.08, y - s * 0.8), (x + s * 0.08, y - s * 0.8), (x + s * 0.13, y)],
                  mix(cap, (255, 255, 255), 0.45))
        n = 14
        pts = [(x + math.cos(math.pi + math.pi * i / n) * s * 0.55, y - s * 0.72 + math.sin(math.pi + math.pi * i / n) * s * 0.45)
               for i in range(n + 1)]
        for k in range(9):
            t = k / 8
            q = 1 - t * 0.72
            ox, oy = -s * 0.13 * t, -s * 0.17 * t
            self.poly([(x + (px - x) * q + ox, (y - s * 0.72) + (py - y + s * 0.72) * q + oy) for px, py in pts],
                      mix(mix(cap, (8, 40, 60), 0.55), mix(cap, (255, 255, 255), 0.55), t))
        for ang, rr in ((3.6, 0.3), (4.3, 0.36), (5.1, 0.28), (5.7, 0.36)):
            self.dot(x + math.cos(ang) * s * rr, y - s * 0.72 + math.sin(ang) * s * rr * 0.8, s * 0.045, s * 0.03, (235, 255, 250), 210)
        self.halo(x, y - s * 0.7, s * 1.5, glow, 70)

    def halo(self, x, y, rad, c, a):
        """Quầng sáng mềm, trộn lên trên."""
        rad = int(rad)
        yy, xx = np.mgrid[-rad:rad, -rad:rad]
        m = np.clip(1 - np.hypot(xx, yy) / rad, 0, 1) ** 2 * a
        g = Image.new("RGBA", (rad * 2, rad * 2), (*c, 0))
        g.putalpha(Image.fromarray(m.astype(np.uint8)))
        for dx in (0, self.w, -self.w):
            if -rad < x + dx < self.w + rad:
                self.im.alpha_composite(self._pad(g, int(x + dx - rad), int(y - rad)))

    def _pad(self, g, x, y):
        full = Image.new("RGBA", self.im.size, (0, 0, 0, 0))
        full.paste(g, (x, y))
        return full

    def fog(self, color, y0, y1, strength, bottom=0.0):
        """Nhuộm phần hình về màu sương dần theo chiều cao (chỉ chỗ đã vẽ)."""
        a = np.asarray(self.im).astype(np.float32).copy()
        ys = np.arange(self.h) / self.h
        t = np.clip((ys - y0) / (y1 - y0), 0, 1)
        n = noise(self.w, self.h, 5, self.np)
        k = (bottom + (strength - bottom) * t)[:, None] * (0.75 + 0.5 * n)
        k = np.clip(k, 0, 1)[..., None]
        warm = np.clip((ys - 0.45) / 0.55, 0, 1)[:, None, None] * 0.55
        tone = np.array(color, np.float32) * (1 - warm) + np.array(GOLD, np.float32) * warm
        a[..., :3] = a[..., :3] * (1 - k) + tone * k
        self.im = Image.fromarray(a.astype(np.uint8), "RGBA")
        self.d = ImageDraw.Draw(self.im)

    def paint(self, amount=14):
        """Chất cọ: nhiễu sáng tối kéo dài nhẹ trên phần đã vẽ."""
        a = np.asarray(self.im).astype(np.float32).copy()
        n = noise(self.w, self.h, 40, self.np, 3) - 0.5
        a[..., :3] = np.clip(a[..., :3] + n[..., None] * amount * 2, 0, 255)
        self.im = Image.fromarray(a.astype(np.uint8), "RGBA")
        self.d = ImageDraw.Draw(self.im)

    def done(self, blur=0.0):
        im = self.im
        if blur > 0:
            im = ImageChops.offset(im, 0, 0).filter(ImageFilter.GaussianBlur(blur * SS))
        return bleed(im.resize(self.out, Image.LANCZOS))


def bleed(im):
    """Lan màu ra vùng trong suốt để mép không viền đen khi phóng."""
    a = im.getchannel("A")
    base = im.convert("RGB")
    solid = a.point(lambda v: 255 if v > 6 else 0)
    acc = base.copy()
    for rad in (3, 9, 27):
        w = np.asarray(solid.filter(ImageFilter.GaussianBlur(rad))).astype(np.float32)[..., None] / 255
        black = Image.composite(base, Image.new("RGB", im.size), solid)
        b = np.asarray(black.filter(ImageFilter.GaussianBlur(rad))).astype(np.float32) / np.maximum(w, 0.02)
        fill = Image.fromarray(np.clip(b, 0, 255).astype(np.uint8))
        acc = Image.composite(acc, fill, solid) if rad == 3 else acc
    acc.putalpha(a)
    return acc


FOG = rgb("#5f9ea0")
GOLD = rgb("#f0cf8e")
RIM = rgb("#9fd8cf")


def sky():
    w, h = 1280, 720
    rng = np.random.default_rng(7)
    stops = [(0.0, "#0f1a38"), (0.35, "#1f4060"), (0.6, "#3f7f8c"), (0.8, "#a9b994"), (0.92, "#f3cf8a"), (1.0, "#e8a86a")]
    ys = np.linspace(0, 1, h)
    img = np.stack([np.interp(ys, [s[0] for s in stops], [rgb(s[1])[c] for s in stops]) for c in range(3)], -1)
    img = np.repeat(img[:, None, :], w, 1).astype(np.float32)
    n = noise(w, h, 4, rng, 5)
    n2 = noise(w, h * 4, 5, rng, 5)[::4]
    clouds = np.clip((n * 0.5 + n2 * 0.5 - 0.5) * 3.2, 0, 1) * np.clip(1.15 - np.abs(ys - 0.5) * 1.9, 0, 1)[:, None]
    tint = np.stack([np.interp(ys, [0, 0.6, 1], v) for v in ([70, 150, 255], [110, 180, 215], [150, 175, 160])], -1)[:, None, :]
    img = img * (1 - clouds[..., None] * 0.6) + tint * clouds[..., None] * 0.6
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).convert("RGBA")
    d = ImageDraw.Draw(im, "RGBA")
    r = random.Random(3)
    for _ in range(170):
        x, y = r.uniform(0, w), r.uniform(0, h * 0.45)
        s = r.uniform(0.4, 1.5)
        d.ellipse((x - s, y - s, x + s, y + s), fill=(230, 240, 255, r.randint(60, 210)))
    yy, xx = np.mgrid[0:h, 0:w]
    dist = np.hypot(xx - w * 0.68, yy - h * 0.24)
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    halo = np.clip(1 - dist / 330, 0, 1)[..., None] ** 2.4
    a += halo * np.array([95, 125, 130])
    disc = np.clip((62 - dist) / 1.6, 0, 1)[..., None]
    crater = 0.86 + 0.14 * noise(w, h, 14, rng, 3)[..., None]
    a = a * (1 - disc) + np.array([238, 240, 220]) * crater * disc
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))


def mountains():
    L = Layer(1280, 520, 11)
    for k, (col, base, amp) in enumerate([("#4f8794", 0.36, 0.20), ("#3b7080", 0.55, 0.17)]):
        ridge = noise(L.w, 8, 5 + k * 2, L.np, 6)[0]
        pts = [(x, L.h * (base - amp * (ridge[min(x, L.w - 1)] * 1.7 - 0.7))) for x in range(0, L.w + 1, 6)]
        L.d.polygon([(0, L.h)] + pts + [(L.w, L.h)], fill=(*rgb(col), 255))
        L.d.line(pts, fill=(*mix(rgb(col), GOLD, 0.45), 255), width=3)
    # Đền cổ trên đỉnh xa: đích đến của cả chuyến đi.
    cx, cy = L.w * 0.56, L.h * 0.47
    stone, lit = rgb("#2f6070"), mix(rgb("#2f6070"), GOLD, 0.6)
    for i, (dx, tw, th) in enumerate([(-150, 40, 150), (-85, 48, 230), (0, 70, 330), (90, 46, 250), (150, 36, 170)]):
        x = cx + dx
        L.poly([(x - tw / 2, cy + 120), (x - tw * 0.42, cy - th), (x + tw * 0.42, cy - th), (x + tw / 2, cy + 120)], stone)
        L.poly([(x - tw * 0.62, cy - th + 4), (x, cy - th - tw * 1.5), (x + tw * 0.62, cy - th + 4)], mix(stone, (10, 30, 50), 0.25))
        L.poly([(x + tw * 0.1, cy - th), (x + tw * 0.42, cy - th), (x + tw / 2, cy + 120), (x + tw * 0.1, cy + 120)], mix(stone, (10, 30, 50), 0.2))
        L.line([(x - tw * 0.5, cy - th + 26), (x + tw * 0.5, cy - th + 26)], lit, 2)
        L.line([(x - tw * 0.62, cy - th + 4), (x, cy - th - tw * 1.5)], lit, 4)
        for j in range(3):
            L.dot(x, cy - th + 40 + j * 52, 4, 9, GOLD, 230)
    L.poly([(cx - 520, L.h), (cx - 330, cy + 150), (cx - 215, cy + 110), (cx - 190, cy + 30), (cx + 190, cy + 30), (cx + 215, cy + 110), (cx + 340, cy + 160), (cx + 560, L.h)], stone)
    L.fog(FOG, 0.25, 1.0, 0.85, 0.1)
    return L.done(0.5)


def tree_row(w, h, seed, xs, dark, light, leaf_dark, leaf_light, width, fogk, extra=None, canopy=1.0):
    L = Layer(w, h, seed)
    r = L.r
    for x in xs:
        tw = width * r.uniform(0.7, 1.3) * SS
        x = x * SS
        shape = L.trunk_shape(x, L.h, -20, tw, r.uniform(-0.05, 0.05))
        mid = shape[2]
        tips = []
        for _ in range(4):
            p = mid[r.randint(12, 23)]
            side = r.choice((-1, 1))
            L.branch(p[0], p[1], -math.pi / 2 + side * r.uniform(0.7, 1.35), tw * r.uniform(2.0, 3.6), tw * 0.32, dark, 2, tips)
        L.trunk(shape, tw, dark, light)
        for tx, ty in tips:
            if ty < L.h * 0.62:
                L.foliage(tx, ty, tw * r.uniform(0.7, 1.2) * canopy, tw * r.uniform(0.35, 0.6) * canopy, leaf_dark, leaf_light, 46, tw * 0.13)
        for _ in range(3):
            tx, ty = r.choice(tips)
            L.vine(tx, ty, tw * r.uniform(1.2, 3.0), dark, leaf_light, tw * 0.07)
    if extra:
        extra(L)
    L.fog(FOG, 0.25, 1.0, *fogk)
    L.paint(10)
    return L.done()


def far_trees():
    r = random.Random(21)
    xs = [i * 1536 / 10 + r.uniform(-45, 45) for i in range(10)]
    return tree_row(1536, 760, 21, xs, rgb("#2f6470"), rgb("#6fb0ae"), rgb("#2d626c"), rgb("#79b8a8"), 26, (0.95, 0.35), canopy=1.5)


def ruins(L):
    """Cổng vòm đá cổ phủ rêu giữa rừng."""
    r = L.r
    for cx, s in ((L.w * 0.30, 1.0), (L.w * 0.80, 0.8)):
        cx, base = cx, L.h
        W, H, T = 330 * s * SS / 2, 620 * s * SS / 2, 74 * s * SS / 2
        dark, lit = rgb("#274a52"), rgb("#7fb0a4")
        for side in (-1, 1):
            y = base
            while y > base - H * 0.62:
                hgt = r.uniform(40, 62) * s * SS / 2
                x = cx + side * W / 2 + r.uniform(-4, 4)
                L.poly([(x - T / 2, y), (x - T / 2 + r.uniform(0, 5), y - hgt + 4), (x + T / 2 - r.uniform(0, 5), y - hgt + 4), (x + T / 2, y)], mix(dark, lit, r.uniform(0.05, 0.3)))
                L.line([(x - T / 2, y - hgt + 4), (x + T / 2, y - hgt + 4)], lit, 3, 150)
                y -= hgt
        n = 11
        for i in range(n):
            if s < 1 and i in (4, 5):
                continue  # vòm vỡ
            a0, a1 = math.pi + math.pi * i / n, math.pi + math.pi * (i + 0.92) / n
            cy = base - H * 0.62
            ro, ri = W / 2 + T / 2, W / 2 - T / 2
            L.poly([(cx + math.cos(a) * q, cy + math.sin(a) * q) for a, q in ((a0, ri), (a0, ro), (a1, ro), (a1, ri))], mix(dark, lit, r.uniform(0.05, 0.35)))
        for _ in range(9):
            a = math.pi + r.random() * math.pi
            L.vine(cx + math.cos(a) * W / 2, base - H * 0.62 + math.sin(a) * W / 2, r.uniform(80, 240) * s, dark, rgb("#6fae7c"), 12)


def mid_trees():
    xs = [70, 300, 700, 1080, 1430]
    return tree_row(1536, 900, 34, xs, rgb("#1c434c"), rgb("#6bb3a6"), rgb("#1b454a"), rgb("#6db287"), 62, (0.8, 0.08), extra=ruins, canopy=1.0)


def near_extra(L):
    r = L.r
    L.grass(L.h, 420, 90, rgb("#0c2226"), rgb("#2f6a55"))
    for _ in range(16):
        L.fern(r.uniform(0, L.w), L.h - 4, r.uniform(110, 210), rgb("#0e2a2b"), rgb("#3f8361"))
    for _ in range(9):
        x = r.uniform(0, L.w)
        for k in range(r.randint(2, 4)):
            L.mushroom(x + k * r.uniform(24, 46), L.h - r.uniform(0, 14), r.uniform(34, 84), rgb("#46b7b0"), rgb("#74f0df"))


def near_trees():
    xs = [180, 640, 1500]
    return tree_row(2048, 1000, 55, xs, rgb("#0f2a30"), rgb("#4f9a90"), rgb("#10302f"), rgb("#4c8f62"), 128, (0.35, 0.0), extra=near_extra, canopy=0.8)


def fog_band():
    w, h = 1024, 360
    rng = np.random.default_rng(77)
    n = noise(w, h * 3, 4, rng, 5)[::3]
    ys = np.linspace(0, 1, h)[:, None]
    env = np.clip(np.sin(ys * math.pi), 0, 1) ** 1.3
    a = np.clip((n - 0.32) * 1.7, 0, 1) * env * 150
    im = Image.new("RGBA", (w, h), (*mix(FOG, GOLD, 0.45), 0))
    im.putalpha(Image.fromarray(a.astype(np.uint8)))
    return im


def rays():
    """Tia sáng xiên xuyên tán lá, mềm và lặp ngang."""
    w, h = 1024, 640
    r = random.Random(808)
    im = Image.new("L", (w * 3, h), 0)
    for _ in range(9):
        x, ww, a = r.uniform(0, w), r.uniform(24, 95), r.randint(26, 74)
        for k in range(3):
            beam = Image.new("L", im.size, 0)
            x0 = x + k * w
            ImageDraw.Draw(beam).polygon([(x0, 0), (x0 + ww, 0), (x0 + ww * 1.9 - 260, h), (x0 - 260 - ww * 0.4, h)], fill=a)
            im = ImageChops.add(im, beam)
    m = np.asarray(im.filter(ImageFilter.GaussianBlur(11))).astype(np.float32)[:, w:w * 2]
    ys = np.linspace(0, 1, h)[:, None]
    m = m * np.clip(ys * 6, 0, 1) * np.clip((1 - ys) * 1.5, 0, 1)
    out = Image.new("RGBA", (w, h), (255, 232, 178, 0))
    out.putalpha(Image.fromarray(np.clip(m, 0, 255).astype(np.uint8)))
    return out


def dapple():
    """Bóng tán lá loang, lặp cả hai chiều (F28): mảng lớn mềm, mép thủng thành đốm nắng tròn."""
    w, h = 1024, 768
    rng = np.random.default_rng(2828)
    fy, fx = np.fft.fftfreq(h)[:, None] * h, np.fft.rfftfreq(w)[None] * w

    def noise(freq, wide):
        band = np.exp(-(((np.hypot(fx, fy * 1.25) - freq) / wide) ** 2))
        n = np.fft.irfft2(np.fft.rfft2(rng.standard_normal((h, w))) * band, s=(h, w))
        return n / n.std()

    big = noise(2.2, 1.3) + noise(6, 2.5) * 0.45
    shade = 1 / (1 + np.exp(-(big + 0.25) * 2.6))
    holes = np.zeros((h, w), np.float32)
    ys, xs = np.mgrid[0:h, 0:w]
    for _ in range(110):
        cx, cy, rad, a = rng.uniform(0, w), rng.uniform(0, h), rng.uniform(8, 26), rng.uniform(0.25, 0.75)
        dx, dy = (xs - cx + w / 2) % w - w / 2, (ys - cy + h / 2) % h - h / 2
        d = np.hypot(dx, dy * 1.25) / rad
        holes = np.maximum(holes, a * np.clip((1.4 - d) * 1.3, 0, 1))
    edge = 4 * shade * (1 - shade)
    m = shade * (1 - holes * (0.1 + 0.9 * edge))
    out = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    out.putalpha(Image.fromarray((m.clip(0, 1) * 255).astype(np.uint8)))
    return out


def sun_shaft():
    """Một cột nắng (F28): lõi sáng, vài vệt dọc, hai mép và đầu trên tan dần."""
    w, h = 256, 640
    xs, ys = np.meshgrid(np.linspace(-1, 1, w), np.linspace(0, 1, h))
    spread = 0.42 + 0.5 * ys
    u = xs / spread
    m = np.clip(1 - np.abs(u) ** 2.2, 0, 1) ** 1.4
    m *= 0.62 + 0.2 * np.sin(u * 9 + 1.1) + 0.18 * np.sin(u * 17 + 2.4)
    m *= np.clip(ys * 4, 0, 1) ** 1.2 * np.clip((1 - ys) * 7, 0, 1) * (1 - ys * 0.35)
    out = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    out.putalpha(Image.fromarray((m.clip(0, 1) * 255).astype(np.uint8)))
    return out


def foreground():
    """Tán lá đen sát ống kính, treo từ mép trên."""
    L = Layer(2048, 330, 91)
    r = L.r
    dark, light = rgb("#050f13"), rgb("#12302f")
    x = 0
    while x < L.w:
        L.foliage(x, r.uniform(-60, 10), r.uniform(150, 260), r.uniform(70, 170), dark, light, 130, 34)
        if r.random() < 0.55:
            L.vine(x, 0, r.uniform(200, 520), dark, light, 20)
        x += r.uniform(110, 230)
    return L.done(1.2)


# --- Khối chơi được: đất, bệ, vách (cặp albedo + normal, ADR 003) ---


def normal_from(im, strength=2.2):
    g = np.asarray(im.convert("L").filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255
    a = np.asarray(im.getchannel("A").filter(ImageFilter.GaussianBlur(4))).astype(np.float32) / 255
    hgt = g * strength * 2.4 + a * strength * 1.6
    dx = (np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1)) / 2
    dy = np.gradient(hgt, axis=0)
    n = np.stack([-dx, dy, np.full_like(dx, 0.5)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    out = Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8)).convert("RGBA")
    out.putalpha(im.getchannel("A"))
    return out


def stones(L, y0, y1, dark, light, size):
    r = L.r
    y = y0
    while y < y1:
        x = r.uniform(-size, 0)
        hgt = size * r.uniform(0.5, 0.75)
        while x < L.w:
            w = size * r.uniform(0.7, 1.7)
            c = mix(dark, light, r.uniform(0.0, 0.45))
            j = size * 0.12
            pts = [(x + r.uniform(0, j), y + r.uniform(0, j)), (x + w - r.uniform(0, j), y + r.uniform(0, j)),
                   (x + w - r.uniform(0, j), y + hgt - r.uniform(0, j)), (x + r.uniform(0, j), y + hgt - r.uniform(0, j))]
            L.poly(pts, c)
            for k in range(1, 5):  # chuyển sáng tối từ trên xuống cho đá có khối
                t = k / 5
                L.poly([(px + (w * 0.5 + x - px) * t * 0.25, py + (y + hgt * 0.35 - py) * t * 0.5) for px, py in pts], mix(c, light, t * 0.22))
            L.line(pts[:2], mix(c, light, 0.45), 3, 130)
            if r.random() < 0.12:
                L.dot(x + w * r.random(), y + hgt * r.random(), 13, 7, mix(MOSS_D, MOSS_L, r.random() * 0.3), 170)
            x += w + 2
        y += hgt + 2


def turf(L, y, dark, light, blade):
    """Thảm rêu rủ xuống mép và cỏ mọc lên."""
    r = L.r
    for _ in range(L.w // 7):
        x = r.uniform(0, L.w)
        s = r.uniform(8, 22)
        L.dot(x, y + r.uniform(-2, 10), s, s * r.uniform(0.6, 1.3), mix(dark, light, r.uniform(0, 0.55)))
    for _ in range(L.w // 16):
        x = r.uniform(0, L.w)
        L.leaf(x, y + r.uniform(8, 34), r.uniform(10, 22), math.pi / 2 + r.uniform(-0.4, 0.4), mix(dark, light, r.uniform(0.1, 0.6)))
    for _ in range(L.w // 5):
        x = r.uniform(0, L.w)
        h = blade * r.uniform(0.35, 1.15)
        b = r.uniform(-0.5, 0.5) * h
        L.poly([(x - 2.4, y + 4), (x + b, y - h), (x + 2.4, y + 4)], mix(dark, light, r.uniform(0.15, 1)))


EARTH_D, EARTH_L = rgb("#1b3136"), rgb("#587a70")
MOSS_D, MOSS_L = rgb("#1d4a38"), rgb("#8fce6e")


def ground():
    """Cao 128: 32 px cỏ nhô lên trên mặt va chạm, 96 px thân đất đá."""
    L = Layer(1024, 128, 201)
    L.d.rectangle((0, 32 * SS, L.w, L.h), fill=(*EARTH_D, 255))
    stones(L, 44 * SS, L.h, EARTH_D, EARTH_L, 62)
    turf(L, 34 * SS, MOSS_D, MOSS_L, 46)
    r = L.r
    for _ in range(5):
        L.mushroom(r.uniform(0, L.w), 34 * SS, r.uniform(20, 36), rgb("#5cc4b6"), rgb("#7df5e2"))
    for _ in range(14):
        x, y = r.uniform(0, L.w), 32 * SS - r.uniform(6, 34)
        L.dot(x, y, 4, 4, r.choice((rgb("#ffe9a6"), rgb("#f7f2e4"), rgb("#f2a7b5"))))
    L.paint(12)
    return L.done()


def underside():
    """Đáy đảo đá trôi: vách đá xù xì thuôn xuống, rêu và rễ rủ; khớp mép trái phải."""
    L = Layer(1024, 240, 230)
    r = L.r
    waves = [(k, r.uniform(0, 6.28), a) for k, a in ((2, 0.5), (3, 0.38), (5, 0.26), (9, 0.14), (17, 0.07))]
    n = 128
    pts = [(0, 0)]
    for i in range(n + 1):
        t = i / n * math.tau
        v = sum(a * (0.5 + 0.5 * math.sin(k * t + p)) for k, p, a in waves)
        pts.append((L.w * i / n, (36 + 150 * v / 1.35) * SS))
    pts.append((L.w, 0))
    L.d.rectangle((0, 0, L.w, L.h), fill=(*EARTH_D, 255))
    stones(L, 0, L.h, EARTH_D, EARTH_L, 60)
    mask = Image.new("L", L.im.size, 0)
    ImageDraw.Draw(mask).polygon(pts, fill=255)
    L.im.putalpha(mask)
    L.d = ImageDraw.Draw(L.im)
    L.line(pts[1:-1], mix(EARTH_D, (0, 0, 0), 0.45), 9, 220)
    for i in range(3, n - 2, 2):
        x, d = pts[i + 1]
        for _ in range(3):
            s = r.uniform(7, 17)
            L.dot(x + r.uniform(-14, 14), d - r.uniform(0, 14), s, s * 0.8, mix(MOSS_D, EARTH_D, r.uniform(0.2, 0.8)))
        if r.random() < 0.3:
            L.vine(x, d - 20, r.uniform(60, 170), EARTH_D, MOSS_L, 11)
    L.paint(12)
    return L.done()


def platform(w):
    """Bệ đá phủ rêu rộng `w`: 32 px cỏ phía trên, thân đá và rễ phía dưới; chừa 20 px hai bên."""
    L = Layer(w + 40, 150, 300 + w)
    r = L.r
    x0, x1, top = 20 * SS, (w + 20) * SS, 32 * SS
    pts = [(x0, top)]
    n = max(6, w // 45)
    for i in range(n + 1):
        t = i / n
        bulge = math.sin(t * math.pi) ** 0.6
        pts.append((x0 + (x1 - x0) * t, top + (26 + 46 * bulge * r.uniform(0.6, 1.15)) * SS))
    pts.append((x1, top))
    L.d.rectangle((0, 0, L.w, L.h), fill=(*EARTH_D, 255))
    mask = Image.new("L", L.im.size, 0)
    ImageDraw.Draw(mask).polygon(pts, fill=255)
    stones(L, top, L.h, EARTH_D, EARTH_L, 60)
    L.im.putalpha(mask)
    L.d = ImageDraw.Draw(L.im)
    L.line(pts[1:-1], mix(EARTH_D, (0, 0, 0), 0.4), 5, 200)
    for _ in range(w // 38):
        L.vine(r.uniform(x0 + 20, x1 - 20), top + 40, r.uniform(70, 190), EARTH_D, MOSS_L, 11)
    for _ in range(w // 3):
        x = r.uniform(x0 - 6, x1 + 6)
        s = r.uniform(8, 19)
        L.dot(x, top + r.uniform(0, 12), s, s * r.uniform(0.6, 1.2), mix(MOSS_D, MOSS_L, r.uniform(0, 0.55)))
    for _ in range(w // 2):
        x = r.uniform(x0, x1)
        h = 40 * r.uniform(0.35, 1.15)
        L.poly([(x - 2.4, top + 4), (x + r.uniform(-0.5, 0.5) * h, top - h), (x + 2.4, top + 4)], mix(MOSS_D, MOSS_L, r.uniform(0.15, 1)))
    L.mushroom(r.uniform(x0 + 40, x1 - 40), top, 34, rgb("#5cc4b6"), rgb("#7df5e2"))
    L.paint(10)
    return L.done()


def wall():
    """Vách thân cây khổng lồ, lặp theo cả hai chiều (128×512)."""
    im = Image.new("RGBA", (128 * SS, 512 * SS), (*rgb("#14262a"), 255))
    d = ImageDraw.Draw(im)
    r = random.Random(410)
    for _ in range(90):
        x = r.uniform(0, 128 * SS)
        ph = r.random() * math.tau
        c = mix(rgb("#101f23"), rgb("#4a6a60"), r.random() ** 2)
        pts = [(x + math.sin(y / (512 * SS) * math.tau + ph) * 9, y) for y in range(-20, 512 * SS + 21, 16)]
        d.line(pts, fill=(*c, 220), width=r.randint(2, 8))
    return im.resize((128, 512), Image.LANCZOS)


def lantern_post():
    """Trụ đá cổ gắn tinh thể phát sáng, 96×256, chân ở đáy."""
    w, h = 96, 256
    L = Layer(w, h, 505)
    cx = L.w / 2
    d, l = rgb("#24393d"), rgb("#86a89a")
    L.poly([(cx - 46, L.h), (cx - 34, L.h - 60), (cx - 24, 190), (cx + 24, 190), (cx + 34, L.h - 60), (cx + 46, L.h)], d)
    y = L.h
    r = L.r
    while y > 210:
        L.line([(cx - 34, y), (cx + 34, y + r.uniform(-6, 6))], mix(d, (0, 0, 0), 0.5), 3)
        L.line([(cx - 28, y - 30), (cx - 24, y - 8)], l, 5, 130)
        y -= r.uniform(38, 60)
    L.poly([(cx - 44, 196), (cx - 36, 168), (cx + 36, 168), (cx + 44, 196)], mix(d, l, 0.35))
    for dx, ww, hh in ((-20, 13, 70), (18, 12, 84), (0, 18, 126)):
        c = rgb("#9ff2e6")
        L.poly([(cx + dx - ww, 170), (cx + dx - ww, 170 - hh * 0.6), (cx + dx, 170 - hh), (cx + dx + ww, 170 - hh * 0.6), (cx + dx + ww, 170)], c)
        L.poly([(cx + dx - ww, 170), (cx + dx - ww, 170 - hh * 0.6), (cx + dx, 170 - hh), (cx + dx, 170)], rgb("#e9fffa"))
    for _ in range(12):
        L.leaf(cx + r.uniform(-46, 46), L.h - r.uniform(0, 60), 14, r.uniform(0, 6), mix(MOSS_D, MOSS_L, r.random()))
    L.halo(cx, 110, 90, rgb("#9ff2e6"), 120)
    return L.done()


def campfire():
    """Trại nghỉ: đá quây, củi, khúc gỗ ngồi (220×70, chân ở đáy). Lửa vẽ động trong game."""
    L = Layer(240, 80, 606)
    r = L.r
    base = L.h
    wood, wl = rgb("#3d2a20"), rgb("#a8794e")
    L.poly([(20, base), (14, base - 44), (150, base - 50), (156, base)], wood)
    for k in range(5):
        L.line([(20, base - 8 - k * 8), (150, base - 10 - k * 9)], mix(wood, wl, k / 6), 4)
    L.dot(150, base - 25, 14, 25, wl)
    L.dot(150, base - 25, 8, 15, mix(wood, wl, 0.4))
    cx = 330
    for a, ln in ((-0.35, 90), (0.32, 90), (0.02, 100)):
        L.line([(cx - math.cos(a) * ln / 2, base - 18 - math.sin(a) * ln / 2), (cx + math.cos(a) * ln / 2, base - 18 + math.sin(a) * ln / 2)], mix(wood, wl, r.random() * 0.4), 16)
    for i in range(9):
        L.dot(cx - 84 + i * 21, base - 9 + abs(i - 4) * 0.5, 15, 13, mix(rgb("#2c3c3e"), rgb("#93a89d"), r.random() * 0.7))
    return L.done()


def island():
    """Đảo đá trôi rộng 1100 cho nửa sau trận trùm: cỏ trên, thân đá nhọn dần, rễ rủ."""
    w = 1100
    L = Layer(w + 40, 360, 1100)
    r = L.r
    x0, x1, top = 20 * SS, (w + 20) * SS, 32 * SS
    n = 110
    pts = [(x0, top)]
    for i in range(n + 1):
        t = i / n
        bulge = max(0.0, math.sin(t * math.pi)) ** 0.75
        wave = 0.72 + 0.2 * math.sin(t * 9 + 1) + 0.14 * math.sin(t * 23) + 0.07 * math.sin(t * 61)
        pts.append((x0 + (x1 - x0) * t, top + (56 + 215 * bulge * wave) * SS))
    pts.append((x1, top))
    L.d.rectangle((0, 0, L.w, L.h), fill=(*EARTH_D, 255))
    stones(L, top, L.h, EARTH_D, EARTH_L, 78)
    shade = Image.new("L", (1, L.h))
    shade.putdata([int(min(255, max(0, (y - top) / (L.h - top)) * 235)) for y in range(L.h)])
    L.im = Image.composite(Image.new("RGBA", L.im.size, (*rgb("#0c1a20"), 255)), L.im, shade.resize(L.im.size))
    mask = Image.new("L", L.im.size, 0)
    ImageDraw.Draw(mask).polygon(pts, fill=255)
    L.im.putalpha(mask)
    L.d = ImageDraw.Draw(L.im)
    L.line(pts[2:-2], mix(EARTH_D, RIM, 0.35), 5, 160)
    for _ in range(12):
        L.vine(r.uniform(x0 + 30, x1 - 30), top + 60, r.uniform(120, 460), EARTH_D, MOSS_L, 12)
    turf_span(L, x0, x1, top)
    for _ in range(5):
        L.mushroom(r.uniform(x0 + 60, x1 - 60), top, r.uniform(26, 44), rgb("#5cc4b6"), rgb("#7df5e2"))
    L.paint(10)
    return L.done()


def turf_span(L, x0, x1, top):
    r = L.r
    w = int((x1 - x0) / SS)
    for _ in range(w // 3):
        x = r.uniform(x0 - 6, x1 + 6)
        s = r.uniform(8, 21)
        L.dot(x, top + r.uniform(0, 12), s, s * r.uniform(0.6, 1.2), mix(MOSS_D, MOSS_L, r.uniform(0, 0.55)))
    for _ in range(w // 2):
        x = r.uniform(x0, x1)
        h = 42 * r.uniform(0.35, 1.15)
        L.poly([(x - 2.4, top + 4), (x + r.uniform(-0.5, 0.5) * h, top - h), (x + 2.4, top + 4)], mix(MOSS_D, MOSS_L, r.uniform(0.15, 1)))


def crystal(L, x, base, w, h, lean, c):
    tipx = x + lean * h
    a, b = (x - w / 2, base), (x + w / 2, base)
    sl, sr = (x - w * 0.55 + lean * h * 0.62, base - h * 0.66), (x + w * 0.55 + lean * h * 0.62, base - h * 0.66)
    tip, mid = (tipx, base - h), (x + w * 0.08 + lean * h * 0.55, base - h * 0.58)
    L.poly([a, sl, tip, sr, b], c)
    L.poly([a, sl, tip, mid, (x + w * 0.05, base)], mix(c, (255, 255, 255), 0.42))
    L.poly([sl, tip, mid], mix(c, (255, 255, 255), 0.75))
    L.poly([mid, sr, b, (x + w * 0.05, base)], mix(c, (10, 30, 70), 0.35))
    L.line([a, sl, tip, sr, b], mix(c, (255, 255, 255), 0.7), 2, 210)


def hazard_crystal():
    """Cụm tinh thể nhọn lao dọc đảo (nhảy qua); chân ở đáy."""
    L = Layer(130, 140, 70)
    c = rgb("#ff9d4a")
    L.halo(L.w / 2, L.h * 0.62, 128, rgb("#ff8a3c"), 120)
    for x, w, h, lean in ((62, 34, 120, -0.32), (200, 34, 130, 0.3), (96, 44, 184, -0.12), (166, 42, 196, 0.12), (130, 54, 246, 0.0)):
        crystal(L, x, L.h - 4, w, h, lean, c)
    for i in range(7):
        L.dot(40 + i * 30, L.h - 8, 20, 13, mix(EARTH_D, EARTH_L, L.r.random() * 0.6))
    return L.done()


def hazard_log():
    """Thân cây cổ bay ngang đầu (đừng nhảy); tâm ở giữa."""
    L = Layer(260, 120, 71)
    r = L.r
    dark, light = rgb("#33241c"), rgb("#a37a50")
    x0, x1, y0, y1 = 50, 470, 66, 190
    for t in range(16):
        k = t / 15
        y = y0 + (y1 - y0) * k
        c = mix(light, dark, min(1, k * 1.25))
        L.d.rectangle((x0 + 14, y, x1 - 14, y + 9), fill=(*c, 255))
    for _ in range(34):
        y = r.uniform(y0 + 6, y1 - 4)
        a = r.uniform(x0 + 20, x1 - 120)
        L.line([(a, y), (a + r.uniform(40, 130), y + r.uniform(-5, 5))], mix(dark, (0, 0, 0), 0.4), 3, 170)
    L.dot(x0 + 16, (y0 + y1) / 2 + 4, 26, 64, mix(light, (255, 230, 180), 0.35))
    for q in (0.72, 0.46, 0.2):
        L.dot(x0 + 16, (y0 + y1) / 2 + 4, 26 * q, 64 * q, mix(light, dark, 0.35 if q != 0.46 else 0.1))
    L.dot(x1 - 14, (y0 + y1) / 2 + 4, 20, 62, mix(dark, light, 0.12))
    for _ in range(60):
        x = r.uniform(x0 + 40, x1 - 10)
        L.dot(x, y0 + r.uniform(0, 14), r.uniform(8, 18), r.uniform(6, 13), mix(MOSS_D, MOSS_L, r.random() * 0.8))
    for _ in range(6):
        L.vine(r.uniform(x0 + 50, x1 - 30), y1 - 20, r.uniform(20, 60), dark, MOSS_L, 10)
    return L.done()


def journal():
    """Trang nhật ký cuộn mép, 72×72, tâm ở giữa."""
    L = Layer(72, 72, 72)
    paper, ink = rgb("#f4e3b8"), rgb("#7a5a36")
    L.halo(72, 72, 70, rgb("#ffe39a"), 110)
    body = [(40, 34), (62, 28), (84, 33), (106, 26), (104, 62), (108, 112), (84, 118), (62, 112), (38, 118), (41, 72)]
    L.poly([(x + 3, y + 5) for x, y in body], rgb("#4a3420"), 170)
    L.poly(body, paper)
    L.poly([(40, 34), (62, 28), (84, 33), (106, 26), (105, 38), (84, 44), (62, 39), (40, 45)], mix(paper, ink, 0.28))
    for i in range(5):
        L.line([(50, 56 + i * 11), (64, 54 + i * 11), (96 - (i % 2) * 16, 56 + i * 11)], ink, 2.6, 190)
    L.dot(96, 104, 9, 9, rgb("#b8433a"))
    L.dot(94, 102, 4, 4, rgb("#e4796c"))
    return L.done()


def glow():
    """Đốm sáng trắng mềm, nhuộm màu lúc chạy."""
    y, x = np.mgrid[-64:64, -64:64] + 0.5
    a = np.clip(1 - np.hypot(x, y) / 64, 0, 1) ** 2.2 * 255
    im = Image.new("RGBA", (128, 128), (255, 255, 255, 0))
    im.putalpha(Image.fromarray(a.astype(np.uint8)))
    return im


def slash_arc():
    """Lưỡi chém trăng khuyết: mép ngoài sắc và sáng, thân tan dần vào trong, đuôi mảnh."""
    n = 384
    y, x = (np.mgrid[0:n, 0:n] + 0.5 - n / 2) / (n / 2)
    ang = np.arctan2(y, x)
    sweep = (ang + 1.75) / 3.1
    inside = (sweep > 0) & (sweep < 1)
    s = np.clip(sweep, 0, 1)
    body = np.sin(np.pi * s ** 0.72) ** 1.1
    rad = np.hypot(x * 1.0, y * 1.06)
    outer = 0.93
    width = 0.5 * body + 1e-3
    d = (outer - rad) / width
    edge = np.clip((outer - rad) / 0.012, 0, 1)
    fade = np.clip(1 - d, 0, 1) ** 1.9
    streak = 0.82 + 0.18 * np.sin(rad * 120 + np.sin(ang * 3) * 2)
    core = np.exp(-(((outer - 0.03 * body) - rad) / (0.03 * body + 0.004)) ** 2) * body
    a = np.where(inside, np.clip(edge * fade * streak * 0.8 + core, 0, 1) * np.clip(body * 3, 0, 1), 0)
    warm = np.array([255, 214, 140], np.float32)
    white = np.array([255, 253, 244], np.float32)
    rgbv = warm + (white - warm) * np.clip(core * 1.4, 0, 1)[..., None]
    return Image.fromarray(np.dstack([rgbv, a * 255]).astype(np.uint8), "RGBA")


def hit_burst():
    """Tia va chạm: những vệt sáng thuôn nhọn, dài ngắn khác nhau quanh một lõi nóng."""
    n = 256
    y, x = (np.mgrid[0:n, 0:n] + 0.5 - n / 2) / (n / 2)
    rad, ang = np.hypot(x, y), np.arctan2(y, x)
    rng = np.random.default_rng(12)
    a = np.exp(-((rad / 0.13) ** 2))
    base = 0.0
    for i in range(11):
        base += math.tau / 11 * rng.uniform(0.7, 1.3)
        length = rng.uniform(0.45, 0.98) * (1 if i % 2 else 0.72)
        da = np.angle(np.exp(1j * (ang - base)))
        across = np.abs(da) * rad
        w = 0.035 * np.clip(1 - rad / length, 0, 1) ** 0.8 + 1e-4
        a = np.maximum(a, np.exp(-((across / w) ** 2)) * (rad < length) * np.clip(1.25 - rad / length, 0, 1))
    warm = np.array([255, 205, 120], np.float32)
    white = np.array([255, 252, 238], np.float32)
    rgbv = warm + (white - warm) * np.clip(1.3 - rad * 1.8, 0, 1)[..., None]
    return Image.fromarray(np.dstack([rgbv, np.clip(a, 0, 1) * 255]).astype(np.uint8), "RGBA")


def puff():
    """Cụm bụi nhỏ nhiều thùy."""
    rng = np.random.default_rng(4)
    y, x = np.mgrid[-48:48, -48:48] + 0.5
    m = np.zeros((96, 96), np.float32)
    for _ in range(9):
        cx, cy, q = rng.uniform(-20, 20), rng.uniform(-14, 14), rng.uniform(12, 24)
        m = np.maximum(m, np.clip(1 - np.hypot(x - cx, y - cy) / q, 0, 1) ** 0.8)
    im = Image.new("RGBA", (96, 96), (255, 255, 255, 0))
    im.putalpha(Image.fromarray((m * 210).astype(np.uint8)))
    return im


def leaf():
    L = Layer(28, 16, 9)
    pts = [(4, 16), (18, 5), (36, 5), (52, 16), (36, 26), (18, 26)]
    L.poly(pts, (214, 226, 190))
    L.line([(4, 16), (50, 16)], (150, 170, 130), 2)
    return L.done()


def gate():
    """Cổng vòm đá cổ có chữ rune sáng ở lối sang phòng, 300×460, chân ở đáy."""
    L = Layer(300, 460, 88)
    r = L.r
    dark, lit = rgb("#22383f"), rgb("#8fb3a4")
    cx, base, W, T, spring = L.w / 2, L.h, 400, 88, L.h - 500
    for side in (-1, 1):
        y = base
        while y > spring:
            hgt = r.uniform(52, 78)
            x = cx + side * W / 2 + r.uniform(-4, 4)
            c = mix(dark, lit, r.uniform(0.08, 0.34))
            L.poly([(x - T / 2, y), (x - T / 2 + r.uniform(0, 6), y - hgt + 4), (x + T / 2 - r.uniform(0, 6), y - hgt + 4), (x + T / 2, y)], c)
            L.line([(x - T / 2 + 4, y - hgt + 6), (x + T / 2 - 4, y - hgt + 6)], mix(c, lit, 0.7), 4, 190)
            L.line([(x - side * T / 2 + side * 5, y - 4), (x - side * T / 2 + side * 5, y - hgt + 8)], mix(c, lit, 0.55), 5, 160)
            y -= hgt
    n = 11
    for i in range(n):
        a0, a1 = math.pi + math.pi * i / n, math.pi + math.pi * (i + 0.93) / n
        ro, ri = W / 2 + T / 2 + (14 if i == 5 else 0), W / 2 - T / 2
        c = mix(dark, lit, r.uniform(0.1, 0.38))
        L.poly([(cx + math.cos(a) * q, spring + math.sin(a) * q) for a, q in ((a0, ri), (a0, ro), (a1, ro), (a1, ri))], c)
        L.line([(cx + math.cos(a) * (ri + 3), spring + math.sin(a) * (ri + 3)) for a in (a0, a1)], mix(c, lit, 0.7), 5, 190)
        am, qm = (a0 + a1) / 2, (ro + ri) / 2
        gx, gy = cx + math.cos(am) * qm, spring + math.sin(am) * qm
        L.line([(gx - 9, gy + 8), (gx, gy - 11), (gx + 9, gy + 8)] if i % 2 else [(gx, gy - 12), (gx, gy + 12), (gx + 8, gy)], (226, 255, 246), 4, 235)
    for _ in range(16):
        a = math.pi + r.random() * math.pi
        L.vine(cx + math.cos(a) * (W / 2 + 20), spring + math.sin(a) * (W / 2 + 20), r.uniform(60, 260), dark, MOSS_L, 13)
    for side in (-1, 1):
        for _ in range(12):
            L.leaf(cx + side * W / 2 + r.uniform(-70, 70), base - r.uniform(0, 46) ** 1.02, 20, r.uniform(3.6, 5.8), mix(MOSS_D, MOSS_L, r.random()))
    L.paint(10)
    return L.done()


def fg_grass():
    """Dải cỏ sẫm trước chân nhân vật."""
    L = Layer(1536, 90, 93)
    r = L.r
    dark, light = rgb("#0b1f22"), rgb("#2c6a4c")
    for _ in range(12):
        x, spread = r.uniform(0, L.w), r.uniform(50, 170)
        for _ in range(int(spread / 3)):
            bx = x + r.gauss(0, spread / 2)
            h = r.uniform(40, 150) * math.exp(-abs(bx - x) / spread)
            b = r.uniform(-0.5, 0.5) * h
            L.poly([(bx - 4, L.h), (bx + b * 0.4 - 2, L.h - h * 0.6), (bx + b, L.h - h), (bx + b * 0.4 + 3, L.h - h * 0.55), (bx + 4, L.h)], mix(dark, light, r.random() ** 2))
    return L.done()


def title_art():
    """Tranh màn tiêu đề 1920×1080: Lam và đom đóm Bơ trước rừng, đền sáng phía xa."""
    W, H, floor = 1920, 1080, 930
    c = sky().resize((W, H), Image.BICUBIC).convert("RGBA")

    def put(im, x, y, scale=1.0):
        im = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
        full = Image.new("RGBA", (W, H))
        full.paste(im, (int(x), int(y)))
        c.alpha_composite(full)

    m = mountains()
    put(m, W / 2 - m.width * 1.9 * 0.56, floor - m.height * 1.9 + 60, 1.9)
    fog = fog_band()
    put(fog, -80, floor - 470, 2)
    near = near_trees()


    def grove(x0, x1, fade_left, fade_right):
        im = near.crop((x0, 0, x1, 1000))
        t = np.arange(im.width) / im.width
        k = np.clip(t / 0.3, 0, 1) if fade_left else np.clip((1 - t) / 0.3, 0, 1) if fade_right else t * 0 + 1
        a = np.asarray(im.getchannel("A")).astype(np.float32) * k[None, :]
        im.putalpha(Image.fromarray(a.astype(np.uint8)))
        return im

    put(grove(0, 620, False, True), -170, floor - 1150, 1.15)
    put(grove(1180, 1800, True, False), W - 610, floor - 1150, 1.15)
    put(rays(), 0, 0, 1.9)
    g = ground()
    for x in range(0, W, 1024):
        put(g, x, floor - 32)
    c2 = ImageDraw.Draw(c)
    c2.rectangle((0, floor + 88, W, H), fill=(13, 26, 30, 255))
    put(gate(), W * 0.72, floor - 452)
    put(lantern_post(), 250, floor - 256)
    lam = user_pose("lam_sit")
    put(lam, W * 0.5 - lam.width * 0.62, floor - lam.height * 1.05 + 10, 1.05)
    bo = user_pose("bo_a")
    put(bo, W * 0.445 + 300 - bo.width * 0.25, floor - 330 - bo.height * 0.25, 0.5)
    grass = fg_grass()
    put(grass, 0, floor - 60)
    put(grass, 1200, floor - 60)
    lights = Image.new("RGB", (W, H))
    r = random.Random(5)
    spots = [(W * 0.445 + 300, floor - 330, 150, (255, 214, 130)), (W * 0.72 + 150, floor - 200, 230, (120, 230, 205)), (298, floor - 200, 170, (120, 230, 220))]
    spots += [(r.uniform(60, W - 60), r.uniform(330, floor - 20), r.uniform(7, 24), (255, 224, 130)) for _ in range(46)]
    base = np.asarray(lights).astype(np.float32).copy()
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    for x, y, q, col in spots:
        base += (np.clip(1 - np.hypot(xx - x, yy - y) / q, 0, 1) ** 2.2)[..., None] * np.array(col)
    img = 255 - (255 - np.asarray(c.convert("RGB")).astype(np.float32)) * (255 - np.clip(base, 0, 255)) / 255
    vig = 1 - 0.5 * np.clip(np.hypot((xx - W / 2) / W, (yy - H / 2) / H) * 1.5 - 0.35, 0, 1)
    return Image.fromarray(np.clip(img * vig[..., None], 0, 255).astype(np.uint8))


def user_pose(name):
    """Một hình tĩnh của bộ hình người chơi (F40), cắt sát."""
    sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), "art")]
    from art_matte import cut, unveil  # hoãn nạp: chỉ tranh tiêu đề cần
    from user_poses import POSES

    sheet, box, opts = POSES[name]
    im = cut(sheet, box, **opts)
    if name == "bo_a":
        im = unveil(im)
    return im.crop(im.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox())


# --- Giao diện ---

BRASS, BRASS_L, BRASS_D = rgb("#c99b4c"), rgb("#ffe6a3"), rgb("#5e4120")


def heart(full):
    L = Layer(56, 56, 5)

    def shape(cx, cy, k):
        pts = []
        for i in range(60):
            t = i / 60 * math.tau
            pts.append((cx + 16 * math.sin(t) ** 3 * k,
                        cy - (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * k))
        return pts

    L.poly(shape(56, 58, 3.05), (10, 16, 20), 150)
    L.poly(shape(56, 55, 2.9), BRASS_D)
    L.poly(shape(56, 53.5, 2.75), BRASS)
    L.poly(shape(56, 55, 2.35), rgb("#1c2a30"))
    if full:
        for k in range(10):
            t = k / 9
            L.poly(shape(56 - 5 * t, 55 - 7 * t, 2.25 * (1 - 0.62 * t)), mix(rgb("#a3203c"), rgb("#ff7a6e"), t))
        L.dot(41, 40, 6, 4, (255, 236, 226), 235)
    return L.done()


def frame(w, h):
    """Khung đồng thau rỗng ruột cho thanh dầu và thanh trùm."""
    L = Layer(w, h, 6)
    W, H = L.w, L.h
    box = (H * 0.5, H * 0.22, W - H * 0.5, H * 0.78)
    rad = (box[3] - box[1]) / 2
    L.d.rounded_rectangle((box[0] - 2, box[1] + 4, box[2] + 2, box[3] + 6), rad, fill=(8, 12, 16, 130))
    L.d.rounded_rectangle(box, rad, fill=(*BRASS_D, 255))
    L.d.rounded_rectangle((box[0] + 2, box[1] + 2, box[2] - 2, box[3] - 5), rad - 2, fill=(*BRASS, 255))
    L.d.line([(box[0] + rad, box[1] + 4), (box[2] - rad, box[1] + 4)], fill=(*BRASS_L, 255), width=2)
    L.d.rounded_rectangle((box[0] + 9, box[1] + 9, box[2] - 9, box[3] - 9), rad - 9, fill=(0, 0, 0, 0))
    for x in (H * 0.5, W - H * 0.5):
        q = H * 0.42
        L.poly([(x - q, H / 2), (x, H / 2 - q), (x + q, H / 2), (x, H / 2 + q)], BRASS_D)
        L.poly([(x - q * 0.8, H / 2 - 1), (x, H / 2 - q * 0.8 - 1), (x + q * 0.8, H / 2 - 1), (x, H / 2 + q * 0.8 - 1)], BRASS)
        L.poly([(x - q * 0.45, H / 2), (x, H / 2 - q * 0.45), (x + q * 0.45, H / 2), (x, H / 2 + q * 0.45)], rgb("#7ff0dd"))
        L.poly([(x - q * 0.45, H / 2), (x, H / 2 - q * 0.45), (x, H / 2)], rgb("#e4fffa"))
    return L.done()


def parchment():
    """Tờ giấy da mép sờn 1040×420 cho trang nhật ký."""
    w, h = 1040, 420
    rng = np.random.default_rng(12)
    n = noise(w, h, 6, rng, 5)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    edge = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y))
    ragged = edge - 8 - 12 * noise(w, h, 36, rng, 3)
    base = np.array(rgb("#ecd9ad"), np.float32) * (0.86 + 0.2 * n[..., None])
    burn = np.clip(1 - ragged / 60, 0, 1)[..., None] ** 1.8
    img = base * (1 - burn * 0.55) + np.array(rgb("#7a5028"), np.float32) * burn * 0.55
    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).convert("RGBA")
    out.putalpha(Image.fromarray((np.clip(ragged / 2, 0, 1) * 250).astype(np.uint8)))
    return out


def earth_body():
    """Thân đất sâu dưới thảm cỏ (512×512, lặp hai chiều): đá tảng chìm, rễ và mạch sáng."""
    n = 512
    L = Layer(n, n, 811)
    r = L.r
    base = mix(EARTH_D, (0, 0, 0), 0.22)
    big = Image.new("RGBA", (L.w, L.h * 3), (*base, 255))
    L.im, L.d = big, ImageDraw.Draw(big)

    def each(fn):
        for k in range(3):
            fn(k * L.h)

    for _ in range(46):
        x, y, s = r.uniform(0, L.w), r.uniform(0, L.h), r.uniform(36, 104)
        c = mix(base, EARTH_L, r.uniform(0.08, 0.36))
        n0 = r.randint(6, 8)
        rad = [r.uniform(0.75, 1.05) for _ in range(n0)]
        ph = r.random()
        for q, k in ((1.0, -0.4), (0.92, 0.0), (0.66, 0.1), (0.36, 0.18)):
            tone = mix(c, (0, 0, 0), -k) if k < 0 else mix(c, EARTH_L, k)
            pts = [(x - (1 - q) * s * 0.22 + math.cos((i + ph) / n0 * math.tau) * s * q * rad[i],
                    y - (1 - q) * s * 0.3 + math.sin((i + ph) / n0 * math.tau) * s * 0.66 * q * rad[i]) for i in range(n0)]
            each(lambda o, pts=pts, tone=tone: L.poly([(a, b + o) for a, b in pts], tone))
    for _ in range(9):
        x, y = r.uniform(0, L.w), r.uniform(0, L.h)
        a, pts = r.uniform(0.9, 2.2), [(x, y)]
        for _ in range(14):
            a += r.uniform(-0.35, 0.35)
            x, y = x + math.cos(a) * 30, y + math.sin(a) * 30
            pts.append((x, y))
        c = mix(rgb("#3a2c24"), rgb("#8a6a4a"), r.random() * 0.5)
        for i in range(len(pts) - 1):
            each(lambda o, i=i, c=c: L.line([(q[0], q[1] + o) for q in pts[i:i + 2]], c, 11 * (1 - i / 16), 235))
    for _ in range(12):
        x, y, s = r.uniform(0, L.w), r.uniform(0, L.h), r.uniform(5, 11)
        each(lambda o: L.poly([(x - s, y + o), (x, y - s * 1.8 + o), (x + s, y + o), (x, y + s + o)], rgb("#6fd8cc"), 190))
    im = L.im.crop((0, L.h, L.w, L.h * 2)).resize((n, n), Image.LANCZOS)
    return im


def earth_side():
    """Mép vách đất nhô ra ngoài (96×512, lặp dọc); trục mép ở x=48, đất ở bên phải."""
    w, h = 96, 512
    im = Image.new("RGBA", (w * SS, h * SS * 3), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    r = random.Random(812)
    H = h * SS
    stones_at = []
    y = 0
    while y < H - 20:
        s = r.uniform(34, 62)
        stones_at.append((y + s * 0.5, s, r.uniform(0.05, 0.5), r.uniform(-6, 12)))
        y += s * 1.05
    for k in range(3):
        o = k * H
        for cy, s, t, dx in stones_at:
            c = mix(EARTH_D, EARTH_L, t)
            cx = w * SS * 0.5 + 26 - dx
            for q, e in ((1.0, (0, 0, 0)), (0.9, None), (0.6, EARTH_L), (0.3, EARTH_L)):
                cc = mix(c, e, 0.45 if q == 1.0 else 0.16 if q == 0.6 else 0.3) if e is not None else c
                pts = [(cx - (1 - q) * 14 + math.cos(a / 7 * math.tau + t) * (s * 0.62 + 12) * q,
                        o + cy - (1 - q) * 12 + math.sin(a / 7 * math.tau + t) * s * 0.66 * q) for a in range(7)]
                d.polygon(pts, fill=(*cc, 255))
    r2 = random.Random(813)
    for _ in range(46):
        x, y0, s = w * SS * 0.5 + r2.uniform(-24, 26), r2.uniform(0, H), r2.uniform(6, 15)
        c = mix(MOSS_D, MOSS_L, r2.uniform(0, 0.5))
        for k in range(3):
            d.ellipse((x - s, y0 + k * H - s * 0.8, x + s, y0 + k * H + s * 0.8), fill=(*c, 235))
    a = np.asarray(im).copy()
    xs = np.arange(w * SS)
    fade = np.clip((w * SS - 6 - xs) / 46, 0, 1)
    a[..., 3] = (a[..., 3] * fade[None, :]).astype(np.uint8)
    im = Image.fromarray(a, "RGBA").crop((0, H, w * SS, 2 * H))
    return bleed(im.resize((w, h), Image.LANCZOS))


def slab(L, x0, x1, top, depth, seed_c=None):
    """Tấm đá mỏng thuôn về hai đầu, dùng cho đảo trôi."""
    n = 40
    pts = [(x0, top)]
    for i in range(n + 1):
        t = i / n
        b = max(0.0, math.sin(t * math.pi)) ** 0.7
        pts.append((x0 + (x1 - x0) * t, top + 24 + depth * b * (0.82 + 0.13 * math.sin(t * 17) + 0.05 * math.sin(t * 41))))
    pts.append((x1, top))
    L.d.rectangle((0, 0, L.w, L.h), fill=(*EARTH_D, 255))
    stones(L, top, L.h, mix(EARTH_D, (30, 60, 90), 0.3), mix(EARTH_L, (150, 190, 210), 0.35), 54)
    mask = Image.new("L", L.im.size, 0)
    ImageDraw.Draw(mask).polygon(pts, fill=255)
    L.im.putalpha(mask)
    L.d = ImageDraw.Draw(L.im)
    L.line(pts[2:-2], mix(EARTH_D, (0, 0, 0), 0.35), 6, 200)
    return pts


def trail_lift():
    """Đảo trôi 300 px: tấm đá có tinh thể xanh nâng phía dưới."""
    L = Layer(340, 190, 821)
    r = L.r
    x0, x1, top = 20 * SS, 320 * SS, 32 * SS
    c = rgb("#66e6ff")
    L.halo(L.w / 2, 210, 150, c, 120)
    for x, w, h, lean in ((-120, 24, 66, 0.25), (120, 24, 66, -0.25), (-62, 34, 120, 0.14), (62, 34, 112, -0.14), (0, 48, 168, 0.0)):
        sub = Layer(340, 190, 1)
        crystal(sub, L.w / 2 + x, L.h - 120, w, h, lean, c)
        L.im.alpha_composite(sub.im.transpose(Image.FLIP_TOP_BOTTOM))
    under = L.im
    L.im = Image.new("RGBA", under.size, (0, 0, 0, 0))
    L.d = ImageDraw.Draw(L.im)
    slab(L, x0, x1, top, 58)
    under.alpha_composite(L.im)
    L.im, L.d = under, ImageDraw.Draw(under)
    for i in range(5):
        x = x0 + 90 + i * (x1 - x0 - 180) / 4
        s = 11 if i != 2 else 16
        L.poly([(x, top + 34 - s), (x + s * 0.7, top + 34), (x, top + 34 + s), (x - s * 0.7, top + 34)], rgb("#bff8ff"), 235)
        L.halo(x, top + 34, 34, c, 110)
    turf_span(L, x0, x1, top)
    L.paint(8)
    return L.done()


def trail_rot():
    """Bệ mục 220 px: cầu gỗ mục buộc dây, có vết nứt và nấm đỏ báo sắp sụp."""
    L = Layer(260, 130, 822)
    r = L.r
    dark, light = rgb("#3a241c"), rgb("#c08a5a")
    x0, x1, top = 20 * SS, 240 * SS, 32 * SS
    n = 6
    w = (x1 - x0) / n
    for i in range(n):
        a = x0 + i * w + 3
        b = a + w - 6 + r.uniform(-2, 2)
        hh = r.uniform(50, 66)
        sag = 5 * math.sin((i + 0.5) / n * math.pi)
        y = top + sag * 0.4
        L.poly([(a, y), (b, y), (b - 3, y + hh), ((a + b) / 2 + 3, y + hh + r.uniform(4, 16)), (a + 4, y + hh - 6)], dark)
        for k in range(7):
            t = k / 7
            L.poly([(a + 2, y + 2 + hh * 0.8 * t), (b - 2, y + 2 + hh * 0.8 * t), (b - 3, y + hh * 0.8 * (t + 0.15)), (a + 3, y + hh * 0.8 * (t + 0.15))],
                   mix(light, dark, min(1, 0.12 + t * 1.1)))
        for _ in range(3):
            u = r.uniform(a + 6, b - 6)
            L.line([(u, y + 8), (u + r.uniform(-4, 4), y + hh * 0.7)], mix(dark, (0, 0, 0), 0.35), 2.5, 200)
        L.line([(a + 2, y + 2), (b - 2, y + 2)], rgb("#f0c48c"), 4, 210)
    L.line([(x0 + 4, top + 26), (L.w / 2, top + 33), (x1 - 4, top + 26)], rgb("#e4d3a0"), 6)
    L.line([(x0 + 4, top + 29), (L.w / 2, top + 36), (x1 - 4, top + 29)], rgb("#7a6238"), 2.5)
    for x in (x0 + 38, L.w / 2 + 34, x1 - 60):
        L.line([(x, top), (x + 9, top + 16), (x - 4, top + 30), (x + 7, top + 48)], (24, 12, 10), 4)
    for x, s in ((x0 + 20, 30), (x1 - 26, 36), (L.w / 2 - 30, 22)):
        L.mushroom(x, top + 2, s, rgb("#ff8a5c"), rgb("#ffb37a"))
    for _ in range(18):
        L.leaf(r.uniform(x0, x1), top + r.uniform(-2, 8), r.uniform(8, 14), r.uniform(0, 6), mix(rgb("#8a5a2c"), rgb("#f0b45c"), r.random()))
    return L.done()


def trail_spring():
    """Nấm nảy 190×120, chân ở đáy giữa: mũ dẹt căng, đốm sáng, viền phát quang."""
    L = Layer(190, 120, 823)
    cx, base = L.w / 2, L.h
    stem, cap = rgb("#efe6d2"), rgb("#e2568e")
    for t in range(9):
        k = t / 8
        w = 54 - k * 12
        L.poly([(cx - w, base), (cx - w * 0.72, base - 84), (cx + w * 0.72, base - 84), (cx + w * (1 - k * 0.8), base)], mix(mix(stem, (120, 90, 110), 0.55), stem, k))
    L.dot(cx, base - 82, 132, 28, mix(cap, (50, 10, 50), 0.62))
    for i in range(21):
        a = math.pi * i / 20
        L.line([(cx, base - 84), (cx + math.cos(a) * 124, base - 82 + math.sin(a) * 25)], mix(stem, cap, 0.35), 3, 190)
    n = 30
    dome = [(cx + math.cos(math.pi + math.pi * i / n) * 150, base - 88 + math.sin(math.pi + math.pi * i / n) * 92) for i in range(n + 1)]
    for k in range(14):
        t = k / 13
        q = 1 - t * 0.7
        L.poly([(cx + (x - cx) * q - 30 * t, base - 88 + (y - base + 88) * q - 26 * t) for x, y in dome], mix(mix(cap, (70, 14, 80), 0.6), mix(cap, (255, 214, 226), 0.62), t ** 0.9))
    for x, y, s in ((-92, -118, 15), (-40, -152, 21), (30, -156, 17), (84, -128, 19), (4, -112, 13), (118, -100, 10), (-124, -98, 9)):
        L.dot(cx + x, base + y, s * 1.2, s * 0.8, rgb("#fff3cf"), 245)
        L.dot(cx + x - 2, base + y - 2, s * 0.7, s * 0.4, (255, 255, 255), 230)
    L.line([(cx - 148, base - 88), (cx - 70, base - 78), (cx, base - 75), (cx + 70, base - 78), (cx + 148, base - 88)], rgb("#ffd2ea"), 5, 220)
    r = L.r
    for _ in range(30):
        L.leaf(cx + r.uniform(-80, 80), base - r.uniform(0, 14), r.uniform(9, 18), -math.pi / 2 + r.uniform(-0.8, 0.8), mix(MOSS_D, MOSS_L, r.random()))
    return L.done()


def trail_thorns():
    """Bụi gai 160×110, lặp ngang, chân ở đáy: dây xoắn tím sẫm, gai nhọn mũi đỏ sáng."""
    L = Layer(160, 110, 824)
    r = L.r
    base = L.h
    dark, mid = rgb("#241628"), rgb("#6d3a66")

    def spike(x, y, a, s):
        px, py = math.cos(a), math.sin(a)
        L.poly([(x - py * s * 0.17, y + px * s * 0.17), (x + px * s, y + py * s), (x + py * s * 0.17, y - px * s * 0.17)], mix(mid, rgb("#d86a7a"), 0.35))
        L.poly([(x + px * s * 0.55 - py * s * 0.08, y + py * s * 0.55 + px * s * 0.08), (x + px * s, y + py * s), (x + px * s * 0.55 + py * s * 0.08, y + py * s * 0.55 - px * s * 0.08)], rgb("#ffb9a0"))

    for layer in range(3):
        for i in range(5):
            x = (i + r.uniform(-0.2, 0.2) + layer * 0.33) * L.w / 5
            hgt = r.uniform(70, 128) * (1 - layer * 0.16)
            span = r.uniform(60, 100)
            pts = [(x + span * (t / 10 - 0.5) * 1.5, base + 10 - math.sin(t / 10 * math.pi) * hgt + math.sin(t * 1.3 + i) * 6) for t in range(11)]
            tone = mix(dark, mid, layer * 0.34 + 0.08)
            L.line(pts, mix(tone, (0, 0, 0), 0.4), 17 - layer * 2)
            L.line([(a - 2, b - 3) for a, b in pts], tone, 10 - layer)
            L.line([(a - 3, b - 5) for a, b in pts], mix(tone, rgb("#e59ad0"), 0.3), 3, 170)
            for t in range(1, 10):
                a = math.atan2(pts[t + 1][1] - pts[t - 1][1], pts[t + 1][0] - pts[t - 1][0]) - math.pi / 2 + r.uniform(-0.5, 0.5)
                if t % 2 == layer % 2:
                    spike(*pts[t], a, r.uniform(26, 44))
    return L.done()


def dream_seed():
    """Hạt mơ 72×72: hạt bồ công anh phát sáng, tâm ở giữa."""
    L = Layer(72, 72, 825)
    c = L.w / 2
    L.halo(c, c, 70, rgb("#ffd1f3"), 120)
    for i in range(16):
        a = i / 16 * math.tau
        k = 50 if i % 2 == 0 else 38
        x, y = c + math.cos(a) * k, c + math.sin(a) * k
        L.line([(c, c), (x, y)], rgb("#f7e9ff"), 2.4, 220)
        L.dot(x, y, 4.6, 4.6, (255, 255, 255), 245)
        for s in (-0.16, 0.16):
            L.line([(c + math.cos(a) * k * 0.72, c + math.sin(a) * k * 0.72), (c + math.cos(a + s) * k * 1.05, c + math.sin(a + s) * k * 1.05)], rgb("#ffe6fb"), 1.6, 190)
    for q, col in ((17, "#c9579f"), (14, "#ff9bd6"), (8, "#ffe3f5")):
        L.dot(c - (17 - q) * 0.3, c - (17 - q) * 0.4, q, q, rgb(col))
    return L.done()


def seed_ghost():
    """Hạt mơ thu nhỏ cho HUD (48×48)."""
    return dream_seed().resize((48, 48), Image.LANCZOS)


def trail_shrine():
    """Miếu đom đóm 260×300, chân ở đáy: vòm đá, bệ thờ, đôi cánh khắc phát sáng."""
    L = Layer(260, 300, 826)
    r = L.r
    cx, base = L.w / 2, L.h
    d, l = rgb("#2a3f44"), rgb("#8fae9f")
    L.halo(cx, base - 300, 250, rgb("#ffd98a"), 110)
    for k, (w, h) in enumerate(((210, 26), (170, 26), (132, 24))):
        y = base - k * 26
        L.poly([(cx - w, y), (cx - w + 8, y - h), (cx + w - 8, y - h), (cx + w, y)], mix(d, l, 0.12 + k * 0.1))
        L.line([(cx - w + 9, y - h + 2), (cx + w - 9, y - h + 2)], mix(d, l, 0.75), 5, 210)
    for side in (-1, 1):
        x = cx + side * 150
        for i in range(8):
            y = base - 74 - i * 42
            j = r.uniform(-5, 5)
            L.poly([(x - 30 + j, y), (x - 27 + j, y - 39), (x + 27 + j, y - 39), (x + 30 + j, y)], mix(d, l, r.uniform(0.1, 0.42)))
            L.line([(x - 26 + j, y - 37), (x + 26 + j, y - 37)], mix(d, l, 0.8), 3, 150)
    n = 11
    for i in range(n):
        a0, a1 = math.pi + math.pi * i / n, math.pi + math.pi * (i + 0.93) / n
        L.poly([(cx + math.cos(a) * rr, base - 404 + math.sin(a) * rr * 0.98) for a, rr in ((a0, 124), (a0, 182), (a1, 182), (a1, 124))], mix(d, l, r.uniform(0.15, 0.5)))
    L.poly([(cx - 24, base - 560), (cx, base - 596), (cx + 24, base - 560), (cx, base - 530)], rgb("#ffe9a8"))
    L.halo(cx, base - 562, 60, rgb("#ffd98a"), 150)
    for side in (-1, 1):
        for k, (a, s) in enumerate(((-0.75, 92), (-0.3, 80), (0.15, 58))):
            ex, ey = cx + side * math.cos(a) * s, base - 260 + math.sin(a) * s
            mx, my = cx + side * math.cos(a - 0.35) * s * 0.62, base - 260 + math.sin(a - 0.35) * s * 0.62
            nx, ny = cx + side * math.cos(a + 0.35) * s * 0.62, base - 260 + math.sin(a + 0.35) * s * 0.62
            L.poly([(cx + side * 6, base - 260), (mx, my), (ex, ey), (nx, ny)], mix(rgb("#ffb84e"), rgb("#fff3c4"), k * 0.3), 225)
    L.poly([(cx - 46, base - 76), (cx - 34, base - 168), (cx + 34, base - 168), (cx + 46, base - 76)], mix(d, l, 0.34))
    L.poly([(cx - 58, base - 166), (cx - 50, base - 188), (cx + 50, base - 188), (cx + 58, base - 166)], mix(d, l, 0.62))
    for _ in range(90):
        side = r.choice((-1, 1))
        L.leaf(cx + side * r.uniform(110, 200), base - r.uniform(0, 470), r.uniform(10, 20), r.uniform(0, 6.2), mix(MOSS_D, MOSS_L, r.random()))
    for _ in range(5):
        L.vine(cx + r.uniform(-165, 165), base - 500, r.uniform(60, 170), MOSS_D, MOSS_L, 11)
    L.mushroom(cx - 180, base - 20, 40, rgb("#5cc4b6"), rgb("#7df5e2"))
    L.mushroom(cx + 186, base - 18, 30, rgb("#5cc4b6"), rgb("#7df5e2"))
    L.paint(8)
    return L.done()


def medal(symbol, tint, seed, n=128):
    """Bùa rừng: đồng tiền gỗ viền đồng, ký hiệu phát sáng ở giữa."""
    L = Layer(n, n, seed)
    c = L.w / 2
    r = L.r
    k = L.w / 256
    L.halo(c, c, 124 * k, rgb(tint), 90)
    L.dot(c, c + 5 * k, 101 * k, 101 * k, (6, 12, 14), 150)
    L.dot(c, c, 100 * k, 100 * k, BRASS_D)
    L.dot(c, c - 2 * k, 97 * k, 97 * k, BRASS)
    L.dot(c, c - 4 * k, 93 * k, 91 * k, BRASS_L, 120)
    L.dot(c, c, 88 * k, 88 * k, rgb("#0c1f22"))
    for i in range(14):
        L.dot(c, c - i * 0.6 * k, (86 - i * 4.6) * k, (86 - i * 4.6) * k, mix(rgb("#10282b"), mix(rgb("#1f4a4a"), rgb(tint), 0.25), i / 13))
    for i in range(12):
        a = i / 12 * math.tau
        L.dot(c + math.cos(a) * 93 * k, c + math.sin(a) * 93 * k, 3.4 * k, 3.4 * k, BRASS_L)
    symbol(L, c, k, rgb(tint), mix(rgb(tint), (255, 255, 255), 0.55), mix(rgb(tint), (6, 18, 20), 0.55))
    return L.done()


def sym_reach(L, c, k, m, l, d):
    pts = [(c - 52 * k + 104 * k * t, c + 46 * k - 88 * k * t + math.sin(t * math.pi) * 22 * k) for t in [i / 20 for i in range(21)]]
    for i in range(20):
        L.line(pts[i:i + 2], rgb("#5f9a62"), 9 * k)
    for i, s in ((4, 1), (8, -1), (12, 1), (15, -1)):
        x, y = pts[i]
        L.poly([(x - 8 * k, y), (x + s * 6 * k, y + s * 26 * k), (x + 9 * k, y - 4 * k)], l)
    x, y = pts[-1]
    for i in range(7):
        a = i / 7 * math.tau
        L.dot(x + math.cos(a) * 15 * k, y + math.sin(a) * 15 * k, 15 * k, 15 * k, mix(d, m, 0.35 + 0.5 * (i % 2)))
    L.dot(x, y, 14 * k, 14 * k, m)
    L.dot(x - 3 * k, y - 3 * k, 7 * k, 7 * k, l)


def sym_flame(L, c, k, m, l, d):
    for q, col in ((1.0, d), (0.84, m), (0.5, l), (0.26, (255, 255, 255))):
        pts = []
        for i in range(40):
            t = i / 40 * math.tau
            y = -math.cos(t)
            w = math.sin(t) * (0.62 + 0.38 * y) * (0.95 if y > 0 else 1.0 + y * 0.25)
            pts.append((c + (w * 44 + math.sin(y * 2.4) * 7) * k * q, c + (y * 60 * q + 8 + (1 - q) * 32) * k))
        L.poly(pts, col)


def sym_cat(L, c, k, m, l, d):
    L.dot(c + 2 * k, c + 14 * k, 58 * k, 38 * k, m)
    L.dot(c + 8 * k, c + 6 * k, 44 * k, 24 * k, mix(m, l, 0.4))
    hx, hy = c - 32 * k, c + 14 * k
    for s in (-1, 1):
        L.poly([(hx + s * 24 * k, hy - 4 * k), (hx + s * 20 * k, hy - 38 * k), (hx + s * 2 * k, hy - 18 * k)], m)
    L.dot(hx, hy, 28 * k, 24 * k, mix(m, l, 0.25))
    for s in (-1, 1):
        L.line([(hx + s * 6 * k, hy + 1 * k), (hx + s * 11 * k, hy + 5 * k), (hx + s * 17 * k, hy + 1 * k)], rgb("#10282b"), 3.4 * k)
    L.dot(hx, hy + 9 * k, 3.4 * k, 2.6 * k, rgb("#10282b"))
    tail = [(c + 54 * k, c + 22 * k), (c + 44 * k, c + 42 * k), (c + 14 * k, c + 50 * k), (c - 12 * k, c + 46 * k)]
    for i in range(3):
        L.line(tail[i:i + 2], l, 11 * k)
    for x, y, z in ((18, -34, 15), (42, -52, 10)):
        x, y, z = c + x * k, c + y * k, z * k
        L.line([(x, y), (x + z, y), (x, y + z), (x + z, y + z)], l, 4 * k)


def sym_wind(L, c, k, m, l, d):
    for y, a, w in ((-30, 0.0, 58), (0, 0.6, 66), (30, 1.2, 50)):
        pts = [(c + (-60 + i * 5.4) * k, c + (y + math.sin(i * 0.36 + a) * 9) * k) for i in range(int(w / 3.1))]
        for i in range(len(pts) - 1):
            L.line(pts[i:i + 2], mix(d, l, i / len(pts)), (3 + 5 * i / len(pts)) * k)
    x, y = c + 16 * k, c + 2 * k
    L.leaf(x, y, 66 * k, -0.5, m)
    L.leaf(x + 4 * k, y - 3 * k, 46 * k, -0.5, mix(m, l, 0.6))
    L.line([(x - 40 * k, y + 22 * k), (x + 34 * k, y - 18 * k)], l, 3 * k)


def sym_mirror(L, c, k, m, l, d):
    for q, col in ((1.0, d), (0.88, m), (0.62, mix(m, l, 0.5))):
        L.poly([(c + math.sin(t) * (0.5 - 0.5 * math.cos(t)) ** 0.7 * 44 * k * q, c + (-math.cos(t) * 52 - 12) * k * q + 4 * k) for t in [i / 40 * math.tau for i in range(40)]], col)
    L.dot(c - 12 * k, c + 6 * k, 7 * k, 13 * k, (255, 255, 255), 230)
    for rx, a in ((34, 230), (54, 150), (70, 90)):
        L.line([(c + math.cos(t) * rx * k, c + 52 * k + math.sin(t) * rx * 0.2 * k) for t in [i / 24 * math.pi for i in range(25)]], l, 4 * k, a)


def sym_bark(L, c, k, m, l, d):
    def sh(q):
        return [(c - 46 * k * q, c - 48 * k * q), (c, c - 60 * k * q), (c + 46 * k * q, c - 48 * k * q), (c + 42 * k * q, c + 14 * k * q), (c, c + 60 * k * q), (c - 42 * k * q, c + 14 * k * q)]
    L.poly(sh(1.0), d)
    L.poly(sh(0.9), m)
    for q in (0.7, 0.5, 0.3):
        p = sh(q)
        L.line([*p, p[0]], mix(d, m, 0.25), 5 * k)
    L.dot(c, c - 4 * k, 8 * k, 10 * k, d)
    L.leaf(c + 22 * k, c - 44 * k, 34 * k, -0.9, MOSS_L)
    L.leaf(c + 6 * k, c - 52 * k, 26 * k, -1.9, mix(MOSS_L, MOSS_D, 0.4))


def sym_moon(L, c, k, m, l, d):
    outer = [(c + math.cos(a) * 56 * k, c + math.sin(a) * 56 * k) for a in [math.pi * (0.32 + 1.36 * i / 40) for i in range(41)]]
    inner = [(c + 27 * k + math.cos(a) * 45 * k, c + math.sin(a) * 45 * k) for a in [math.pi * (1.62 - 1.24 * i / 40) for i in range(41)]]
    L.poly(outer + inner, m)
    L.poly([(x + 3 * k, y) for x, y in outer] + [(x - 9 * k, y) for x, y in inner], mix(m, l, 0.7), 210)
    for x, y, s in ((30, -18, 13), (46, 16, 8), (14, 22, 7)):
        star(L, c + x * k, c + y * k, s * k, l)


def sym_firefly(L, c, k, m, l, d):
    L.halo(c, c + 26 * k, 62 * k, m, 200)
    for s in (-1, 1):
        L.dot(c + s * 30 * k, c - 18 * k, 30 * k, 15 * k, mix(l, (170, 230, 230), 0.5), 210)
        L.dot(c + s * 24 * k, c + 2 * k, 20 * k, 10 * k, mix(l, (150, 220, 220), 0.5), 180)
        L.line([(c + s * 4 * k, c - 42 * k), (c + s * 16 * k, c - 62 * k)], l, 3.4 * k)
    L.dot(c, c - 32 * k, 14 * k, 13 * k, rgb("#4b3a2a"))
    L.dot(c, c - 8 * k, 14 * k, 24 * k, rgb("#6b5236"))
    for q, col in ((1, m), (0.7, l), (0.4, (255, 255, 255))):
        L.dot(c, c + 28 * k, 19 * k * q, 28 * k * q, col)


def star(L, x, y, s, c):
    L.poly([(x + math.cos(i / 8 * math.tau - math.pi / 2) * s * (1 if i % 2 == 0 else 0.28), y + math.sin(i / 8 * math.tau - math.pi / 2) * s * (1 if i % 2 == 0 else 0.28)) for i in range(8)], c)


def sym_blade(L, c, k, m, l, d):
    def at(u, v):
        return (c + (u + v) * 0.707 * k, c + (-u + v) * 0.707 * k)
    L.poly([at(-16, -9), at(56, -9), at(74, 0), at(56, 9), at(-16, 9)], m)
    L.poly([at(-16, 0), at(72, 0), at(56, 9), at(-16, 9)], mix(m, d, 0.5))
    L.line([at(-14, -5), at(56, -5)], l, 3 * k)
    L.line([at(-20, -25), at(-20, 25)], BRASS_L, 11 * k)
    L.line([at(-24, 0), at(-58, 0)], rgb("#6a4327"), 12 * k)
    L.dot(*at(-62, 0), 10 * k, 10 * k, BRASS_L)


def sym_lamp(L, c, k, m, l, d):
    L.halo(c, c + 6 * k, 66 * k, m, 170)
    L.line([(c + math.cos(t) * 22 * k, c - 46 * k + math.sin(t) * 20 * k) for t in [math.pi * (1 + i / 16) for i in range(17)]], BRASS_L, 6 * k)
    L.poly([(c - 26 * k, c - 30 * k), (c - 14 * k, c - 46 * k), (c + 14 * k, c - 46 * k), (c + 26 * k, c - 30 * k)], BRASS)
    L.poly([(c - 28 * k, c - 28 * k), (c + 28 * k, c - 28 * k), (c + 24 * k, c + 40 * k), (c - 24 * k, c + 40 * k)], mix(m, d, 0.35))
    for q, col in ((1, m), (0.6, l), (0.3, (255, 255, 255))):
        L.dot(c, c + (16 - 6 * q) * k, 15 * k * q, 26 * k * q, col)
    for s in (-1, 0, 1):
        L.line([(c + s * 27 * k, c - 28 * k), (c + s * 24 * k, c + 40 * k)], BRASS_D, (5 if s else 2.4) * k)
    L.poly([(c - 32 * k, c + 38 * k), (c + 32 * k, c + 38 * k), (c + 26 * k, c + 54 * k), (c - 26 * k, c + 54 * k)], BRASS)


def sym_cloak(L, c, k, m, l, d):
    L.poly([(c - 18 * k, c - 48 * k), (c + 18 * k, c - 48 * k), (c + 40 * k, c - 24 * k), (c + 56 * k, c + 50 * k), (c + 28 * k, c + 42 * k), (c, c + 56 * k), (c - 28 * k, c + 42 * k), (c - 56 * k, c + 50 * k), (c - 40 * k, c - 24 * k)], m)
    L.poly([(c, c - 34 * k), (c + 12 * k, c + 48 * k), (c, c + 56 * k), (c - 12 * k, c + 48 * k)], d)
    for s in (-1, 1):
        L.line([(c + s * 22 * k, c - 20 * k), (c + s * 32 * k, c + 40 * k)], mix(m, d, 0.6), 5 * k)
        L.leaf(c + s * 20 * k, c - 36 * k, 40 * k, math.pi / 2 - s * 1.0, mix(MOSS_L, m, 0.3))
    L.dot(c, c - 38 * k, 10 * k, 10 * k, BRASS_L)
    L.dot(c, c - 38 * k, 5 * k, 5 * k, rgb("#7df5e2"))


def dust_icon():
    L = Layer(48, 48, 871)
    c = L.w / 2
    L.halo(c, c, 44, rgb("#8fe9ff"), 130)
    for x, y, s in ((-6, 6, 30), (22, -20, 16), (22, 24, 11), (-26, -24, 11)):
        star(L, c + x, c + y, s, rgb("#c9f6ff"))
        star(L, c + x, c + y, s * 0.55, (255, 255, 255))
    return L.done()


CHARM_ART = {
    "charm_reach": (sym_reach, "#ff8fa8"), "charm_oil": (sym_flame, "#5fd8ff"), "charm_nap": (sym_cat, "#f2b06a"), "charm_wind": (sym_wind, "#9be08a"),
    "charm_mirror": (sym_mirror, "#6fc4ff"), "charm_bark": (sym_bark, "#c79a66"), "charm_moon": (sym_moon, "#ffe08f"), "charm_firefly": (sym_firefly, "#ffd45e"),
    "forge_blade": (sym_blade, "#b9d8e6"), "forge_lamp": (sym_lamp, "#ffb649"), "forge_cloak": (sym_cloak, "#4f9a72"),
}


def charm_job(name):
    fn, tint = CHARM_ART[name]
    return medal(fn, tint, 880)


UI = {"heart_full": lambda: heart(True), "heart_empty": lambda: heart(False),
      "oil_frame": lambda: frame(300, 44), "boss_frame": lambda: frame(940, 52), "parchment": parchment, "title": title_art, "seed": seed_ghost, "dust": dust_icon,
      **{n: partial(charm_job, n) for n in CHARM_ART}}
PARTS = {"dapple": dapple, "sun_shaft": sun_shaft, "glow": glow, "puff": puff, "leaf": leaf, "slash_arc": slash_arc, "hit_burst": hit_burst}


def bark(L, x0, x1, y0, y1, dark, light):
    """Vỏ gỗ nằm ngang từ `y0` tới `y1`: tối dần xuống dưới, thớ uốn dọc cành, vài mắt gỗ."""
    r = L.r
    h = y1 - y0
    for k in range(int(h / 4) + 1):
        t = k * 4 / h
        L.d.rectangle((x0, y0 + k * 4, x1, y0 + k * 4 + 4), fill=(*mix(mix(dark, light, 0.62), mix(dark, (0, 0, 0), 0.35), min(1, t ** 0.8)), 255))
    span = L.w
    for _ in range(int(h * 0.9)):
        t = r.random()
        x, ln, ph = r.uniform(0, span), r.uniform(90, 420), r.random() * 6
        y = y0 + h * t
        pts = [(x + ln * i / 10, y + math.sin(ph + i * 0.5) * 5) for i in range(11)]
        pts = [p for p in pts if x0 <= p[0] <= x1] if x1 < span else pts
        if len(pts) > 1:
            c = mix(dark, light, max(0, 0.95 - t) * r.uniform(0.3, 1)) if r.random() < 0.5 else mix(dark, (0, 0, 0), 0.5)
            L.line(pts, c, r.uniform(2, 6), 190)
    for _ in range(max(1, int((x1 - x0) / 420))):
        x, y = r.uniform(x0 + 50, x1 - 50), y0 + h * r.uniform(0.35, 0.65)
        for k in range(5):
            L.dot(x, y, 36 - k * 7, 20 - k * 4, mix(dark, light, 0.15 + 0.5 * (k % 2)), 220)


WOOD_D, WOOD_L = rgb("#1d2422"), rgb("#6f8272")
BOUGH_LEAF_D, BOUGH_LEAF_L = rgb("#0f3a34"), rgb("#6fc08a")


def bough_moss(L, x0, x1, top):
    r = L.r
    turf_span(L, x0, x1, top)
    for _ in range(int((x1 - x0) / 70)):
        L.foliage(r.uniform(x0 + 20, x1 - 20), top + r.uniform(66, 96), r.uniform(34, 70), r.uniform(18, 34), BOUGH_LEAF_D, BOUGH_LEAF_L, 46, 15)
    for _ in range(int((x1 - x0) / 190)):
        L.vine(r.uniform(x0 + 20, x1 - 20), top + 80, r.uniform(80, 230), BOUGH_LEAF_D, MOSS_L, 11)


def bough_mid():
    """Thân cành lớn 512 px lặp ngang: 32 px rêu phía trên, gỗ dày khoảng 62 px, lá và dây rủ dưới."""
    L = Layer(512, 210, 831)
    top = 32 * SS
    bark(L, 0, L.w, top, top + 62 * SS, WOOD_D, WOOD_L)
    bough_moss(L, 0, L.w, top)
    L.paint(9)
    return L.done()


def bough_end():
    """Đầu cành bên phải 180 px (mép phải của khối ở x=140): thuôn nhỏ, trổ chùm lá."""
    L = Layer(180, 210, 832)
    top, x1 = 32 * SS, 140 * SS
    bark(L, 0, x1, top, top + 62 * SS, WOOD_D, WOOD_L)
    n = 20
    pts = [(0, top)] + [(x1, top)] + [(x1 * (1 - i / n), top + (22 + 40 * (i / n) ** 0.6) * SS) for i in range(n + 1)]
    mask = Image.new("L", L.im.size, 0)
    ImageDraw.Draw(mask).polygon(pts, fill=255)
    L.im.putalpha(mask)
    L.d = ImageDraw.Draw(L.im)
    # Lớp lặp ngang nên lá không được chạm mép trái.
    turf_span(L, 12, x1, top)
    for x, y, rx, ry in ((x1 - 20, top + 60, 66, 36), (x1 - 90, top + 90, 60, 34), (x1 + 6, top + 30, 44, 26)):
        L.foliage(x, y, rx, ry, BOUGH_LEAF_D, BOUGH_LEAF_L, 90, 16)
    L.vine(x1 - 40, top + 80, 190, BOUGH_LEAF_D, MOSS_L, 11)
    L.paint(9)
    return L.done()


def bough_leaves():
    """Vòm lá sau cành 640×400: tối ở lõi, sáng ở chóp, mép rời rạc."""
    L = Layer(640, 400, 833)
    r = L.r
    for i in range(34):
        a, q = r.random() * math.tau, math.sqrt(r.random())
        x, y = L.w / 2 + math.cos(a) * 440 * q, L.h / 2 + math.sin(a) * 230 * q
        rx = r.uniform(80, 150)
        L.foliage(x, y, rx, rx * 0.55, mix(BOUGH_LEAF_D, (4, 20, 26), 0.45), mix(BOUGH_LEAF_L, BOUGH_LEAF_D, 0.35), 150, 22)
    L.paint(9)
    return L.done()


def bough_trunk():
    """Thân cây cổ thụ 230 px lặp dọc 512 px: vẽ như khúc gỗ nằm rồi dựng đứng."""
    L = Layer(512, 230, 834)
    bark(L, 0, L.w, 0, L.h, mix(WOOD_D, (6, 24, 30), 0.35), mix(WOOD_L, WOOD_D, 0.3))
    for _ in range(12):
        L.foliage(L.r.uniform(0, L.w), L.r.uniform(20, L.h - 20), L.r.uniform(24, 60), L.r.uniform(12, 26), MOSS_D, mix(MOSS_D, MOSS_L, 0.6), 34, 10)
    L.paint(8)
    # Mép thân gồ ghề, lặp đúng chu kỳ; hai bên tối dần cho tròn khối.
    a = np.asarray(L.im).astype(np.float32).copy()
    xs = np.arange(L.w) / L.w * math.tau
    ys = np.arange(L.h)[:, None]
    low = 20 + 9 * np.sin(xs * 2 + 1) + 5 * np.sin(xs * 7) + 3 * np.sin(xs * 19)
    high = L.h - 20 - 9 * np.sin(xs * 3) - 5 * np.sin(xs * 8 + 2) - 3 * np.sin(xs * 17)
    a[..., 3] *= np.clip((ys - low) / 2, 0, 1) * np.clip((high - ys) / 2, 0, 1)
    a[..., :3] *= (0.45 + 0.55 * np.sin(ys / L.h * math.pi) ** 0.6)[..., None]
    L.im = Image.fromarray(a.astype(np.uint8), "RGBA")
    return L.done().transpose(Image.ROTATE_270)


THICK_D, THICK_L = rgb("#071a1c"), rgb("#2f6a55")


def frond(L, x, y, ang, size, dark, light):
    """Một tàu dương xỉ: cuống cong rủ ở ngọn, lá chét thon dần hai bên."""
    r = L.r
    n = 34
    side = 1 if math.cos(ang) >= 0 else -1
    a = ang
    for i in range(n):
        t = i / n
        a += side * 0.05 * (0.25 + t * 1.5)
        nx, ny = x + math.cos(a) * size / n, y + math.sin(a) * size / n
        c = mix(dark, light, 0.15 + t * 0.7 + r.uniform(-0.08, 0.08))
        ln = size * 0.24 * math.sin(math.pi * min(1, 0.16 + t * 0.86)) ** 0.8 + 5
        for q in (-1, 1):
            b = a + q * (1.05 - t * 0.3)
            wx, wy = math.cos(a) * ln * 0.13, math.sin(a) * ln * 0.13
            tip = (nx + math.cos(b) * ln, ny + math.sin(b) * ln + ln * 0.12)
            mid = (nx + math.cos(b) * ln * 0.45, ny + math.sin(b) * ln * 0.45)
            L.poly([(nx - wx, ny - wy), (mid[0] - wx, mid[1] - wy), tip, (mid[0] + wx, mid[1] + wy), (nx + wx, ny + wy)],
                   mix(c, light, 0.22) if q * side < 0 else c)
        L.line([(x, y), (nx, ny)], mix(dark, light, 0.5), size * 0.018 * (1 - t) + 2)
        x, y = nx, ny


def fern_clump(L, x, y, size, dark, light, count=7):
    r = L.r
    order = sorted(range(count), key=lambda k: -abs(k - (count - 1) / 2))
    for k in order:
        u = (k / (count - 1) - 0.5) * 2
        frond(L, x + u * size * 0.05, y, -math.pi / 2 + u * 1.05 + r.uniform(-0.08, 0.08), size * r.uniform(0.8, 1.05), dark, mix(light, dark, r.uniform(0, 0.35)))


def thicket_fill():
    """Lòng khối rừng rậm (512×512, lặp hai chiều): lá chồng lá gần như đen, vài cành chìm."""
    n = 512
    L = Layer(n, n, 851)
    r = L.r
    L.im = Image.new("RGBA", (L.w, L.h * 3), (*THICK_D, 255))
    L.d = ImageDraw.Draw(L.im)

    def each(fn):
        for k in range(3):
            fn(k * L.h)

    for _ in range(15):
        x, y, a = r.uniform(0, L.w), r.uniform(0, L.h), r.uniform(0, math.tau)
        pts = [(x, y)]
        for _ in range(12):
            a += r.uniform(-0.3, 0.3)
            x, y = x + math.cos(a) * 44, y + math.sin(a) * 44
            pts.append((x, y))
        c = mix(THICK_D, rgb("#4a5a4c"), r.uniform(0.15, 0.4))
        for i in range(len(pts) - 1):
            each(lambda o, i=i, c=c: L.line([(q[0], q[1] + o) for q in pts[i:i + 2]], c, 15 * (1 - i / 15), 220))
    for _ in range(1500):
        x, y, s, a = r.uniform(0, L.w), r.uniform(0, L.h), r.uniform(16, 38), r.uniform(-0.6, 3.7)
        c = mix(THICK_D, THICK_L, r.random() ** 2.4 * 0.42)
        each(lambda o: L.leaf(x, y + o, s, a, c, 225))
    return L.im.crop((0, L.h, L.w, L.h * 2)).resize((n, n), Image.LANCZOS)


def thicket_clump(seed, w=360, h=250):
    """Chùm lá viền khối rậm: nhiều vòm nhỏ chồng nhau, chóp bắt sáng trăng."""
    L = Layer(w, h, seed)
    r = L.r
    cx, cy = L.w / 2, L.h / 2
    lobes = []
    for _ in range(34):
        a, q = r.random() * math.tau, math.sqrt(r.random())
        lobes.append((cx + math.cos(a) * L.w * 0.31 * q, cy + math.sin(a) * L.h * 0.27 * q, r.uniform(48, 92)))
    lobes.sort(key=lambda v: v[1])
    for i, (x, y, rx) in enumerate(lobes):
        t = i / len(lobes)
        L.foliage(x, y, rx, rx * 0.62, mix(THICK_D, BOUGH_LEAF_D, 0.35 + 0.4 * t), mix(BOUGH_LEAF_D, BOUGH_LEAF_L, 0.4 + 0.42 * r.random()), 110, 19)
    L.paint(8)
    return L.done()


def thicket_hang():
    """Rễ và dây leo rủ dưới trần rậm, 300×300; mép trên khuất trong lá."""
    L = Layer(300, 300, 855)
    r = L.r
    for _ in range(8):
        x = r.uniform(110, L.w - 110)
        ln, w = r.uniform(170, 520), r.uniform(7, 15)
        pts, a = [(x, -10)], math.pi / 2
        for _ in range(14):
            a += r.uniform(-0.24, 0.24) + (math.pi / 2 - a) * 0.25
            pts.append((pts[-1][0] + math.cos(a) * ln / 14, pts[-1][1] + math.sin(a) * ln / 14))
        c = mix(rgb("#1a1f1c"), rgb("#6b6248"), r.random() * 0.6)
        for i in range(len(pts) - 1):
            L.line(pts[i:i + 2], c, w * (1 - i / 16))
            L.line([(q[0] - w * 0.2, q[1]) for q in pts[i:i + 2]], mix(c, BOUGH_LEAF_L, 0.35), w * 0.25 * (1 - i / 16), 150)
    for _ in range(7):
        L.vine(r.uniform(90, L.w - 90), 0, r.uniform(120, 440), BOUGH_LEAF_D, mix(BOUGH_LEAF_L, MOSS_L, r.random()), 13)
    for _ in range(6):
        L.foliage(r.uniform(110, L.w - 110), r.uniform(8, 40), r.uniform(50, 90), r.uniform(26, 44), THICK_D, mix(BOUGH_LEAF_D, BOUGH_LEAF_L, 0.5), 70, 17)
    return L.done()


def root_wall():
    """Vách rễ đan dày 240×430 (F37): từng rễ là một khối tròn có độ sâu, che và đổ bóng lên nhau.

    Gỗ ấm, đặc, khác hẳn chùm lá, để nhìn là biết không qua được.
    """
    L = Layer(240, 430, 861)
    r = L.r
    W, H = L.w, L.h
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    depth = np.full((H, W), -1e3, np.float32)
    lum = np.zeros((H, W), np.float32)
    grain = noise(W, H, 40, L.np, 3)
    knots = noise(W, H, 7, L.np, 3)

    def root(x0, x1, y0, y1, w, z, tone, wob, taper=True, flare=0.0):
        """Một rễ đi từ (x0,y0) tới (x1,y1); `z` là lớp trước sau, đầu nhọn thì chui dần vào trong."""
        nonlocal depth, lum
        t = np.clip((yy - y0) / (y1 - y0), 0, 1)
        ph, f = r.random() * 6, r.uniform(5, 8)
        e = t * t * (3 - 2 * t)
        cx = x0 + (x1 - x0) * e + np.sin(ph + t * f) * wob + np.sin(ph * 2 + t * f * 2.7) * wob * 0.3
        cx = W / 2 + (cx - W / 2) * (1 + flare * np.abs(2 * t - 1) ** 2.2)
        slope = np.gradient(cx, axis=0)
        k = w / 2 * (1 + 0.16 * np.sin(ph + t * 11) + 0.22 * (knots - 0.5))
        if taper:
            k = k * np.clip(np.minimum(t, 1 - t) * 6, 0.02, 1) ** 0.6
        k = k * np.sqrt(1 + slope**2)
        u = (xx - cx) / np.maximum(k, 0.5)
        inside = (np.abs(u) < 1) & (yy >= y0) & (yy <= y1)
        rise = np.sqrt(np.clip(1 - u**2, 0, 1))
        d = z + rise * w * 0.42 - (12 * (1 - np.clip(np.minimum(t, 1 - t) * 6, 0, 1)) if taper else 0)
        # Thớ gỗ chạy dọc theo thân: nhiễu lấy theo toạ độ ngang của rễ.
        fib = np.sin(u * 9 + ph * 5 + np.sin(t * 26 + ph) * 0.9 + grain * 5) * 0.5 + 0.5
        lit = 0.2 + 0.8 * np.clip(rise * 0.62 - u * 0.52, 0, 1)
        val = tone * lit * (0.76 + 0.24 * fib) * (0.86 + 0.28 * grain)
        win = inside & (d > depth)
        depth = np.where(win, d, depth)
        lum = np.where(win, val, lum)

    m = 118
    span = W - 2 * m
    for i in range(8):
        x = m + span * i / 7
        root(x, x + r.uniform(-14, 14), -30, H + 30, 78, 0, 0.42, 12, False, 0.42)
    for i in range(6):
        a, b = r.uniform(m - 12, W - m + 12), r.uniform(m - 12, W - m + 12)
        y = r.uniform(-60, H * 0.4)
        root(a, b, y, y + r.uniform(380, 620), r.uniform(26, 40), 16, 0.68, 20)
    order = [2, 0, 3, 1]
    for i in range(4):
        root(m + span * i / 3, m + span * order[i] / 3, -40, H + 40, r.uniform(50, 66), 26 + 7 * (i % 2), r.uniform(0.82, 1.0), 14, False, 0.5)
    for _ in range(6):
        a, b = r.uniform(m - 16, W - m + 16), r.uniform(m - 16, W - m + 16)
        y = r.uniform(20, H * 0.66)
        root(a, b, y, y + r.uniform(200, 380), r.uniform(13, 22), 50, 0.95, 18)
    for side in (-1, 1):  # rễ con uốn ra ngoài mép rồi chui lại vào lá, để hai bên không thẳng
        for y in (H * 0.12, H * 0.36, H * 0.58):
            x = W / 2 + side * (span / 2 + r.uniform(8, 26))
            root(x, x + side * r.uniform(6, 30), y + r.uniform(-20, 20), y + r.uniform(230, 330), r.uniform(18, 30), 8, r.uniform(0.6, 0.85), r.uniform(16, 26))
    solid = depth > -900
    # Bóng ở khe: chỗ thấp hơn hẳn vùng quanh nó thì tối.
    ao = np.zeros((H, W), np.float32)
    for rad in (5, 13):
        around = _blur(np.where(solid, depth, 0), rad)
        ao += np.clip((around - depth) / 20, 0, 1)
    lum = lum * (1 - 0.62 * np.clip(ao, 0, 1))
    dark, mid, light = (np.array(rgb(c), np.float32) for c in ("#120d0d", "#6e4c31", "#dcb27c"))
    v = np.clip(lum * 1.12, 0, 1)[..., None]
    col = np.where(v < 0.5, dark + (mid - dark) * v * 2, mid + (light - mid) * (v - 0.5) * 2)
    out = np.zeros((H, W, 4), np.uint8)
    out[..., :3] = np.clip(col, 0, 255)
    out[..., 3] = solid * 255
    L.im = Image.fromarray(out, "RGBA")
    L.d = ImageDraw.Draw(L.im)
    # Rêu bám và tán lá ở hai đầu: mảng rễ mọc ra từ khối rậm, không có vết cắt.
    for y, n in ((26, 16), (H - 30, 16)):
        for _ in range(n):
            L.foliage(r.uniform(34, W - 34), y + r.uniform(-22, 26), r.uniform(28, 46), r.uniform(16, 26), THICK_D, mix(BOUGH_LEAF_D, BOUGH_LEAF_L, 0.45), 46, 14)
    for _ in range(4):
        L.foliage(r.uniform(m, W - m), r.uniform(H * 0.2, H * 0.8), r.uniform(12, 22), r.uniform(6, 11), MOSS_D, mix(MOSS_D, MOSS_L, 0.5), 18, 8)
    return L.done()


def _blur(a, rad):
    """Làm mờ mảng số thực (Pillow không làm mờ ảnh kiểu F)."""
    x = np.arange(-rad * 2, rad * 2 + 1)
    k = np.exp(-(x**2) / (2 * rad**2))
    k /= k.sum()
    p = np.pad(a, rad * 2, mode="edge")
    p = np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 0, p)
    return np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 1, p).astype(np.float32)


def under_bush():
    """Bụi thấp mọc sau lưng nhân vật (420×240), chân bụi ở đáy ảnh."""
    L = Layer(420, 240, 856)
    r = L.r
    for i in range(18):
        t = i / 17
        x = L.w / 2 + r.uniform(-1, 1) * L.w * 0.33
        y = L.h - 40 - (1 - abs(x / L.w - 0.5) * 2) * L.h * 0.5 * (1 - t)
        rx = r.uniform(50, 96)
        L.foliage(x, y, rx, rx * 0.6, mix(THICK_D, BOUGH_LEAF_D, 0.5), mix(BOUGH_LEAF_D, BOUGH_LEAF_L, r.uniform(0.35, 0.7)), 100, 19)
    for dx in (-0.27, 0.24):
        fern_clump(L, L.w * (0.5 + dx), L.h - 2, r.uniform(170, 220), rgb("#12383a"), rgb("#5fae7a"), 6)
    solid = L.im.getchannel("A")
    for _ in range(60):
        x, y = L.w / 2 + r.uniform(-0.36, 0.36) * L.w, L.h * r.uniform(0.2, 0.75)
        if solid.getpixel((int(x), int(y))) < 250 or r.random() < 0.6:
            continue
        L.dot(x, y, 6, 6, r.choice((rgb("#ffe9a6"), rgb("#f2a7b5"), rgb("#9ff0e2"))), 235)
    L.paint(8)
    return L.done()


def under_fern():
    """Khóm dương xỉ cao và nấm (420×260), chân ở đáy ảnh."""
    L = Layer(420, 260, 857)
    r = L.r
    for dx, s, c in ((0.0, 380, 9), (-0.14, 230, 6), (0.16, 210, 6)):
        fern_clump(L, L.w * (0.5 + dx), L.h - 2, s, rgb("#0f3234"), rgb("#6cbf86"), c)
    for dx, s in ((-0.24, 50), (-0.17, 34), (0.25, 44)):
        L.mushroom(L.w * (0.5 + dx), L.h - 4, s, rgb("#5cc4b6"), rgb("#7df5e2"))
    L.paint(8)
    return L.done()


def snug(im):
    """Cắt viền trong suốt (giữ cỡ chẵn cho normal nửa cỡ): viền ấy vẫn tốn công chiếu sáng lúc vẽ."""
    x0, y0, x1, y1 = im.getchannel("A").point(lambda a: 255 if a > 4 else 0).getbbox()
    x0, y0 = x0 // 2 * 2, y0 // 2 * 2
    return im.crop((x0, y0, x0 + (x1 - x0 + 1) // 2 * 2, y0 + (y1 - y0 + 1) // 2 * 2))


def save(im, rel, quality=84):
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, "WEBP", quality=quality, method=6, exact=False)
    print(f"{rel} {im.size} {os.path.getsize(path) // 1024}KB")


OUT = sys.argv[1] if len(sys.argv) > 1 else ROOT

BACKGROUNDS = {
    "bg_sky": sky, "bg_mountains": mountains, "bg_far_trees": far_trees, "bg_fog": fog_band,
    "bg_mid_trees": mid_trees, "bg_near_trees": near_trees, "bg_rays": rays, "fg_canopy": foreground, "fg_grass": fg_grass,
}
LIT = {
    "forest_ground": ground, "forest_underside": underside, "forest_wall": wall,
    "forest_platform_300": lambda: platform(300), "forest_platform_400": lambda: platform(400),
    "forest_platform_500": lambda: platform(500), "crystal_post": lantern_post, "campfire": campfire, "forest_gate": gate,
    "forest_island": island, "hazard_crystal": hazard_crystal, "hazard_log": hazard_log, "journal_page": journal,
    "earth_body": earth_body, "earth_side": earth_side, "trail_lift": trail_lift, "trail_rot": trail_rot,
    "trail_spring": trail_spring, "trail_thorns": trail_thorns, "dream_seed": dream_seed, "trail_shrine": trail_shrine,
    "bough_mid": bough_mid, "bough_end": bough_end, "bough_leaves": bough_leaves, "bough_trunk": bough_trunk,
    "thicket_fill": thicket_fill, "thicket_clump_a": lambda: snug(thicket_clump(852)), "thicket_clump_b": lambda: snug(thicket_clump(853, 300, 210)),
    "thicket_clump_c": lambda: snug(thicket_clump(854, 420, 230)), "thicket_hang": lambda: snug(thicket_hang()), "root_wall": lambda: snug(root_wall()), "under_bush": lambda: snug(under_bush()), "under_fern": lambda: snug(under_fern()),
}


def job(name):
    if name in BACKGROUNDS:
        save(BACKGROUNDS[name](), f"backgrounds/evernight/{name}_albedo.webp")
    elif name in UI:
        save(UI[name](), f"ui/{name}.webp", 90)
    elif name in PARTS:
        save(PARTS[name](), f"sprites/evernight/{name}.webp", 90)
    else:
        im = LIT[name]()
        save(im, f"sprites/evernight/{name}_albedo.webp", 88)
        n = normal_from(im)
        save(n.resize((max(1, n.width // 2), max(1, n.height // 2))), f"sprites/evernight/{name}_normal.webp", 88)


if __name__ == "__main__":
    from multiprocessing import Pool

    with Pool(4) as p:
        p.map(job, sys.argv[2:] or [*BACKGROUNDS, *LIT, *UI, *PARTS], chunksize=1)
