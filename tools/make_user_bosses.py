"""Kình Ngư, Mẹ Rễ và đồ nghề của hai trận trùm, cắt từ bộ hình của người chơi (F40).

Hai trùm là một hình liền; game uốn hình bằng lưới (src/scenes/bend_mesh.ts).
Cách dùng: python3 tools/make_user_bosses.py [thư mục ra]
"""
import os
import random
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from art_matte import UP, cut, sheet  # noqa: E402
from import_spritecanvas import normal_map  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "public", "assets", "sprites", "user")
L3 = Image.LANCZOS


def poly_mask(size, points, soft=1.2):
    m = Image.new("L", size)
    ImageDraw.Draw(m).polygon(points, fill=255)
    return m.filter(ImageFilter.GaussianBlur(soft))


def save(name, im, lit=False, quality=86):
    im.save(os.path.join(OUT, f"{name}{'_albedo' if lit else ''}.webp"), quality=quality, alpha_quality=70, method=6)
    if lit:
        base = Image.new("RGB", im.size, (128, 128, 255))
        bump = normal_map(im)
        base.paste(bump, (0, 0), bump)
        base.resize((im.width // 2, im.height // 2), Image.BILINEAR).save(os.path.join(OUT, f"{name}_normal.webp"), quality=60, method=6)


def fit(im, w, h, anchor="bottom"):
    """Cắt sát rồi đặt vừa khung w×h."""
    im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox())
    k = min(w / im.width, h / im.height)
    im = im.convert("RGBa").resize((round(im.width * k), round(im.height * k)), L3).convert("RGBA")
    o = Image.new("RGBA", (w, h))
    o.paste(im, ((w - im.width) // 2, h - im.height if anchor == "bottom" else (h - im.height) // 2))
    return o


def cutout(sheet_name, box, points, soft=1.2):
    """Cắt theo đa giác vẽ tay, cho phần có nền là tranh."""
    im = sheet(sheet_name).crop(box).resize(((box[2] - box[0]) * UP, (box[3] - box[1]) * UP), L3)
    im = im.convert("RGB").filter(ImageFilter.UnsharpMask(2.2, 90, 2)).convert("RGBA")
    im.putalpha(poly_mask(im.size, [((x - box[0]) * UP, (y - box[1]) * UP) for x, y in points], soft))
    return im


# --- Kình Ngư --------------------------------------------------------------------------------
WHALE = [(26, 42), (38, 42), (48, 62), (62, 82), (100, 94), (150, 99), (180, 112), (199, 140), (222, 110), (285, 98), (312, 66),
         (328, 54), (337, 72), (326, 140), (296, 182), (258, 212), (246, 240), (272, 290), (308, 326), (336, 346), (344, 318),
         (382, 332), (428, 368), (468, 361), (545, 350), (562, 328), (645, 328), (690, 338), (755, 312), (800, 309), (900, 319),
         (990, 317), (1030, 332), (1049, 358), (1068, 378), (1052, 440), (1004, 512), (930, 594), (850, 645), (812, 662), (806, 745),
         (750, 828), (716, 822), (718, 702), (560, 706), (528, 766), (450, 800), (362, 838), (282, 824), (290, 802), (350, 760),
         (426, 662), (360, 632), (290, 570), (226, 462), (204, 400), (190, 318), (184, 250), (106, 206), (50, 150), (24, 80)]
WATERLINE = 0.8  # phần hình nằm trên mặt nước


def whale():
    box = (50, 735, 415, 1020)
    im = cut("zones", box, tol=22, sharp=5, speck=2000, pocket=6, glow=0)
    im.putalpha(ImageChops.multiply(im.getchannel("A"), poly_mask(im.size, WHALE)))
    k = 820 / im.width
    h = round(im.height * WATERLINE)
    im = im.crop((0, 0, im.width, h))
    size = (820, round(h * k))
    out = im.convert("RGBa").resize(size, L3).convert("RGBA")
    save("dw_back", out, lit=True)
    # sổ nợ trên lưng: chỉ phần giấy, đổi sang ánh vàng đỏ
    a = np.asarray(im).astype(np.float32)
    paper = np.clip((a[..., 0] - a[..., 2] - 12) / 30, 0, 1) * np.clip((a[..., 0] - 105) / 50, 0, 1) * (a[..., 3] / 255)
    ink = Image.fromarray((paper * 255).astype(np.uint8)).resize(size, L3)
    halo = ink.filter(ImageFilter.GaussianBlur(9))
    glow = np.maximum(np.asarray(ink) * 0.62, np.asarray(halo) * 0.8)
    rgb = np.ones((*glow.shape, 3)) * np.array((255, 150, 70))
    save("dw_ink", Image.fromarray(np.dstack([rgb, glow]).astype(np.uint8), "RGBA"))
    # mí mắt: màu da quanh mắt, một đường khép cong
    S = 4
    lid = Image.new("RGBA", (64 * S, 48 * S))
    d = ImageDraw.Draw(lid)
    d.ellipse((8 * S, 6 * S, 56 * S, 42 * S), fill=(62, 92, 118, 255))
    d.ellipse((14 * S, 8 * S, 50 * S, 28 * S), fill=(78, 112, 138, 255))
    lid = lid.filter(ImageFilter.GaussianBlur(3 * S))
    d = ImageDraw.Draw(lid)
    d.arc((13 * S, 8 * S, 51 * S, 34 * S), 12, 168, fill=(14, 24, 38, 255), width=int(3.4 * S))
    d.arc((16 * S, 14 * S, 48 * S, 41 * S), 25, 155, fill=(34, 56, 78, 200), width=int(1.6 * S))
    save("dw_lid", lid.resize((64, 48), L3))
    print("whale", size, "eye", 686 * k, 485 * k)


# --- mảnh của trận Kình Ngư: ô ở zones.jpg, đổi từ tọa độ bảng phóng 3 lần --------------------
def cell(x0, y0, x1, y1, oy=650):
    return tuple(round(v) for v in (425 + x0 / 3, oy + y0 / 3, 425 + x1 / 3, oy + y1 / 3))


def pieces():
    tail = cut("zones", cell(1340, 600, 1625, 850), tol=16, speck=400, sharp=4,
               keep=[(x / 3 + 425, y / 3 + 650) for x, y in ((1484, 612), (1512, 622), (1542, 682), (1622, 655), (1618, 700), (1580, 722), (1548, 730), (1520, 770), (1500, 812), (1425, 812), (1440, 785), (1484, 758), (1504, 716), (1482, 650))])
    save("dw_tail", fit(tail, 420, 330), lit=True)
    ripple = [(838 + 100 * np.cos(t), 822 + 22 * np.sin(t)) for t in np.linspace(0.6, np.pi - 0.6, 14)]
    spout = cut("zones", cell(700, 566, 975, 850), tol=18, speck=30, sharp=4, aura=60, aura_px=5,
                keep=[(x / 3 + 425, y / 3 + 650) for x, y in [(728, 570), (945, 570), (945, 700), (900, 700), (885, 740), (885, 800), *ripple, (790, 800), (790, 740), (770, 710), (728, 710)]])
    save("dw_spout", fit(spout, 330, 430))
    page = cut("zones", cell(190, 628, 312, 752), tol=26, speck=200, sharp=4, aura=70, aura_px=10)
    save("dw_page", fit(page, 128, 128, "mid"))
    crane = cut("zones", cell(1040, 1050, 1270, 1212), tol=26, speck=200, sharp=4, keep=[(x / 3 + 425, y / 3 + 650) for x, y in (
        (1084, 1054), (1112, 1118), (1135, 1150), (1165, 1118), (1200, 1128), (1218, 1094), (1240, 1088), (1266, 1124), (1244, 1118), (1236, 1150),
        (1206, 1213), (1166, 1193), (1045, 1205), (1048, 1196), (1106, 1160))])
    save("dw_crane", fit(crane, 120, 88))


# --- Mẹ Rễ -----------------------------------------------------------------------------------
TREE = [(137, 250), (137, 263), (160, 266), (172, 275), (176, 285), (174, 297), (165, 306), (158, 306), (153, 305), (147, 311), (143, 318),
        (136, 320), (139, 325), (135, 332), (140, 334), (137, 345), (131, 358), (127, 362), (124, 351), (119, 347), (116, 353), (122, 356),
        (126, 368), (126, 376), (118, 390), (110, 403), (104, 406), (92, 402), (97, 410), (99, 420), (106, 426), (117, 432), (114, 436),
        (122, 441), (139, 443), (135, 455), (128, 464), (115, 468), (100, 464), (86, 471), (80, 482), (74, 494), (64, 500), (54, 506),
        (60, 512), (64, 518), (74, 527), (84, 520), (100, 514), (118, 512), (130, 511), (129, 520), (122, 528), (111, 534), (118, 536),
        (131, 531), (137, 519), (141, 508), (160, 503), (173, 509), (168, 522), (155, 533), (140, 542), (158, 544), (170, 536), (180, 527),
        (195, 525), (212, 533), (216, 540), (209, 552), (222, 547), (232, 550), (241, 552), (230, 541), (226, 529), (215, 519), (201, 513),
        (208, 512), (216, 514), (226, 500), (250, 498), (264, 505), (276, 511), (295, 509), (308, 513), (306, 522), (298, 528), (296, 538),
        (306, 541), (304, 532), (314, 522), (320, 521), (335, 533), (352, 537), (368, 536), (352, 530), (338, 523), (329, 510), (325, 498),
        (330, 491), (342, 493), (352, 502), (356, 502), (350, 492), (338, 487), (345, 483), (356, 485), (365, 497), (380, 506), (400, 511),
        (415, 512), (400, 504), (382, 497), (375, 485), (370, 474), (356, 466), (345, 466), (330, 470), (320, 468), (312, 460), (306, 455),
        (306, 420), (299, 416), (303, 408), (313, 409), (316, 418), (330, 426), (339, 430), (340, 438), (345, 428), (350, 420), (353, 405),
        (350, 395), (342, 385), (337, 376), (328, 367), (320, 360), (310, 359), (307, 355), (303, 345), (301, 340), (302, 328), (296, 322),
        (296, 316), (288, 318), (281, 313), (285, 305), (288, 290), (290, 280), (300, 272), (320, 268), (333, 271), (346, 264), (358, 250)]
HOLES = [[(126, 254), (150, 251), (166, 253), (179, 261), (177, 266), (160, 260), (138, 258)], [(91, 502), (92, 494), (100, 488), (111, 490), (104, 500)], [(291, 393), (301, 393), (302, 398), (299, 406), (297, 416), (286, 415)],
         [(286, 377), (298, 385), (288, 388), (282, 411), (275, 402)], [(149, 397), (155, 388), (153, 408), (156, 418), (151, 412)]]
LIFT, SIDE = 96, 34  # tán lá nới thêm lên trên và sang hai bên (px nguồn)
FRAME = (50, 168, 420, 556)
FACE = (243, 302, 0.7)  # tâm và cỡ mặt trên thân


def leaf_crown(size, k, r):
    """Mặt nạ tán: khối bầu dục viền bằng hàng trăm chiếc lá."""
    m = Image.new("L", size)
    d = ImageDraw.Draw(m)
    w, _ = size
    cx = w / 2
    blobs = [(cx, 96, 150, 84), (cx - 120, 128, 92, 60), (cx + 122, 126, 90, 62), (cx - 60, 70, 96, 62), (cx + 66, 66, 98, 58),
             (cx - 168, 150, 48, 34), (cx + 170, 150, 46, 34)]
    for x, y, rx, ry in blobs:
        x, y, rx, ry = (v if i == 0 else v * k for i, v in enumerate((x, y, rx, ry)))
        d.ellipse((x - rx, y - ry, x + rx, y + ry), fill=255)
        for _ in range(110):
            a = r.uniform(0, 6.283)
            s = r.uniform(5, 11) * k
            lx, ly = x + np.cos(a) * rx * r.uniform(0.93, 1.05), y + np.sin(a) * ry * r.uniform(0.93, 1.06)
            t = np.arctan2(np.sin(a) + 0.5, np.cos(a)) + r.uniform(-0.7, 0.7)
            c, n = np.array((np.cos(t), np.sin(t))) * s, np.array((-np.sin(t), np.cos(t))) * s * 0.42
            o = np.array((lx, ly))
            d.polygon([tuple(p) for p in (o - c * 0.8, o + n - c * 0.1, o + n * 0.7 + c * 0.5, o + c * 1.2, o - n * 0.7 + c * 0.5, o - n - c * 0.1)], fill=255)
    return m


def clumps(big, at, r):
    """Phủ nửa trên của tán bằng chính các chùm lá trong tranh, chùm xa tối, chùm gần sáng."""
    top = Image.new("RGBA", big.size, (16, 46, 44, 255))
    fade = Image.new("L", big.size)
    ImageDraw.Draw(fade).rectangle((0, 0, big.width, at(0, 172)[1]), fill=255)
    big.paste(top, (0, 0), fade.filter(ImageFilter.GaussianBlur(20)))
    src = sheet("zones")
    pads = []
    for box in ((98, 168, 160, 212), (142, 168, 222, 206), (278, 168, 352, 203), (345, 205, 398, 240)):
        im = src.crop(box).resize(((box[2] - box[0]) * UP, (box[3] - box[1]) * UP), L3).filter(ImageFilter.UnsharpMask(2.2, 90, 2))
        c = np.asarray(im).astype(np.float32)
        key = np.clip((c[..., 1] - c[..., 2] - 12) / 22, 0, 1) * np.clip((c[..., 1] - c[..., 0] + 14) / 16, 0, 1) * np.clip((c[..., 1] - 58) / 26, 0, 1)
        m = Image.fromarray((key * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))
        rim = Image.new("L", m.size)
        ImageDraw.Draw(rim).ellipse((2, 2, m.width - 3, m.height - 3), fill=255)
        im = im.convert("RGBA")
        im.putalpha(ImageChops.multiply(m, rim.filter(ImageFilter.GaussianBlur(10))))
        pads.append(im)
    spots = [(r.uniform(66, 404), r.uniform(84, 182), i / 60) for i in range(60)]
    for x, y, near in spots:
        im = pads[r.randrange(4)]
        k = r.uniform(0.85, 1.25)
        im = im.resize((round(im.width * k), round(im.height * k)), L3).rotate(r.uniform(-24, 24), expand=True, resample=Image.BICUBIC)
        if r.random() < 0.5:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        light = (0.42 + 0.5 * near) * (1.12 - 0.3 * (y - 84) / 98)
        c = np.asarray(im).astype(np.float32).copy()
        c[..., :3] = c[..., :3] * light + np.array((4, 16, 18)) * (1 - near)
        im = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8), "RGBA")
        px, py = at(x, y)
        layer = Image.new("RGBA", big.size)
        layer.paste(im, (round(px - im.width / 2), round(py - im.height / 2)))
        big.alpha_composite(layer)


def face(kind):
    """Hai mắt gỗ từ ô cận mặt, viền mờ để hòa vào thân cây."""
    box = (446, 508, 562, 560)
    im = sheet("zones").crop(box).resize((116 * UP, 52 * UP), L3).convert("RGB")
    m = Image.new("L", im.size)
    d = ImageDraw.Draw(m)
    for x in (475, 534):
        d.ellipse(((x - 446 - 21) * UP, (529 - 508 - 14) * UP, (x - 446 + 21) * UP, (529 - 508 + 20) * UP), fill=255)
    im = im.convert("RGBA")
    im.putalpha(m.filter(ImageFilter.GaussianBlur(9)))
    if kind == "closed":
        return im
    eye = Image.new("RGBA", im.size)
    d = ImageDraw.Draw(eye)
    for x, w in ((475.5, 15.5), (533.5, 13.5)):
        cx, cy = (x - 446) * UP, (537 - 508) * UP
        hw = w * UP
        t = np.linspace(-1, 1, 40)
        top = [(cx + u * hw, cy - (1 - u * u) * 10 * UP) for u in t]
        low = [(cx + u * hw, cy + (1 - u * u) * 2.6 * UP) for u in t[::-1]]
        d.polygon(top + low, fill=(30, 16, 10, 255))
        inner = Image.new("L", im.size)
        ImageDraw.Draw(inner).polygon([(a, b + 3) for a, b in top] + [(a, b - 2) for a, b in low], fill=255)
        ball = Image.new("RGBA", im.size)
        b = ImageDraw.Draw(ball)
        for i in range(14, 0, -1):
            q = i / 14
            b.ellipse((cx - 9 * UP * q, cy - 4 * UP - 9 * UP * q, cx + 9 * UP * q, cy - 4 * UP + 9 * UP * q),
                      fill=(255, round(236 - 74 * q), round(168 - 104 * q), 255))
        b.ellipse((cx - 3.4 * UP, cy - 8 * UP, cx + 3.4 * UP, cy - 1 * UP), fill=(60, 26, 12, 255))
        b.ellipse((cx - 3.6 * UP, cy - 8.6 * UP, cx - 0.6 * UP, cy - 5.6 * UP), fill=(255, 250, 220, 255))
        eye.paste(ball, (0, 0), ImageChops.multiply(inner, ball.getchannel("A")))
        d = ImageDraw.Draw(eye)
        d.line(top, fill=(38, 22, 14, 255), width=5, joint="curve")
    return eye.filter(ImageFilter.GaussianBlur(0.8))


def tree():
    r = random.Random(7)
    x0, y0, x1, y1 = FRAME
    src = sheet("zones").crop(FRAME).convert("RGB")
    w, h = src.size
    a = np.pad(np.asarray(src), ((LIFT, 0), (SIDE, SIDE), (0, 0)), mode="reflect")
    big = Image.fromarray(a).resize(((w + SIDE * 2) * UP, (h + LIFT) * UP), L3).filter(ImageFilter.UnsharpMask(2.2, 90, 2)).convert("RGBA")
    at = lambda x, y: ((x - x0 + SIDE) * UP, (y - y0 + LIFT) * UP)
    clumps(big, at, r)
    body = poly_mask(big.size, [at(*p) for p in TREE])
    for hole in HOLES:
        body = ImageChops.multiply(body, ImageChops.invert(poly_mask(big.size, [at(*p) for p in hole])))
    crown = leaf_crown(big.size, UP, r).filter(ImageFilter.GaussianBlur(1))
    big.putalpha(ImageChops.lighter(body, crown))
    shut = face("closed")
    k = FACE[2]
    put = lambda im: im.convert("RGBa").resize((round(im.width * k), round(im.height * k)), L3).convert("RGBA")
    fx, fy = at(FACE[0], FACE[1])
    small = put(shut)
    big.alpha_composite(small, (round(fx - small.width / 2), round(fy - small.height / 2)))
    size = (960, round(960 * big.height / big.width) // 2 * 2)
    q = size[0] / big.width
    a = np.asarray(big.convert("RGBa").resize(size, L3).convert("RGBA")).astype(np.float32)
    a[..., :3] = 255 * (a[..., :3] / 255) ** 0.8  # ánh rừng trong game khá tối
    save("mr_tree", Image.fromarray(a.astype(np.uint8), "RGBA"), lit=True)
    e = put(face("open"))
    e = e.convert("RGBa").resize((round(e.width * q), round(e.height * q)), L3).convert("RGBA")
    save("mr_eyes", e)
    foot, box = at(228, 520), at(258, 408)
    print("tree", size, "eyes", e.size, "at", fx * q, fy * q, "foot", foot[0] * q, foot[1] * q, "box", box[0] * q, box[1] * q, "px/src", UP * q)


def roots():
    for name, box, keep in (("root_spike", (752, 555, 930, 840), ((885, 570), (912, 590), (905, 640), (850, 670), (818, 710), (822, 760), (838, 730), (846, 740), (830, 775), (850, 780), (872, 752), (888, 758), (870, 785), (850, 800), (872, 818), (850, 826), (770, 826), (755, 815), (778, 790), (786, 760), (757, 740), (757, 730), (772, 728), (765, 690), (800, 650), (832, 636), (828, 610), (842, 612), (850, 628), (885, 605))),):
        im = cut("zones", cell(*box, oy=150), tol=18, speck=300, sharp=5, keep=[(x / 3 + 425, y / 3 + 150) for x, y in keep])
        save(name, fit(im, 240, 330), lit=True)
    box = (71, 285, 108, 340)
    lamp = cutout("zones", box, [(88, 286), (92, 286), (94, 292), (106, 301), (102, 303), (102, 324), (103, 328), (97, 333), (90, 337), (83, 333), (77, 328), (78, 324), (78, 303), (73, 301), (86, 292)], 1.5)
    save("mr_lamp", fit(lamp, 84, 120))


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    whale()
    pieces()
    tree()
    roots()
