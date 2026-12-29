#!/usr/bin/env python3
"""Dựng sprite Mộc Linh (F27) từ tranh "Forest spirit" của PepperRacoon (CC-BY 3.0, OpenGameArt).

Cắt tranh thành đầu, tai, thân; chân tay cành cây, áo lá, kiếm mầm vẽ thêm; mỗi động tác là một hàm
tư thế theo thời gian nên muốn thêm khung chỉ đổi số đếm. Ghi sheet albedo + normal và mục `sheets`,
`actors.lam` của data/visuals/sprite_actors.json.

Cách dùng: python3 tools/make_wood_spirit.py [--preview <file.jpg>]   (cần Pillow, NumPy)
"""
import json
import math
import os
import sys
from functools import lru_cache
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
from import_spritecanvas import normal_map  # noqa: E402

ROOT = os.path.join(HERE, "..")
SRC = os.path.join(HERE, "art_src", "forest_spirit.png")
REL = "assets/sprites/woodspirit"
OUT = os.path.join(ROOT, "public", REL)
DATA = os.path.join(ROOT, "data", "visuals", "sprite_actors.json")
SS = 3  # vẽ to gấp ba rồi thu nhỏ
CW, CH = 340, 300  # khung vẽ (px cuối), chân ở (OX, OY)
OX, OY = 150, 270
COLS = 8
PAD = 4
HEAD, BODY = 0.33, 0.245  # tỉ lệ so với tranh
HEAD_C, BODY_C = (258, 340), (262, 575)

BARK = ((58, 42, 32), (128, 98, 68), (188, 152, 108))
BARK_BACK = ((36, 28, 26), (72, 56, 46), (98, 80, 64))
GOLD = ((116, 66, 18), (214, 146, 40), (255, 214, 112))
GLOW = (140, 255, 226)


# ---------- cắt tranh ----------
def cutout():
    im = np.array(Image.open(SRC).convert("RGB")).astype(np.float32)
    bg = np.median(np.concatenate([im[:60].reshape(-1, 3), im[:, :14].reshape(-1, 3)]), 0)
    dist = np.abs(im - bg).max(-1)
    near = Image.fromarray(((dist < 26) * 255).astype(np.uint8)).convert("L")
    # Nền là vùng gần màu nền nối liền với mép ảnh; rêu sáng bên trong không bị khoét.
    ImageDraw.floodfill(near, (2, 2), 128)
    outside = np.array(near) == 128
    a = Image.fromarray(((~outside) * 255).astype(np.uint8))
    a = a.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.1))
    al = np.array(a).astype(np.float32)[..., None] / 255
    rgb = np.where(al > 0.05, (im - (1 - al) * bg) / np.maximum(al, 0.05), im).clip(0, 255)
    return Image.fromarray(np.concatenate([rgb, al * 255], -1).astype(np.uint8), "RGBA")


def poly_mask(size, pts, blur):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).polygon(pts, fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur))


def masked(im, mask):
    out = im.copy()
    out.putalpha(ImageChops.multiply(im.getchannel("A"), mask))
    return out


def grade(im, gain, lift, sat):
    """Nâng sáng và đậm màu: tranh gốc khá tối so với rừng trong game."""
    a = im.getchannel("A")
    x = np.array(im.convert("RGB")).astype(np.float32) / 255
    g = x.mean(-1, keepdims=True)
    x = (g + (x - g) * sat).clip(0, 1) ** 0.82 * gain + lift
    out = Image.fromarray((x.clip(0, 1) * 255).astype(np.uint8), "RGB").convert("RGBA")
    out.putalpha(a)
    return out


def turn(im, amount):
    """Quay đầu ba phần tư: dồn nét mặt về phía trước, hai mép giữ nguyên."""
    a = np.array(im)
    x = np.arange(a.shape[1], dtype=np.float32)
    t = ((x - 92) / 332).clip(0, 1)
    src = (x - amount * np.sin(np.pi * t)).clip(0, a.shape[1] - 1.01)
    i = src.astype(int)
    f = (src - i)[None, :, None]
    return Image.fromarray((a[:, i] * (1 - f) + a[:, i + 1] * f).astype(np.uint8), "RGBA")


@lru_cache(None)
def parts():
    whole = grade(cutout(), 1.2, 0.02, 1.35)
    size = whole.size
    head_zone = poly_mask(size, [(30, 140), (470, 140), (470, 372), (425, 390), (360, 414), (258, 424), (160, 414), (88, 372), (30, 372)], 1.2)
    head = masked(whole, head_zone)
    # Xóa mắt gốc: mắt sáng vẽ riêng để chớp được.
    skin = head.copy()
    d = ImageDraw.Draw(skin)
    for (x, y) in ((222, 334), (312, 331)):
        src = head.crop((x - 16, y + 14, x + 16, y + 30)).resize((32, 32))
        hole = Image.new("L", (32, 32), 0)
        ImageDraw.Draw(hole).ellipse((2, 2, 29, 29), fill=255)
        skin.paste(src, (x - 16, y - 16), hole.filter(ImageFilter.GaussianBlur(2)))
    del d
    head = turn(skin, 46)
    ear_l = poly_mask(size, [(30, 140), (110, 150), (182, 236), (172, 286), (100, 312), (88, 372), (30, 372)], 3)
    ear_r = poly_mask(size, [(352, 205), (480, 200), (480, 380), (424, 372), (408, 300), (372, 268)], 3)
    face = masked(head, ImageChops.invert(ImageChops.lighter(ear_l, ear_r).filter(ImageFilter.MinFilter(31))))
    # Tai to thêm một chút, chồng lên gốc để xoay không hở.
    grow = ImageFilter.MaxFilter(15)
    body = masked(whole, poly_mask(size, [(98, 398), (430, 398), (430, 752), (98, 752)], 1))
    # Bỏ hai tay gốc ở mép thân.
    body = masked(body, body.getchannel("A").filter(ImageFilter.GaussianBlur(5)).point(lambda v: 255 if v > 120 else 0).filter(ImageFilter.GaussianBlur(2)))
    return {
        "face": face, "body": body,
        "ear_l": masked(head, ear_l.filter(grow)), "ear_r": masked(head, ear_r.filter(grow)),
    }


# ---------- vẽ ----------
def P(x, y):
    return (OX + x) * SS, (OY + y) * SS


def place(cv, im, pivot, at, scale, rot, sx=1.0, sy=1.0, shade=1.0):
    """Dán `im` sao cho điểm `pivot` của tranh rơi vào `at`; xoay theo độ (dương là chiều kim đồng hồ)."""
    s = scale * SS
    c, n = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    ax, ay = P(*at)
    ia, ib, ic, id_ = c / (s * sx), n / (s * sx), -n / (s * sy), c / (s * sy)
    m = (ia, ib, pivot[0] - ia * ax - ib * ay, ic, id_, pivot[1] - ic * ax - id_ * ay)
    lay = im.transform(cv.size, Image.AFFINE, m, Image.BICUBIC)
    if shade != 1:
        a = lay.getchannel("A")
        lay = Image.eval(lay.convert("RGB"), lambda v: int(min(255, v * shade))).convert("RGBA")
        lay.putalpha(a)
    cv.alpha_composite(lay)


def bez(p0, p1, p2, n=14):
    return [((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * p1[0] + t * t * p2[0],
             (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * p1[1] + t * t * p2[1]) for t in (i / n for i in range(n + 1))]


def twig(d, pts, w0, w1, cols, lit=(-0.35, -0.5)):
    """Cành thuôn: viền sẫm, thân, vệt sáng lệch về phía ánh sáng."""
    n = len(pts) - 1
    for col, k, off in ((cols[0], 1.0, 0), (cols[1], 0.66, 0.16), (cols[2], 0.22, 0.5)):
        for i in range(n * 3 + 1):
            u = i / (n * 3)
            j = min(n - 1, int(u * n))
            f = u * n - j
            x = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f
            y = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f
            r = (w0 + (w1 - w0) * u) * 0.5
            px, py = P(x + lit[0] * r * off, y + lit[1] * r * off)
            q = max(0.5, r * k) * SS
            d.ellipse((px - q, py - q, px + q, py + q), fill=col + (255,))


def limb(a, b, l1, l2, bend):
    """Khớp hai đốt: trả điểm gối/khuỷu; `bend` là phía gập."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    dist = max(1e-3, min(math.hypot(dx, dy), l1 + l2 - 0.01))
    h = math.sqrt(max(0, l1 * l1 - ((l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)) ** 2))
    k = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)
    ln = math.hypot(dx, dy) or 1
    ux, uy = dx / ln, dy / ln
    return a[0] + ux * k - uy * h * bend, a[1] + uy * k + ux * h * bend


def leaf(d, x, y, size, ang, cols):
    pts = []
    for i in range(17):
        t = i / 16
        w = math.sin(math.pi * t ** 0.8) * 0.34
        pts.append((t, w))
    pts += [(t, -w) for t, w in reversed(pts)]
    c, s = math.cos(ang), math.sin(ang)
    d.polygon([P(x + (px * c - py * s) * size, y + (px * s + py * c) * size) for px, py in pts], fill=cols[1] + (255,))
    half = pts[:17] + [(1, 0), (0, 0)]
    d.polygon([P(x + (px * c - py * s) * size, y + (px * s + py * c) * size) for px, py in half], fill=cols[2] + (255,))
    d.line([P(x, y), P(x + c * size, y + s * size)], fill=cols[0] + (255,), width=SS)


LEAF = ((30, 70, 34), (66, 140, 58), (142, 206, 98))


def leg(d, hip, foot, toe, cols, bend=-1):
    k = limb(hip, foot, 29, 29, bend)
    twig(d, bez(hip, k, foot), 9.6, 6.0, cols)
    c, s = math.cos(toe), math.sin(toe)
    for ang, ln, w in ((0.28, 17, 4.6), (-0.12, 14, 3.8), (2.75, 10, 3.8)):
        ex, ey = math.cos(ang) * ln, math.sin(ang) * ln * 0.45
        tip = (foot[0] + ex * c - ey * s, foot[1] + ex * s + ey * c - 0.5)
        mid = (foot[0] + (tip[0] - foot[0]) * 0.5, min(foot[1], tip[1]) - 2.4)
        twig(d, bez(foot, mid, tip, 6), w, 1.0, cols)


def arm(d, sh, hand, cols, bend, grip, with_leaf):
    k = limb(sh, hand, 27, 27, bend)
    pts = bez(sh, k, hand)
    twig(d, pts, 8.2, 5.2, cols)
    if with_leaf:
        leaf(d, pts[8][0], pts[8][1], 11, -2.2, LEAF)
    base = math.atan2(hand[1] - k[1], hand[0] - k[0])
    for da in ((-0.75, 0.0, 0.7) if not grip else (-0.25, 0.25)):
        ln = 10 if not grip else 6
        tip = (hand[0] + math.cos(base + da) * ln, hand[1] + math.sin(base + da) * ln)
        twig(d, [hand, tip], 4, 1.2, cols)


def add_glow(cv, x, y, r, col, alpha):
    """Quầng sáng mềm, chỉ làm sáng chứ không che."""
    s = int(r * SS)
    g = np.linspace(-1, 1, 2 * s)
    f = (1 - np.sqrt(g[:, None] ** 2 + g[None] ** 2)).clip(0, 1) ** 2 * alpha * 255
    lay = Image.new("RGBA", (2 * s, 2 * s), col + (0,))
    lay.putalpha(Image.fromarray(f.astype(np.uint8)))
    px, py = P(x, y)
    full = Image.new("RGBA", cv.size)
    full.paste(lay, (int(px - s), int(py - s)))
    cv.alpha_composite(full)


def sword(cv, hand, ang, length=84):
    """Kiếm mầm: chuôi rễ xoắn, lưỡi lá cong trong như ngọc."""
    d = ImageDraw.Draw(cv)
    c, s = math.cos(ang), math.sin(ang)

    def at(u, v):
        return hand[0] + u * c - v * s, hand[1] + u * s + v * c

    twig(d, [at(-15, 0.5), at(-4, -0.6), at(9, 0)], 4.2, 5.2, BARK)
    top, low, mid = [], [], []
    for i in range(25):
        t = i / 24
        u = 8 + t * length
        curve = -math.sin(t * math.pi * 0.62) * 7
        w = 7.2 * (1 - t ** 2.4) * (0.55 + 0.45 * math.sin(min(1, t * 3) * math.pi / 2))
        top.append(P(*at(u, curve - w)))
        low.append(P(*at(u, curve + w * 0.8)))
        mid.append(P(*at(u, curve)))
    d.polygon(top + low[::-1], fill=(38, 120, 116, 255))
    inset = [((a[0] * 0.82 + b[0] * 0.18), (a[1] * 0.82 + b[1] * 0.18)) for a, b in zip(top, low)]
    inlow = [((a[0] * 0.18 + b[0] * 0.82), (a[1] * 0.18 + b[1] * 0.82)) for a, b in zip(top, low)]
    d.polygon(inset + inlow[::-1], fill=(110, 226, 204, 255))
    d.polygon(mid + inlow[::-1], fill=(206, 255, 240, 255))
    d.line(mid, fill=(48, 150, 140, 255), width=SS)
    leaf(d, *at(9, -2), 15, ang - 1.0, LEAF)
    leaf(d, *at(9, 2), 12, ang + 1.1, LEAF)


def cape(cv, neck, sway, phase, lift, length=86):
    """Áo choàng hai lá vàng nối tiếp gốc nhân vật cũ; `sway` âm là bay ra sau."""
    d = ImageDraw.Draw(cv)
    for k, (dx, ln, cols) in enumerate(((-3, 1.0, (GOLD[0], (160, 98, 28), (196, 130, 40))), (3, 0.86, GOLD))):
        left, right, vein = [], [], []
        for i in range(21):
            t = i / 20
            ang = math.pi / 2 + sway * (0.45 + 0.55 * t) + math.sin(phase + t * 4.2 + k * 0.9) * 0.16 * t + k * -0.12
            if i == 0:
                x, y = neck[0] + dx, neck[1]
            else:
                x += math.cos(ang) * length * ln / 20
                y += (math.sin(ang) - lift * t) * length * ln / 20
            w = (6 + 12 * math.sin(math.pi * min(1, t * 1.08) ** 0.75)) * (1 - t ** 5)
            nx, ny = -math.sin(ang), math.cos(ang)
            y = min(y, -3)
            left.append(P(x + nx * w, min(-1, y + ny * w)))
            right.append(P(x - nx * w, min(-1, y - ny * w)))
            vein.append(P(x, y))
        d.polygon(left + right[::-1], fill=cols[0] + (255,))
        a = [((p[0] * 0.88 + q[0] * 0.12), (p[1] * 0.88 + q[1] * 0.12)) for p, q in zip(left, right)]
        b = [((p[0] * 0.12 + q[0] * 0.88), (p[1] * 0.12 + q[1] * 0.88)) for p, q in zip(left, right)]
        d.polygon(a + b[::-1], fill=cols[1] + (255,))
        d.polygon(vein + b[::-1], fill=cols[2] + (255,))
        d.line(vein, fill=cols[0] + (255,), width=SS)
        for i in range(4, 18, 3):
            d.line([vein[i], ((left[i - 2][0] + vein[i - 2][0]) / 2, (left[i - 2][1] + vein[i - 2][1]) / 2)], fill=cols[0] + (255,), width=2)
            d.line([vein[i], ((right[i - 2][0] + vein[i - 2][0]) / 2, (right[i - 2][1] + vein[i - 2][1]) / 2)], fill=cols[1] + (255,), width=2)


def rim(cv):
    """Viền trăng ở mép trên trái, để dáng nổi khỏi bụi rậm cùng tông."""
    a = cv.getchannel("A")
    inner = ImageChops.offset(a, 2 * SS, 3 * SS).filter(ImageFilter.GaussianBlur(SS))
    edge = ImageChops.multiply(ImageChops.subtract(a, inner), a).point(lambda v: int(v * 0.4))
    lay = Image.new("RGBA", cv.size, (226, 255, 236, 0))
    lay.putalpha(edge)
    cv.alpha_composite(lay)
    return cv


REST = dict(
    x=0, y=0, lean=0, sx=1, sy=1, hx=0, hy=0, tilt=0, ear=0, ear2=0, eye=1.0, happy=0,
    ff=(11, 0), fb=(-11, 0), tf=0, tb=0, hf=(38, -62), hb=(-30, -58), sword=0.75, bend=1,
    sway=0.25, phase=0, lift=0, orb=0, blade=1,
)


def draw(pose, size=1):
    q = {**REST, **pose}
    p = parts()
    cv = Image.new("RGBA", (CW * SS, CH * SS))
    lean = math.radians(q["lean"])

    def rel(x, y):
        """Điểm gắn trên thân, theo độ nghiêng quanh hông."""
        c, s = math.cos(lean), math.sin(lean)
        x, y = x * q["sx"], y * q["sy"]
        return q["x"] + x * c - y * s, -48 + q["y"] + x * s + y * c

    neck, chest = rel(-6, -66), rel(0, -34)
    cape(cv, (neck[0] - 14, neck[1] + 4), q["sway"], q["phase"], q["lift"])
    d = ImageDraw.Draw(cv)
    arm(d, rel(-20, -48), q["hb"], BARK_BACK, -q["bend"], False, True)
    leg(d, rel(-9, -4), q["fb"], q["tb"], BARK_BACK)
    leg(d, rel(9, -3), q["ff"], q["tf"], BARK)
    place(cv, p["body"], BODY_C, chest, BODY, q["lean"], q["sx"], q["sy"])
    # Cổ áo lá vàng ôm vai.
    d = ImageDraw.Draw(cv)
    for i in range(7):
        u = (i - 3) / 3
        cx, cy = rel(u * 25, -62 + (1 - u * u) * 7)
        leaf(d, cx, cy - 3, 16, math.pi / 2 - u * 0.75 + lean, GOLD)
    head = rel(4 + q["hx"], -86 + q["hy"])
    rot = q["lean"] * 0.45 + q["tilt"]
    c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))

    def on_head(px, py):
        ux, uy = (px - HEAD_C[0]) * HEAD, (py - HEAD_C[1]) * HEAD
        return head[0] + ux * c - uy * s, head[1] + ux * s + uy * c

    place(cv, p["ear_l"], (118, 300), on_head(118, 300), HEAD, rot - q["ear"])
    place(cv, p["ear_r"], (398, 300), on_head(398, 300), HEAD, rot + q["ear2"])
    place(cv, p["face"], HEAD_C, head, HEAD, rot)
    d = ImageDraw.Draw(cv)
    for px, py in ((264, 334), (351, 331)):
        ex, ey = on_head(px, py)
        if q["eye"] > 0.15:
            add_glow(cv, ex, ey, 13, GLOW, 0.55 * q["eye"])
            d = ImageDraw.Draw(cv)
            X, Y = P(ex, ey)
            r, h = 5.6 * SS, 6.4 * SS * q["eye"]
            d.ellipse((X - r - 3, Y - h - 3, X + r + 3, Y + h + 3), fill=(24, 34, 34, 255))
            d.ellipse((X - r, Y - h, X + r, Y + h), fill=(92, 232, 206, 255))
            d.ellipse((X - r * 0.62, Y - h * 0.5, X + r * 0.75, Y + h * 0.85), fill=(222, 255, 244, 255))
            d.ellipse((X - r * 0.1, Y - h * 0.62, X + r * 0.6, Y + h * 0.05), fill=(255, 255, 255, 255))
        else:
            up = -1 if q["happy"] else 1
            pts = [P(ex + u * 5.5, ey + up * (1 - u * u) * 3) for u in (i / 4 - 1 for i in range(9))]
            d.line(pts, fill=(22, 26, 24, 255), width=5, joint="curve")
    if q["blade"]:
        sword(cv, q["hf"], q["sword"])
    d = ImageDraw.Draw(cv)
    arm(d, rel(20, -46), q["hf"], BARK, q["bend"], True, True)
    if q["orb"] > 0:
        ox, oy = q["hb"][0] + 6, q["hb"][1] - 6
        add_glow(cv, ox, oy, 34 * q["orb"], (255, 214, 110), 0.85)
        add_glow(cv, ox, oy, 13 * q["orb"], (255, 252, 226), 1)
    return rim(cv).resize((int(CW * size), int(CH * size)), Image.LANCZOS)


# ---------- động tác ----------
TAU = math.tau


def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def keys(t, *ks):
    """Nội suy mượt giữa các mốc (thời điểm, tư thế)."""
    for (t0, a), (t1, b) in zip(ks, ks[1:]):
        if t <= t1:
            u = ease((t - t0) / (t1 - t0))
            a, b = {**REST, **a}, {**REST, **b}
            return {k: tuple(m + (n - m) * u for m, n in zip(a[k], b[k])) if isinstance(a[k], tuple) else a[k] + (b[k] - a[k]) * u for k in a}
    return {**REST, **ks[-1][1]}


def swing(cx, cy, r, ang):
    return dict(hf=(cx + math.cos(ang) * r, cy + math.sin(ang) * r), sword=ang)


def idle(t):
    b = math.sin(TAU * t * 2)
    blink = max(0, 1 - abs(t - 0.62) / 0.045)
    twitch = max(0, math.sin((t - 0.3) / 0.12 * math.pi)) if 0.3 < t < 0.42 else 0
    return dict(sy=1 + b * 0.018, sx=1 - b * 0.012, hy=-b * 1.6, tilt=math.sin(TAU * t) * 2.2, ear=2 + b * 1.5 + twitch * 10,
                ear2=1 - b * 1.5, eye=1 - blink, hf=(37 + b * 0.6, -58 - b * 1.4), hb=(-31, -56 - b * 1.6), sword=0.8 + b * 0.02,
                sway=0.3 + math.sin(TAU * t) * 0.05, phase=-TAU * t * 2)


def foot_cycle(u):
    """Quỹ đạo bàn chân lúc chạy: chạm đất kéo lùi, rồi co lên đưa tới."""
    u %= 1
    if u < 0.42:
        k = u / 0.42
        return (27 - 54 * k, 0), 0.0
    k = (u - 0.42) / 0.58
    return (-27 + 54 * ease(k), -math.sin(math.pi * k ** 0.85) * 25), 0.95 * math.sin(math.pi * min(1, k * 1.25)) - 0.25 * k


def run(t):
    f, tf = foot_cycle(t)
    b, tb = foot_cycle(t + 0.5)
    bob = math.cos(TAU * t * 2 + 0.5)
    s = math.sin(TAU * t + 0.6)
    return dict(lean=13, y=-3 + bob * 3.4, sy=1 - bob * 0.03, hx=4, hy=bob * 1.6, tilt=-3 + bob * 2, ear=17 + bob * 7, ear2=-9 - bob * 5,
                ff=(f[0] + 3, f[1]), fb=(b[0] + 3, b[1]), tf=tf, tb=tb, hf=(28 + s * 10, -60 - abs(s) * 4), sword=2.62 - s * 0.1,
                hb=(-14 + s * 20, -62 - max(0, s) * 9), sway=1.15 + bob * 0.07, phase=-TAU * t * 2, lift=0.08)


def jump(t):
    return keys(t, (0, dict(y=9, sy=0.88, sx=1.08, lean=4, ff=(13, 0), fb=(-13, 0), hf=(34, -46), hb=(-32, -44), sword=1.0, ear=-8, ear2=-6, sway=0.3)),
                (0.35, dict(y=-9, sy=1.1, sx=0.94, lean=7, ff=(9, -12), fb=(-13, -5), tf=0.8, tb=1.0, hf=(38, -92), hb=(-34, -84), sword=-0.4, ear=16, ear2=10, sway=0.1, hy=-2)),
                (1, dict(y=-9, sy=1.04, sx=0.98, lean=8, ff=(16, -27), fb=(-15, -15), tf=0.4, tb=0.9, hf=(39, -80), hb=(-35, -76), sword=0.1, ear=8, ear2=4, sway=0.35, phase=1.5)))


def fall(t):
    return {**keys(t, (0, dict(y=-9, lean=6, ff=(17, -24), fb=(-14, -17), tf=0.3, tb=0.6, hf=(40, -82), hb=(-35, -80), sword=0.0, ear=4, sway=0.7, lift=0.25)),
                   (1, dict(y=-7, sy=1.05, sx=0.97, lean=1, ff=(12, -7), fb=(-12, -12), tf=0.25, tb=0.5, hf=(41, -98), hb=(-39, -98), sword=-0.55, ear=-17, ear2=-15, sway=1.0, lift=1.1, hy=-2))),
            "phase": -t * 5}


def attack(t, a0, a1, a2, hop, big):
    """Lấy đà a0 → chém tới a1 → thu về a2."""
    if t < 0.2:
        ang, lean, x = a0 + (1 - ease(t / 0.2)) * 0.35 * (1 if a0 < 0 else -1), -9 * big, -5
    elif t < 0.48:
        k = 1 - (1 - (t - 0.2) / 0.28) ** 3
        ang, lean, x = a0 + (a1 - a0) * k, (-9 + 25 * k) * big, -5 + 17 * k
    else:
        k = ease((t - 0.48) / 0.52)
        ang, lean, x = a1 + (a2 - a1) * k, 16 * big * (1 - k * 0.8), 12 - 9 * k
    y = -math.sin(math.pi * min(1, t / 0.4)) * hop
    pose = swing(16 + x, -74 + y, 31, ang)
    fwd = max(0, x)
    return {**pose, "x": x * 0.6, "y": y + 3, "lean": lean, "hx": 3, "tilt": -lean * 0.3, "ff": (15 + fwd * 1.2, y * 0.8), "fb": (-17, y),
            "hb": (-34 + x * 0.4, -66 - 8 * big), "ear": 6 + x, "ear2": 2 - x * 0.7, "eye": 0.72, "sway": 0.45 + x * 0.045,
            "phase": -t * 6, "sy": 1 - 0.05 * math.sin(math.pi * t), "tb": 0.25}


def guard(t):
    k = ease(t * 1.6)
    return dict(y=5 * k, sy=1 - 0.05 * k, lean=-4 * k, ff=(17, 0), fb=(-17, 0), hf=(38 + 2 * k, -58 + 2 * k), sword=0.8 - 2.15 * k,
                hb=(-10 + 30 * k, -62 - 4 * k), eye=0.7, ear=12 * k, ear2=-10 * k, sway=0.35)


def cast(t):
    k = ease(t / 0.3) if t < 0.3 else 1 - ease((t - 0.72) / 0.28)
    push = ease((t - 0.28) / 0.14) * (1 - ease((t - 0.75) / 0.25))
    return dict(x=6 * push, lean=-10 * k + 22 * push, y=3 * k, ff=(17, 0), fb=(-18, 0), hb=(-24 + 70 * push, -64 - 40 * k + 14 * push),
                bend=1, orb=0.35 + 0.95 * k if t < 0.86 else 0, hf=(14, -48), sword=2.5, eye=1, ear=12 * k, ear2=8 * k, sway=0.3 + push * 0.6, phase=-t * 6)


def rest(t):
    b = math.sin(TAU * t)
    return dict(y=31, sy=0.95 + b * 0.02, sx=1.03 - b * 0.012, hy=3 - b * 1.5, tilt=5 + b * 1.4, eye=0, happy=1, ff=(37, -1), fb=(23, -1), tf=-1.0, tb=-1.0,
                hf=(26, -22), hb=(-23, -20), sword=0.2, ear=-10 - b * 2, ear2=-8 - b * 2, sway=0.55, phase=-TAU * t, blade=0)


def dash(t):
    return dict(lean=30, x=3, y=0, sx=1.1, sy=0.94, hx=6, hy=5, tilt=-8, ear=30, ear2=-24, eye=0.6, ff=(-6, -18), fb=(-34, -13), tf=1.2, tb=1.4,
                hf=(8, -46), sword=2.95, hb=(-30, -54), sway=1.45, phase=-t * 6, lift=0.1)


def hurt(t):
    k = math.sin(math.pi * min(1, 0.25 + t * 0.75))
    return dict(x=-9 * k, lean=-17 * k, y=2, hx=5 * k, tilt=13 * k, eye=0, ear=-20 * k, ear2=-18 * k, ff=(16, -7 * k), fb=(-14, 0), hf=(42, -72 - 12 * k), hb=(-20, -78),
                sword=-0.2, sway=-0.25 * k + 0.2, phase=t * 3, sy=1 - 0.06 * k)


def death(t):
    p = keys(t, (0, dict(lean=-12, tilt=8, eye=0.5, hf=(38, -70), hb=(-24, -70), sword=0.2)),
             (0.3, dict(y=16, lean=4, tilt=6, eye=0.35, ff=(20, 0), fb=(-16, 0), hf=(34, -34), hb=(-28, -32), sword=0.9, ear=-14, ear2=-12)),
             (0.62, dict(y=34, sy=0.93, sx=1.05, lean=6, tilt=12, hy=6, eye=0, ff=(31, -1), fb=(20, -1), tf=-0.8, tb=-0.8, hf=(35, -9), hb=(-26, -9), sword=0.08, ear=-26, ear2=-24, sway=0.6)),
             (1, dict(y=37, sy=0.88, sx=1.1, lean=7, tilt=15, hy=15, hx=3, eye=0, ff=(33, -1), fb=(22, -1), tf=-0.9, tb=-0.9, hf=(37, -5), hb=(-27, -5), sword=0.04, ear=-34, ear2=-30, sway=0.7)))
    return p


# clip: (hàm, số khung, lặp, giây mỗi vòng hoặc cả clip)
CLIPS = {
    "idle": (idle, 32, True, 3.2),
    "run": (run, 16, True, 0.66),
    "jump": (jump, 8, False, 0.4),
    "fall": (fall, 8, False, 0.35),
    "attack_1": (lambda t: attack(t, -2.3, 0.75, 0.8, 0, 1), 11, False, 0.38),
    "attack_2": (lambda t: attack(t, 1.5, -1.15, -0.2, 0, 0.8), 11, False, 0.37),
    "attack_3": (lambda t: attack(t, -3.5, 1.0, 0.8, 13, 1.35), 17, False, 0.6),
    "guard": (guard, 5, False, 0.12),
    "cast": (cast, 16, False, 0.57),
    "rest": (rest, 16, True, 3.2),
    "dash": (dash, 4, False, 0.2),
    "hurt": (hurt, 9, False, 0.3),
    "death": (death, 24, False, 1.2),
}


def frame(args):
    name, i = args
    fn, n, loop, _ = CLIPS[name]
    return draw(fn(i / n if loop else i / (n - 1)))


def pack(name, frames, prefix="spirit", rel=REL, q_albedo=86, q_normal=78):
    out = os.path.join(ROOT, "public", rel)
    boxes = [f.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox() for f in frames]
    x0, y0 = max(0, min(b[0] for b in boxes) - PAD), max(0, min(b[1] for b in boxes) - PAD)
    x1, y1 = min(CW, max(b[2] for b in boxes) + PAD), min(CH, max(b[3] for b in boxes) + PAD)
    if min(b[0] for b in boxes) == 0 or max(b[2] for b in boxes) == CW or min(b[1] for b in boxes) == 0:
        print("CẢNH BÁO: khung", name, "chạm mép khung vẽ")
    w, h = (x1 - x0 + 1) // 2 * 2, (y1 - y0 + 1) // 2 * 2
    cols = min(COLS, len(frames))
    rows = (len(frames) + COLS - 1) // COLS
    alb, nor = Image.new("RGBA", (w * cols, h * rows)), Image.new("RGBA", (w * cols // 2, h * rows // 2))
    for i, f in enumerate(frames):
        cell = Image.new("RGBA", (w, h))
        cell.paste(f.crop((x0, y0, x1, y1)), (0, 0))
        at = (i % COLS * w, i // COLS * h)
        alb.paste(cell, at)
        nor.paste(normal_map(cell).resize((w // 2, h // 2), Image.BILINEAR), (at[0] // 2, at[1] // 2))
    alb.save(os.path.join(out, f"{prefix}_{name}_albedo.webp"), quality=q_albedo, method=5)
    nor.save(os.path.join(out, f"{prefix}_{name}_normal.webp"), quality=q_normal, method=4)
    return {"albedo": f"{rel}/{prefix}_{name}_albedo.webp", "normal": f"{rel}/{prefix}_{name}_normal.webp",
            "frameWidth": w, "frameHeight": h, "frames": len(frames), "pivot": [round((OX - x0) / w, 4), round((OY + 1 - y0) / h, 4)]}


def packed(args):
    return pack(*args)


def main():
    jobs = [(n, i) for n, c in CLIPS.items() for i in range(c[1])]
    if "--preview" in sys.argv:
        per = 8
        jobs = [(n, round(k * (c[1] - 1) / (per - 1))) for n, c in CLIPS.items() for k in range(per)]
        with Pool(4) as pool:
            done = pool.map(frame, jobs, chunksize=4)
        sheet = Image.new("RGB", (per * 230, len(CLIPS) * 200), (58, 88, 92))
        for j, f in enumerate(done):
            f = f.resize((CW * 2 // 3, CH * 2 // 3), Image.LANCZOS)
            sheet.paste(f, (j % per * 230, j // per * 200), f)
        sheet.save(sys.argv[sys.argv.index("--preview") + 1], quality=88)
        return
    os.makedirs(OUT, exist_ok=True)
    with Pool(4) as pool:
        done = pool.map(frame, jobs, chunksize=4)
        groups, k = [], 0
        for n, c in CLIPS.items():
            groups.append((n, done[k:k + c[1]]))
            k += c[1]
        sheets = {f"spirit_{n}": s for (n, _), s in zip(groups, pool.map(packed, groups, chunksize=1))}
    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)
    data["sheets"] = {**{k: v for k, v in data["sheets"].items() if not k.startswith("spirit_")}, **sheets}
    clips = {}
    for n, (_, count, loop, dur) in CLIPS.items():
        clips[n] = {"sheet": f"spirit_{n}", "from": 0, "count": count, "loop": loop,
                    **({"fps": round(count / dur, 2)} if loop else {"durationS": dur})}
    data["actors"]["lam"] = {"scale": 0.92, "facesLeft": False, "clips": clips}
    with open(DATA, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    with open(os.path.join(OUT, "LICENSE.txt"), "w", encoding="utf-8") as f:
        f.write("Đầu, tai và thân: \"Forest spirit\" của PepperRacoon, https://opengameart.org/content/forest-spirit-0\n"
                "Giấy phép CC-BY 3.0, https://creativecommons.org/licenses/by/3.0/\n"
                "Đã sửa: cắt nền, chỉnh màu, quay đầu ba phần tư, thay mắt, thay chân tay, thêm áo lá và kiếm, dựng chuyển động.\n")


if __name__ == "__main__":
    main()
