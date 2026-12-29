#!/usr/bin/env python3
"""Dựng sprite quái Khu 3 (F33): Cá Mặc Cả, Nón Lá Bay, Ghe Không Người. Vẽ hoàn toàn bằng mã.

Cùng cách tạc khối, dựng tư thế và ghi sheet với tools/make_moss_creatures.py.
Cách dùng: python3 tools/make_dusk_creatures.py [--preview <file.jpg>] [tên con …]   (cần Pillow, NumPy)
"""
import math
import os
import random
import sys
from functools import lru_cache

from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import make_moss_creatures as C  # noqa: E402
import make_wood_spirit as W  # noqa: E402
from make_moss_creatures import canvas, cols, curve, finish, frame_canvas, put, sculpt, shape, tufts  # noqa: E402

TAU = math.tau
ease = W.ease
SCALE = cols("#3a1830", "#8a2f44", "#e0624a", "#ffae62", "#fff0b4")
BELLY = cols("#a86a58", "#f2c08a", "#fff2cc", "#ffffff")
FIN = cols("#5a1f46", "#c04a6a", "#ff9a7c", "#ffdca0")
STRAW = cols("#4a2f22", "#8f6638", "#d2a65a", "#f4d892", "#fff8d8")
SILK = cols("#5a1838", "#b83a56", "#f07a78")
WET = cols("#141022", "#2c2338", "#54414c", "#8a6e62", "#d2b08a")
GHOST = (150, 240, 226)


def fan(size, root, tips, tone, seed):
    """Vây quạt: màng mỏng giữa các tia, mép tưa."""
    m = shape(size, lambda d: d.polygon([root, *curve(tips, 4)[: len(tips) * 4 - 3]], fill=255), 1.4)
    im = sculpt(m, tone, seed, (5, 12), 0.4, 0.5)
    d = ImageDraw.Draw(im)
    for t in tips:
        d.line([root, t], fill=tone[-1] + (150,), width=4)
    im.putalpha(ImageChops.multiply(im.getchannel("A"), m.point(lambda v: int(v * 0.94))))
    return im


# ---------- Cá Mặc Cả ----------
@lru_cache(None)
def fish_parts():
    w, h = 400, 270
    pts = [(24, 140), (90, 66), (200, 30), (300, 48), (372, 112), (384, 146), (352, 196), (260, 240), (150, 230), (70, 184)]
    m = shape((w, h), lambda d: d.polygon(curve(pts), fill=255))
    body = sculpt(m, SCALE, 3, (7, 7), 0.35, 1.5)
    low = shape((w, h), lambda d: d.polygon(curve([(120, 190), (230, 172), (370, 150), (386, 196), (260, 262), (130, 250)]), fill=255), 9)
    body.alpha_composite(sculpt(ImageChops.multiply(low, m), BELLY, 4, (8, 8), 0.25, 1.0))
    # Vảy xếp ngói: mỗi vảy một cung sáng, vài vảy là đồng tiền vàng.
    d = ImageDraw.Draw(body)
    r = random.Random(6)
    for row in range(8):
        for i in range(12):
            x, y = 58 + i * 23 + (row % 2) * 11, 62 + row * 18
            if x > 290 or m.getpixel((min(w - 1, x), min(h - 1, y))) < 250 or y > 200 - (x - 60) * 0.12:
                continue
            coin = r.random() < 0.13
            c = (255, 226, 120, 255) if coin else (120, 34, 50, 150)
            d.arc((x - 13, y - 13, x + 13, y + 13), -80, 80, fill=c, width=4)
            if coin:
                d.ellipse((x - 9, y - 9, x + 9, y + 9), fill=(255, 208, 92, 255), outline=(190, 112, 44, 255), width=2)
                d.rectangle((x - 3, y - 3, x + 3, y + 3), fill=(150, 78, 40, 255))
    d.arc((236, 52, 324, 226), -76, 78, fill=(132, 34, 48, 255), width=7)
    d.arc((230, 52, 318, 226), -72, 74, fill=(255, 206, 130, 190), width=3)
    tail = fan((210, 260), (196, 130), [(18, 14), (52, 66), (30, 104), (60, 130), (26, 162), (54, 200), (14, 246)], FIN, 7)
    top = fan((240, 140), (150, 134), [(20, 104), (40, 56), (86, 18), (140, 10), (196, 30), (226, 80)], FIN, 8)
    side = fan((130, 130), (112, 24), [(10, 40), (16, 74), (34, 100), (66, 120), (98, 112)], FIN, 9)
    return {"body": (body, (200, 140)), "tail": (tail, (190, 130)), "top": (top, (130, 126)), "side": (side, (108, 26))}


def fish_draw(tilt=0, tail=0, jaw=0, fin=0, sx=1, sy=1, y=0, sleepy=False, coins=0.0):
    p = fish_parts()
    cv = frame_canvas()
    a = math.radians(tilt)
    c, s = math.cos(a), math.sin(a)
    cy = -38 + y

    def at(x, yy):
        return x * c - yy * s, cy + x * s + yy * c

    put(cv, p["tail"], at(-54, 1), tilt + tail, 1 - abs(tail) / 90, 1)
    put(cv, p["top"], at(-4, -30), tilt + fin * 0.4, 1, 1 + fin * 0.01)
    put(cv, p["body"], at(0, 0), tilt, sx, sy)
    put(cv, p["side"], at(24, 14), tilt - 14 + fin)
    d = ImageDraw.Draw(cv)
    X = [W.P(*at(62, 2)), W.P(*at(46 - jaw * 4, 12 + jaw * 5)), W.P(*at(62 - jaw * 3, 7 + jaw * 21))]
    if jaw > 0.08:
        d.polygon(X, fill=(74, 14, 34, 255))
        d.line([X[1], X[2]], fill=(255, 226, 178, 255), width=9)
        for i in range(3):
            u = (i + 0.5) / 3
            q0 = (X[0][0] + (X[1][0] - X[0][0]) * u, X[0][1] + (X[1][1] - X[0][1]) * u)
            d.polygon([(q0[0] - 7, q0[1]), (q0[0] + 7, q0[1]), (q0[0], q0[1] + 17)], fill=(255, 252, 236, 255))
    else:
        d.line([X[0], X[1]], fill=(92, 22, 40, 255), width=7)
    ex, ey = W.P(*at(40, -12))
    r = 9 * W.SS
    if sleepy:
        d.arc((ex - r, ey - r * 0.7, ex + r, ey + r * 0.7), 15, 165, fill=(66, 18, 36, 255), width=7)
    else:
        d.ellipse((ex - r * 1.18, ey - r * 1.18, ex + r * 1.18, ey + r * 1.18), fill=(120, 34, 44, 255))
        d.ellipse((ex - r, ey - r, ex + r, ey + r), fill=(255, 244, 206, 255))
        d.ellipse((ex - r * 0.2, ey - r * 0.55, ex + r * 0.72, ey + r * 0.5), fill=(38, 16, 38, 255))
        d.ellipse((ex + r * 0.02, ey - r * 0.4, ex + r * 0.3, ey - r * 0.12), fill=(255, 255, 255, 255))
        # Lông mày tính toán, kính lão bé xíu của lái buôn
        W.twig(d, W.bez(at(30, -25), at(41, -27), at(51, -20)), 5, 2.4, SCALE[:3])
    # Râu cá trê
    for k in range(2):
        W.twig(d, W.bez(at(56, 6 + k * 3), at(70, 16 + k * 5), at(64 - k * 9 - tail * 0.1, 32 + k * 5)), 2.6, 1.2, SCALE[1:4])
    return finish(cv)


def fish_leap(t):
    tilt = -58 + 116 * t
    flap = math.sin(TAU * t * 2.5)
    jaw = max(0.12, math.sin(math.pi * min(1, t * 1.15)))
    return fish_draw(tilt, flap * 26, jaw, flap * 18, 1 + 0.05 * math.cos(TAU * t), 1)


def fish_swim(t):
    b = math.sin(TAU * t)
    return fish_draw(b * 3, b * 20, 0, b * 12, y=b * 2)


def fish_hurt(t):
    k = math.sin(math.pi * (0.3 + 0.7 * t))
    return fish_draw(-24 * k, 30 * k, 0.7 * k, 30 * k, 1 - 0.1 * k, 1 + 0.1 * k)


def fish_death(t):
    k = ease(t)
    return fish_draw(150 * k, math.sin(TAU * t * 1.5) * 18 * (1 - t), 0.2 * (1 - k), 8 * (1 - k), y=10 * k, sleepy=True)


# ---------- Nón Lá Bay ----------
@lru_cache(None)
def hat_parts():
    w, h = 480, 260
    cone = [(14, 206), (238, 14), (466, 206)]
    m = shape((w, h), lambda d: (d.polygon(cone, fill=255), d.ellipse((14, 160, 466, 250), fill=255)), 1.6)
    hat = sculpt(m, STRAW, 3, (3, 16), 0.4, 1.4)
    d = ImageDraw.Draw(hat)
    r = random.Random(4)
    for i in range(60):
        u = (i + 0.5) / 60 * 2 - 1
        x1 = 240 + u * 224
        y1 = 206 + 42 * math.sqrt(max(0, 1 - u * u))
        d.line([(238 + u * 5, 18), (x1, y1)], fill=(92, 58, 34, r.randint(60, 130)), width=2)
    for i in range(1, 11):
        t = i / 11
        ww, yy = 226 * t, 14 + 192 * t
        d.arc((240 - ww, yy - 44 * t, 240 + ww, yy + 44 * t), 8, 172, fill=(128, 82, 44, 210), width=4)
        d.arc((240 - ww, yy - 47 * t, 240 + ww, yy + 41 * t), 8, 172, fill=(255, 244, 200, 130), width=2)
    # Miếng vá thêu hoa, đỉnh nón buộc chỉ
    d.ellipse((222, 6, 254, 34), fill=(176, 52, 66, 255))
    d.ellipse((228, 9, 242, 20), fill=(250, 140, 124, 255))
    for x, y in ((130, 168), (330, 186), (290, 116)):
        for k in range(5):
            a = k * TAU / 5
            d.ellipse((x + math.cos(a) * 11 - 8, y + math.sin(a) * 9 - 7, x + math.cos(a) * 11 + 8, y + math.sin(a) * 9 + 7), fill=(206, 64, 84, 255))
        d.ellipse((x - 5, y - 4, x + 5, y + 4), fill=(255, 226, 130, 255))
    under = canvas((w, 110))
    d = ImageDraw.Draw(under)
    d.ellipse((18, 6, 462, 92), fill=(58, 34, 40, 255))
    d.ellipse((60, 16, 420, 86), fill=(32, 18, 34, 255))
    return {"hat": (hat, (240, 206)), "under": (under, (240, 48))}


def ribbon(cv, x, y, phase, ln, amp, back):
    d = ImageDraw.Draw(cv)
    pts = [(x - math.sin(i / 13 * 2.6 + phase) * amp * i / 13 + back * i / 13, y + ln * i / 13) for i in range(14)]
    W.twig(d, pts, 9, 4, SILK)


def hat_draw(tilt=0, spin=0.0, sway=0.0, back=0.0, y=0.0, eye=1.0, hot=0.0, sleepy=False, blur=0.0):
    p = hat_parts()
    cv = frame_canvas()
    a = math.radians(tilt)
    c, s = math.cos(a), math.sin(a)
    cy = -32 + y

    def at(x, yy):
        return x * c - yy * s, cy + x * s + yy * c

    for q in (-1, 1):
        ribbon(cv, *at(q * 44, 20), sway + q, 52 - 10 * hot, 14, back)
    put(cv, p["under"], at(0, 17), tilt, 1, 1)
    # Đôi mắt đom đóm trong bóng nón
    for q in (-1, 1):
        x, yy = at(8 + q * 17, 31)
        col = (255, 128, 74) if hot > 0.5 else (255, 222, 122)
        if sleepy:
            d = ImageDraw.Draw(cv)
            X, Y = W.P(x, yy)
            d.arc((X - 15, Y - 9, X + 15, Y + 11), 10, 170, fill=(255, 222, 150, 255), width=6)
            continue
        W.add_glow(cv, x, yy, 13 + 5 * hot, col, 0.8 * eye)
        d = ImageDraw.Draw(cv)
        X, Y = W.P(x, yy)
        r = 6 * W.SS
        d.ellipse((X - r, Y - r * eye, X + r, Y + r * eye), fill=(255, 250, 220, 255))
        d.ellipse((X + r * 0.05, Y - r * 0.55 * eye, X + r * 0.75, Y + r * 0.55 * eye), fill=(70, 26, 30, 255))
    if blur > 0:
        for k in (3, 2, 1):
            g = frame_canvas()
            put(g, p["hat"], at(-k * 13 * blur, 2 + k), tilt)
            g.putalpha(g.getchannel("A").point(lambda v, k=k: int(v * 0.13 * (4 - k))))
            cv.alpha_composite(g)
    put(cv, p["hat"], at(0, 10), tilt + math.sin(spin) * 3, 1 - 0.05 * abs(math.sin(spin)), 1)
    return finish(cv)


def hat_hover(t):
    b = math.sin(TAU * t)
    return hat_draw(b * 5, 0, TAU * t, -6, 0, 1 if t < 0.88 else 0.15)


def hat_tilt(t):
    k = ease(min(1, t / 0.5))
    shake = math.sin(t * TAU * 7) * 1.6 * k
    return hat_draw(-26 * k + shake, 0, t * 6, 20 * k, 4 * k, 1, k)


def hat_fly(t):
    return hat_draw(16 + math.sin(TAU * t) * 3, TAU * t, TAU * t * 2, -62, 0, 0.7, 1, False, 1)


def hat_dizzy(t):
    a = TAU * t
    return hat_draw(math.sin(a) * 20, 0, a, math.cos(a) * 14, 8 + abs(math.sin(a)) * 5, 0.42)


def hat_hurt(t):
    k = math.sin(math.pi * (0.3 + 0.7 * t))
    return hat_draw(-34 * k, 0, 2, 24 * k, -8 * k, 1.1)


def hat_death(t):
    k = ease(t)
    return hat_draw(math.sin(TAU * t * 1.5) * 26 * (1 - k), 0, t * 5, 8 * (1 - k), 26 * k, 1, 0, True)


# ---------- Ghe Không Người ----------
@lru_cache(None)
def boat_parts():
    w, h = 880, 330
    side = [(10, 40), (120, 118), (420, 150), (720, 110), (868, 6), (850, 130), (740, 262), (560, 312), (300, 312), (130, 258), (40, 150)]
    hull = sculpt(shape((w, h), lambda d: d.polygon(curve(side), fill=255)), WET, 5, (26, 3), 0.8, 1.4)
    d = ImageDraw.Draw(hull)
    rim = [(18 + i * 21.2, 46 + 112 * math.sin(math.pi * (i / 40) ** 0.86) ** 0.72 - 44 * max(0, i / 40 - 0.8) * 5) for i in range(41)]
    for c, ww, off in (((40, 20, 34), 20, 6), ((120, 60, 72), 13, 3), ((214, 150, 128), 4, -2)):
        d.line([(x, y + off) for x, y in rim], fill=c + (255,), width=ww, joint="curve")
    # Ván nứt lộ ánh ma trơi, mắt ghe ở mũi
    r = random.Random(8)
    for x, y, ln in ((210, 220, 90), (420, 262, 120), (560, 200, 70)):
        pts = [(x + i * ln / 7, y + r.uniform(-6, 6)) for i in range(8)]
        d.line(pts, fill=(18, 12, 26, 255), width=13)
        d.line(pts, fill=(96, 214, 200, 255), width=4)
    tufts(hull, lambda x, y: y > 236, 170, 30, cols("#1c3a3c", "#3a6f62", "#7fc09a"), 9, True)
    cover = shape((470, 250), lambda d: (d.pieslice((14, 14, 456, 470), 180, 360, fill=255)), 2)
    mui = sculpt(cover, cols("#2a1c26", "#5a4034", "#94704a", "#d2ae74"), 11, (4, 14), 0.8, 1.0)
    d = ImageDraw.Draw(mui)
    for i in range(1, 8):
        x = 14 + i * 55
        d.arc((x - 40, 20, x + 40, 460), 200, 290, fill=(52, 34, 34, 220), width=6)
    d.ellipse((330, 92, 440, 262), fill=(18, 12, 28, 255))
    return {"hull": (hull, (440, 296)), "mui": (mui, (235, 236))}


def boat_draw(x=0.0, y=0.0, pitch=0.0, flame=1.0, hot=0.0, oar=0.0, eye=1.0):
    p = boat_parts()
    cv = frame_canvas()
    a = math.radians(pitch)
    c, s = math.cos(a), math.sin(a)

    def at(u, v):
        return x + u * c - v * s, y + u * s + v * c

    col = (255, 132, 92) if hot > 0.5 else GHOST
    d = ImageDraw.Draw(cv)
    W.twig(d, W.bez(at(-70, -74), at(-104 + oar * 12, -34), at(-132 + oar * 26, 4)), 8, 7, WET[1:4])
    put(cv, p["mui"], at(-20, -50), pitch)
    # Bóng người chèo chỉ còn là đốm sáng dưới mui
    gx, gy = at(28, -86)
    W.add_glow(cv, gx, gy, 38 * flame, col, 0.65)
    W.add_glow(cv, gx, gy, 15 * flame, (240, 255, 248), 0.95)
    put(cv, p["hull"], at(0, 0), pitch)
    d = ImageDraw.Draw(cv)
    W.twig(d, W.bez(at(106, -70), at(108, -128), at(133, -147)), 7, 5, WET[1:4])
    lx, ly = at(138, -128)
    W.add_glow(cv, lx, ly, 34 * flame, col, 0.8)
    d = ImageDraw.Draw(cv)
    X, Y = W.P(lx, ly)
    d.line([W.P(*at(133, -146)), (X, Y - 34)], fill=(30, 20, 30, 255), width=5)
    d.ellipse((X - 24, Y - 32, X + 24, Y + 32), fill=tuple(int(v * 0.72) for v in col) + (255,), outline=(36, 24, 36, 255), width=6)
    d.ellipse((X - 11, Y - 17, X + 11, Y + 17), fill=(255, 255, 246, 255))
    ex, ey = W.P(*at(98, -46))
    r = 11 * W.SS
    d.ellipse((ex - r * 1.5, ey - r, ex + r * 1.5, ey + r), fill=(20, 12, 26, 255))
    if eye > 0.15:
        d.ellipse((ex - r * 1.25, ey - r * 0.8 * eye, ex + r * 1.25, ey + r * 0.8 * eye), fill=(244, 236, 214, 255))
        d.ellipse((ex, ey - r * 0.62 * eye, ex + r, ey + r * 0.62 * eye), fill=((170, 40, 30) if hot > 0.5 else (30, 70, 78)) + (255,))
    else:
        d.arc((ex - r, ey - r * 0.6, ex + r, ey + r * 0.6), 10, 170, fill=(230, 214, 190, 255), width=6)
    # Mớn nước: phần chìm nhòa vào màu hoàng hôn
    a = cv.getchannel("A")
    m = Image.new("L", cv.size, 255)
    q = ImageDraw.Draw(m)
    y0 = W.P(0, -10)[1]
    for i in range(int(14 * W.SS)):
        q.line([(0, y0 + i), (cv.width, y0 + i)], fill=int(255 * (1 - i / (14 * W.SS))))
    q.rectangle((0, y0 + 14 * W.SS, cv.width, cv.height), fill=0)
    cv.putalpha(ImageChops.multiply(a, m))
    return finish(cv)


def boat_drift(t):
    b = math.sin(TAU * t)
    return boat_draw(0, b * 2.4, math.cos(TAU * t) * 1.8, 0.9 + 0.1 * math.sin(TAU * t * 3), 0, b)


def boat_back(t):
    k = ease(min(1, t / 0.55))
    return boat_draw(-16 * k + math.sin(t * TAU * 6) * 1.6 * k, 2 * k, -7 * k, 1 + 0.5 * k, 1, -k)


def boat_ram(t):
    b = math.sin(TAU * t)
    return boat_draw(6, -4 + b * 3, -5 + math.cos(TAU * t) * 3, 1.35 + 0.15 * b, 1, 1)


def boat_idle(t):
    b = math.sin(TAU * t)
    return boat_draw(0, 5 + b * 2, 3 + b * 2, 0.55 + 0.1 * b, 0, 0, 0.35)


def boat_hurt(t):
    k = math.sin(math.pi * (0.3 + 0.7 * t))
    return boat_draw(-12 * k, 0, -9 * k, 0.6, 0, 0, 0.3)


def boat_death(t):
    k = ease(t)
    return boat_draw(0, 62 * k, 15 * k, 1 - 0.7 * k, 0, 0, max(0, 0.6 - t * 1.5))


C.REL = "assets/sprites/dusk"
C.ZONE = "zone_dusk_market"
C.BEASTS = {
    "coinfish": (240, 230, 120, 150, {
        "leap": (fish_leap, 16, False, 1.15), "swim": (fish_swim, 10, True, 0.7), "hurt": (fish_hurt, 6, False, 0.26), "death": (fish_death, 14, False, 1.1)}, 0.9),
    "leafhat": (220, 190, 110, 136, {
        "hover": (hat_hover, 14, True, 2.2), "tilt": (hat_tilt, 10, False, 0.7), "fly": (hat_fly, 8, True, 0.26), "dizzy": (hat_dizzy, 12, True, 1.2),
        "hurt": (hat_hurt, 6, False, 0.26), "death": (hat_death, 13, False, 1.1)}, 1.0),
    "ghostboat": (400, 260, 196, 226, {
        "drift": (boat_drift, 14, True, 2.6), "back": (boat_back, 12, False, 1.0), "ram": (boat_ram, 8, True, 0.5), "idle": (boat_idle, 12, True, 1.8),
        "hurt": (boat_hurt, 6, False, 0.26), "death": (boat_death, 13, False, 1.1)}, 0.92),
}

if __name__ == "__main__":
    C.main()
