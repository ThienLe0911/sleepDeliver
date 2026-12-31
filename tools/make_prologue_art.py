#!/usr/bin/env python3
"""Dựng sáu tranh chuyện mở đầu (F38), mỗi tranh 1600×900, và hai lớp tiền cảnh dùng chung.

Rừng ghép từ chính các lớp nền của game nên cùng một thế giới; nhân vật lấy từ bộ hình của người chơi
(tools/art/user_poses.py, F40), riêng cuốn sổ vẽ ở tools/art/prologue_cast.js.
Cách dùng: PW_CHROMIUM_PATH=... python3 tools/make_prologue_art.py [số cảnh...]
Cần: Node, Playwright, Pillow, numpy.
"""
import math
import os
import random
import subprocess
import sys
import tempfile
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "art")]
from art_matte import UP, cut, unveil  # noqa: E402
from user_poses import POSES  # noqa: E402

PUB = os.path.join(HERE, "..", "public", "assets")
OUT = os.path.join(PUB, "ui", "prologue")
W, H = 1600, 900
CAST_SCALE = 1.5
GOLEM = 830  # chiều cao Thạch Vệ trong tranh 2, px
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
CAST = {}


def asset(rel):
    return Image.open(os.path.join(PUB, rel)).convert("RGBA")


def bg(name):
    return asset(f"backgrounds/evernight/{name}_albedo.webp")


def part(name):
    return asset(f"sprites/evernight/{name}_albedo.webp")


def tint(im, mul, add=(0, 0, 0), sat=1.0):
    a = np.asarray(im).astype(np.float32)
    c = a[..., :3]
    grey = c.mean(-1, keepdims=True)
    c = (grey + (c - grey) * sat) * np.array(mul, np.float32) + np.array(add, np.float32)
    return Image.fromarray(np.dstack([np.clip(c, 0, 255), a[..., 3:]]).astype(np.uint8), "RGBA")


class Scene:
    def __init__(self, seed):
        self.c = Image.new("RGBA", (W, H), (0, 0, 0, 255))
        self.r = random.Random(seed)
        self.light = np.zeros((H, W, 3), np.float32)

    def put(self, im, x, y, scale=1.0, blur=0, flip=False, alpha=1.0):
        im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
        if flip:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        if blur:
            im = im.convert("RGBa").filter(ImageFilter.GaussianBlur(blur)).convert("RGBA")
        if alpha < 1:
            im.putalpha(im.getchannel("A").point(lambda v: int(v * alpha)))
        full = Image.new("RGBA", (W, H))
        full.paste(im, (round(x), round(y)))
        self.c.alpha_composite(full)

    def strip(self, im, y, scale, offset=0, **kw):
        """Lớp lặp ngang phủ hết bề rộng tranh."""
        w = im.width * scale
        x = -(offset % w)
        while x < W:
            self.put(im, x, y, scale, **kw)
            x += w

    def actor(self, name, x, floor, k, flip=False, mul=None):
        im = CAST[name]
        s = k / CAST_SCALE
        ox = (380 if not flip else 760 - 380) * k
        self.put(im if mul is None else tint(im, mul), x - ox, floor - 540 * k, s, flip=flip)

    def glow(self, x, y, r, col, power=2.2):
        self.light += (np.clip(1 - np.hypot(XX - x, YY - y) / r, 0, 1) ** power)[..., None] * np.array(col, np.float32)

    def flies(self, n, y0, y1, col=(255, 224, 130)):
        for _ in range(n):
            self.glow(self.r.uniform(30, W - 30), self.r.uniform(y0, y1), self.r.uniform(5, 17), col)

    def shade(self, x, y, rx, ry, k):
        """Bóng mềm hình bầu dục."""
        a = np.asarray(self.c).astype(np.float32).copy()
        m = np.clip(1 - np.hypot((XX - x) / rx, (YY - y) / ry), 0, 1) ** 1.4 * k
        a[..., :3] *= (1 - m)[..., None]
        self.c = Image.fromarray(a.astype(np.uint8), "RGBA")

    def ground(self, floor, mul=(1, 1, 1)):
        g = tint(part("forest_ground"), mul)
        for x in range(-40, W, g.width - 1):
            self.put(g, x, floor - 32)
        d = ImageDraw.Draw(self.c)
        d.rectangle((0, floor + 88, W, H), fill=(*(round(v * m) for v, m in zip((13, 26, 30), mul)), 255))
        self.floor = floor

    def grass(self, mul=(1, 1, 1)):
        self.strip(tint(bg("fg_grass"), mul), self.floor - 58, 1.0, 300)

    def done(self, vignette=0.62, dim_low=0.62, gamma=1.0):
        a = np.asarray(self.c.convert("RGB")).astype(np.float32)
        a = 255 - (255 - a) * (255 - np.clip(self.light, 0, 255)) / 255
        v = 1 - vignette * np.clip(np.hypot((XX - W / 2) / W, (YY - H * 0.45) / H) * 1.5 - 0.3, 0, 1)
        low = 1 - dim_low * np.clip((YY - H * 0.72) / (H * 0.28), 0, 1) ** 0.8  # chỗ cho chữ
        a = 255 * (a / 255) ** gamma * (v * low)[..., None]
        return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def grove(x0, x1, mul, side):
    """Một đoạn cây gần, mép phía trong mờ dần để không lộ vết cắt."""
    im = tint(bg("bg_near_trees"), mul).crop((x0, 0, x1, 1000))
    t = np.arange(im.width) / im.width
    k = np.clip((1 - t if side < 0 else t) / 0.22, 0, 1) ** 1.3
    a = np.asarray(im.getchannel("A")).astype(np.float32) * k[None, :]
    im.putalpha(Image.fromarray(a.astype(np.uint8)))
    return im


def sky(s, mul, sat=1.0, moon=None, left=0):
    """`moon`: None giữ trăng tròn có sẵn; 0..1 là phần bị khuyết."""
    im = bg("bg_sky")
    if moon is not None:
        a = np.asarray(im).astype(np.float32).copy()
        cx, cy, r = 870, 172, 70
        yy, xx = np.mgrid[0:im.height, 0:im.width]
        d = np.hypot(xx - cx + r * 2 * (1 - moon) * 0.62, yy - cy + r * 0.2)
        ring = np.hypot(xx - cx, yy - cy)
        shadow = a[(ring > r * 1.12) & (ring < r * 1.25), :3].mean(0)
        dark = np.clip((r - d) / 2.5 + 0.5, 0, 1) * np.clip((r - np.hypot(xx - cx, yy - cy)) / 2 + 1.5, 0, 1)
        a[..., :3] = a[..., :3] * (1 - dark[..., None]) + shadow * dark[..., None]
        im = Image.fromarray(a.astype(np.uint8), "RGBA")
    s.strip(tint(im, mul, sat=sat), 0, 1.25, left)


def scene_1():
    """Ngày xưa, khu rừng này cũng biết ngủ."""
    s = Scene(1)
    sky(s, (0.72, 0.74, 1.05))
    s.strip(tint(bg("bg_mountains"), (0.62, 0.68, 1.0)), 190, 1.2, -60)
    s.strip(tint(bg("bg_far_trees"), (0.5, 0.6, 0.92)), 150, 0.85, 200)
    s.strip(bg("bg_fog"), 440, 1.6, 100, alpha=0.6)
    s.strip(tint(bg("bg_mid_trees"), (0.42, 0.52, 0.8)), -60, 0.92, 480)
    s.strip(bg("bg_fog"), 560, 1.4, 700, alpha=0.5)
    s.ground(760, (0.62, 0.7, 1.0))
    s.put(tint(part("under_fern"), (0.6, 0.75, 1.0)), 150, 660, 0.9)
    s.put(tint(part("under_bush"), (0.6, 0.75, 1.0)), 1180, 650, 1.0)
    for x, y, k in ((330, 742, 0.72), (455, 752, 0.5), (1130, 748, 0.8), (1010, 755, 0.52), (1265, 756, 0.44)):
        s.actor("wisp_sleep", x, y - 8, k)
        s.glow(x, y - 60 * k, 190 * k, (70, 130, 190))
    s.grass((0.6, 0.75, 1.0))
    s.glow(1088, 215, 420, (70, 90, 150), 2.6)
    s.flies(46, 380, 760, (255, 214, 140))
    return s.done()


def scene_2():
    """Thạch Vệ thề không nhắm mắt; cả rừng thức theo."""
    s = Scene(2)
    sky(s, (0.92, 0.42, 0.62), 0.9)
    s.strip(tint(bg("bg_mountains"), (0.62, 0.34, 0.5)), 230, 1.2, -60)
    s.strip(tint(bg("bg_far_trees"), (0.5, 0.26, 0.4)), 140, 0.88, 520, blur=1)
    s.strip(tint(bg("bg_fog"), (1.0, 0.5, 0.5)), 420, 1.7, 0, alpha=0.7)
    # Thạch Vệ khổng lồ, ngược sáng: phóng to rồi làm mềm, chỉ giữ hình khối và lõi hổ phách.
    sheet_name, box, opts = POSES["golem_big"]
    g = cut(sheet_name, box, **opts)
    top = g.getbbox()[1]
    q = GOLEM / (g.height - top)
    big = g.resize((round(g.width * q), round(g.height * q)), Image.BICUBIC).convert("RGBa").filter(ImageFilter.GaussianBlur(1.6)).convert("RGBA")
    spot = lambda x, y: (gx + (x - box[0]) * UP * q, gy + (y - box[1]) * UP * q)
    a = np.asarray(big).astype(np.float32)
    hot = np.clip((a[..., 0] - a[..., 2] * 1.15 - 105) / 90, 0, 1) * np.clip((a[..., 0] - 170) / 60, 0, 1)
    body = a[..., :3] * np.array((0.36, 0.2, 0.32)) + np.array((10, 4, 14))
    body = body * (1 - hot[..., None]) + np.array((255, 190, 84)) * hot[..., None]
    big = Image.fromarray(np.dstack([np.clip(body, 0, 255), a[..., 3]]).astype(np.uint8), "RGBA")
    gx, gy = round(800 - big.width / 2), round(40 - top * q)
    s.put(big, gx, gy)
    s.strip(tint(bg("bg_fog"), (1.0, 0.46, 0.46)), 530, 1.7, 900, alpha=0.85)
    s.put(grove(0, 860, (0.3, 0.2, 0.32), -1), -330, -150, 0.95)
    s.put(grove(1180, 2048, (0.3, 0.2, 0.32), 1), 1000, -150, 0.95)
    s.ground(772, (0.6, 0.42, 0.58))
    for x, k in ((520, 1.0), (700, 0.7), (900, 0.95)):
        s.put(tint(part("under_bush"), (0.3, 0.2, 0.3)), x, 772 - 96 * k, k)
    s.grass((0.6, 0.36, 0.5))
    ox, oy = spot(213, 297)
    s.glow(ox, oy, 380, (170, 70, 16), 2.2)
    s.glow(ox, oy, 70, (190, 120, 50), 1.8)
    s.glow(*spot(211, 200), 90, (190, 100, 30))
    # Rừng thức: từng cặp mắt mở trong tán tối.
    for _ in range(26):
        side = s.r.random() < 0.5
        x = s.r.uniform(20, 350) if side else s.r.uniform(1230, 1580)
        y, k = s.r.uniform(60, 700), s.r.uniform(0.7, 1.5)
        for dx in (-9, 9):
            s.glow(x + dx * k, y, 9 * k, (255, 206, 90), 0.9)
        s.glow(x, y, 38 * k, (120, 50, 10))
    s.flies(20, 300, 760, (255, 120, 60))
    return s.done()


def hollow(s, x, floor, w, h):
    """Gốc cổ thụ có bọng: thân từ vỏ cây của game, miệng bọng viền gỗ, lòng sáng ấm."""
    t = part("bough_trunk")
    trunk = Image.new("RGBA", (t.width, t.height * 2))
    trunk.paste(t, (0, 0))
    trunk.paste(t, (0, t.height))
    k = w / t.width
    s.put(tint(trunk, (1.15, 1.0, 0.95)), x - w / 2, floor - trunk.height * k + 30, k)
    for side, rw in ((-1, 0.62), (1, 0.62)):  # rễ bạnh
        rt = tint(part("root_wall"), (0.62, 0.72, 0.7))
        rt = rt.rotate(side * 24, expand=True, resample=Image.BICUBIC)
        s.put(rt, x + side * w * 0.44 - rt.width * rw / 2, floor - rt.height * rw + 60, rw)
    cy = floor - h * 0.52
    ang = np.arctan2(YY - cy, XX - x)
    ragged = 1 + 0.03 * np.sin(ang * 5 + 1) + 0.018 * np.sin(ang * 13) + 0.012 * np.sin(ang * 29 + 2)
    d = np.hypot((XX - x) / (w * 0.33), (YY - cy) / (h * 0.52)) / ragged
    a = np.asarray(s.c).astype(np.float32).copy()
    lip = (np.clip(1 - np.abs(d - 1.06) / 0.1, 0, 1) ** 1.5 * (0.55 + 0.45 * np.sin(ang * 31 + d * 40)))[..., None]
    up = np.clip(0.62 - 0.4 * np.sin(ang), 0.2, 1)[..., None]
    a[..., :3] = a[..., :3] * (1 - lip) + np.array((150, 104, 66)) * up * lip
    ins = np.clip((1.02 - d) / 0.04, 0, 1)[..., None]
    warm = np.clip(1 - np.hypot((XX - x) / (w * 0.4), (YY - cy - h * 0.2) / (h * 0.6)), 0, 1)[..., None]
    core = np.array((22, 14, 18)) + (np.array((176, 104, 46)) - np.array((22, 14, 18))) * warm
    edge = (0.5 + 0.5 * np.clip((1 - d) / 0.35, 0, 1))[..., None]
    a[..., :3] = a[..., :3] * (1 - ins) + core * edge * ins
    s.c = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")


def scene_3():
    """Thầy An gặp Lam trong gốc cây rỗng."""
    s = Scene(3)
    sky(s, (0.5, 0.56, 0.72))
    s.strip(tint(bg("bg_far_trees"), (0.42, 0.52, 0.62)), 60, 0.95, 300)
    s.strip(bg("bg_fog"), 400, 1.7, 300, alpha=0.6)
    s.strip(tint(bg("bg_mid_trees"), (0.34, 0.44, 0.52)), -120, 1.0, 200)
    s.strip(bg("bg_fog"), 540, 1.5, 0, alpha=0.45)
    s.ground(764, (0.95, 0.9, 0.85))
    hollow(s, 1085, 770, 620, 330)
    s.shade(1085, 772, 180, 26, 0.6)
    s.actor("lam_sleep", 1075, 762, 0.8)
    for x, k in ((800, 0.8), (1330, 0.85)):
        s.put(tint(part("under_fern"), (0.8, 0.85, 0.8)), x, 764 - 95 * k, k)
    s.shade(560, 772, 210, 24, 0.6)
    s.actor("an_kneel", 560, 768, 1.18)
    s.grass((0.9, 0.9, 0.8))
    s.glow(756, 330, 560, (130, 74, 24), 2.0)
    s.glow(756, 325, 90, (255, 200, 110), 1.6)
    s.glow(1085, 690, 330, (120, 70, 24), 1.8)
    s.flies(30, 260, 740)
    return s.done()


def scene_4():
    """Thầy vào rừng, hẹn trăng tròn thì về."""
    s = Scene(4)
    sky(s, (0.82, 0.8, 0.95), left=240)
    s.strip(tint(bg("bg_mountains"), (0.8, 0.82, 0.95)), 190, 1.2, -60)
    s.strip(tint(bg("bg_far_trees"), (0.66, 0.74, 0.82)), -150, 1.22, 900)
    s.strip(bg("bg_fog"), 420, 1.7, 500, alpha=0.7)
    s.put(grove(1120, 2048, (0.72, 0.8, 0.86), 1), 872, -110, 0.88)
    s.ground(764, (0.95, 0.95, 1.0))
    s.put(part("forest_gate"), 1110, 764 - 446, 1.0)
    s.put(tint(part("under_bush"), (0.9, 0.95, 1)), 1400, 668, 0.9)
    s.put(part("crystal_post"), 90, 764 - 256)
    s.shade(850, 772, 150, 20, 0.5)
    s.actor("an_walk", 850, 768, 0.98)
    s.shade(330, 772, 140, 20, 0.5)
    s.actor("lam_sit", 330, 768, 1.02)
    s.actor("bo", 1060, 470, 0.62)
    s.grass()
    s.glow(1260, 560, 260, (70, 150, 130), 1.8)
    s.glow(992, 485, 230, (170, 100, 34), 2.0)
    s.glow(138, 565, 190, (90, 190, 185))
    s.flies(34, 300, 750)
    return s.done()


def scene_5():
    """Trăng khuyết, chỉ có Bơ bay ra."""
    s = Scene(5)
    sky(s, (0.5, 0.58, 0.86), 0.8, moon=0.7, left=240)
    s.strip(tint(bg("bg_mountains"), (0.46, 0.55, 0.8)), 200, 1.2, -60)
    s.strip(tint(bg("bg_far_trees"), (0.4, 0.5, 0.72)), -150, 1.22, 900)
    s.strip(tint(bg("bg_fog"), (0.8, 0.9, 1.1)), 420, 1.7, 100, alpha=0.8)
    s.put(grove(1120, 2048, (0.4, 0.5, 0.68), 1), 872, -110, 0.88)
    s.ground(764, (0.66, 0.74, 0.92))
    s.put(tint(part("forest_gate"), (0.6, 0.7, 0.85)), 1110, 764 - 446)
    s.put(tint(part("crystal_post"), (0.75, 0.85, 0.95)), 90, 764 - 256)
    s.shade(470, 772, 150, 20, 0.5)
    s.actor("lam_wonder", 470, 768, 1.2)
    s.actor("cover", 822, 560, 0.86)
    s.actor("bo", 822, 470, 0.95)
    for x, y, a in ((985, 520, 20), (1085, 610, -34), (1180, 690, 60)):  # giấy vụn rơi dọc đường
        p = asset("sprites/evernight/journal_page_albedo.webp").rotate(a, expand=True, resample=Image.BICUBIC)
        s.put(tint(p, (0.72, 0.78, 0.9)), x, y, 0.36, alpha=0.85)
    s.grass((0.62, 0.72, 0.92))
    s.glow(822, 480, 330, (150, 112, 40), 2.2)
    s.glow(138, 565, 150, (60, 130, 140))
    s.flies(14, 320, 750, (150, 190, 230))
    return s.done()


def scene_6():
    """Lam bước vào rừng."""
    s = Scene(6)
    sky(s, (0.8, 0.95, 1.0), left=240)
    s.strip(bg("bg_mountains"), 110, 1.32, 60)
    s.strip(bg("bg_fog"), 380, 1.7, 100, alpha=0.7)
    s.strip(tint(bg("bg_far_trees"), (0.85, 0.95, 0.95)), -150, 1.22, 900)
    s.strip(bg("bg_fog"), 470, 1.6, 800, alpha=0.6)
    s.put(grove(0, 860, (0.8, 0.9, 0.9), -1), -300, -140, 0.92)
    s.put(grove(1180, 2048, (0.8, 0.9, 0.9), 1), 1000, -140, 0.92)
    s.put(bg("bg_rays"), -60, 0, 1.65, alpha=0.8)
    s.ground(764)
    s.put(part("under_bush"), 1290, 664, 0.95)
    s.put(part("under_fern"), 180, 668, 0.95)
    s.put(part("crystal_post"), 1120, 764 - 256)
    s.shade(640, 772, 170, 22, 0.5)
    s.actor("lam_ready", 640, 768, 1.3)
    s.actor("bo", 830, 330, 0.8)
    s.grass()
    s.glow(1168, 565, 230, (90, 200, 190))
    s.glow(790, 600, 300, (150, 90, 30), 2.0)
    s.glow(830, 330, 190, (110, 90, 34))
    s.flies(52, 240, 750)
    return s.done()


def front(kind):
    """Tiền cảnh tối, mờ, trong suốt: vòm lá và thân cây hai bên, trôi nhanh hơn nền."""
    s = Scene(20)
    s.c = Image.new("RGBA", (W, H))
    can = tint(bg("fg_canopy"), (0.7, 0.8, 0.9))
    s.strip(can, -110 if kind == "a" else -150, 1.0, 0 if kind == "a" else 900)
    for x, y, k, a in (((-150, 60, 1.5, 0.3), (-190, 640, 1.7, -0.2), (1350, 690, 1.7, 0.2)) if kind == "a" else ((1390, 30, 1.6, -0.3), (1340, 660, 1.8, 0.2), (-230, 700, 1.7, -0.1))):
        cl = tint(part("thicket_clump_a"), (0.3, 0.36, 0.42)).rotate(math.degrees(a), expand=True, resample=Image.BICUBIC)
        s.put(cl, x, y, k)
    return s.c.convert("RGBa").filter(ImageFilter.GaussianBlur(5)).convert("RGBA")


SCENES = {"1": scene_1, "2": scene_2, "3": scene_3, "4": scene_4, "5": scene_5, "6": scene_6}


def job(name):
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, f"{'front' if name in 'ab' else 'scene'}_{name}.webp")
    if name in "ab":
        front(name).resize((800, 450), Image.LANCZOS).save(path, quality=60, alpha_quality=50, method=6)
    else:
        SCENES[name]().save(path, quality=80, method=6)
    print(os.path.basename(path), os.path.getsize(path) // 1024, "KB")


# tư thế trong tranh → hình của bộ; cỡ so với khung vẽ cũ của tranh.
SWAP = {"wisp_sleep": ("wisp_sleep", 1), "lam_sleep": ("lam_sleep", 0.92), "lam_sit": ("lam_sit", 0.95), "lam_wonder": ("lam_sit", 0.95),
        "lam_ready": ("lam_ready", 0.95), "an_kneel": ("an_big", 1.3), "an_walk": ("an_wave", 1.0), "bo": ("bo_a", 1.1)}


def load_cast(folder):
    """Đặt hình của bộ vào đúng chỗ đứng (hoặc chỗ bay) mà bố cục tranh đã dùng."""
    for f in os.listdir(folder):
        name = f[:-4]
        old = Image.open(os.path.join(folder, f)).convert("RGBA").copy()
        CAST[name] = old
        if name not in SWAP:
            continue
        pose, k = SWAP[name]
        sheet_name, box, opts = POSES[pose]
        im = cut(sheet_name, box, **opts)
        if name == "bo":
            im = unveil(im)
        solid = lambda v: v.getchannel("A").point(lambda q: 255 if q > 40 else 0).getbbox()
        im = im.crop(solid(im))
        x0, y0, x1, y1 = solid(old)
        k *= (y1 - y0) / im.height
        im = im.convert("RGBa").resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert("RGBA")
        new = Image.new("RGBA", old.size)
        y = (y0 + y1 - im.height) / 2 if name == "bo" else y1 - im.height
        new.paste(im, (round((x0 + x1 - im.width) / 2), round(y)))
        CAST[name] = new


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["node", os.path.join(HERE, "art", "render_cast.mjs"), tmp, str(CAST_SCALE)], check=True)
        load_cast(tmp)
        with Pool(4) as pool:
            pool.map(job, sys.argv[1:] or [*SCENES, "a", "b"], chunksize=1)
