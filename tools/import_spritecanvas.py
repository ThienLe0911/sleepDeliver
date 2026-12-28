#!/usr/bin/env python3
"""Nhập sheet CC0 của SpriteCanvas (F21, F22): cắt sát khung, đổi màu, sinh normal map, nén WebP.

Cách dùng: python3 -I tools/import_spritecanvas.py <thư mục đã giải nén các zip>
Thư mục đó có dạng <pack>/<pack>/<pack>-<clip>.png + .json. Cần Pillow (WebP) và numpy.
Ghi ảnh vào public/assets/sprites/spritecanvas/ và phần `sheets` của data/visuals/sprite_actors.json.
"""
import json
import os
import shutil
import sys
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
REL = "assets/sprites/spritecanvas"
OUT = os.path.join(ROOT, "public", REL)
DATA = os.path.join(ROOT, "data", "visuals", "sprite_actors.json")
COLS = 8
PAD = 4
SHEETS = {
    "lam": ("swordsman", ["idle", "run", "jump", "attack", "skill", "hurt", "death"]),
    "keeper": ("cozy-witch", ["idle", "brew"]),
    "ronin": ("lantern-samurai", ["idle"]),
    "slime": ("slime", ["idle", "walk"]),
    "mushroom": ("mushroom", ["idle", "walk", "attack", "hurt", "death"]),
    "goblin": ("goblin", ["idle", "walk", "attack", "hurt", "death"]),
    "golem": ("golem", ["idle", "walk", "attack", "hurt", "death"]),
    "fx": ("effects", ["fireball", "explosion"]),
}


def recolor(im, h0, h1, smin, hue, sat, val):
    """Dời một dải sắc (thang 0..255 của PIL) sang sắc khác, giữ đậm nhạt."""
    alpha = im.getchannel("A")
    hsv = np.array(im.convert("RGB").convert("HSV")).astype(np.float32)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    m = (h >= h0) & (h <= h1) & (s >= smin)
    h[m] = hue
    s[m] = np.minimum(255, s[m] * sat)
    v[m] = np.minimum(255, v[m] * val)
    out = Image.fromarray(np.stack([h, s, v], -1).astype(np.uint8), "HSV").convert("RGBA")
    out.putalpha(alpha)
    return out


# Áo choàng vàng của Lam; lửa thành ma trơi xanh.
RECOLOR = {
    ("lam", None): (36, 100, 60, 31, 1.45, 1.75),
    ("fx", "fireball"): (0, 60, 20, 128, 0.85, 1.05),
}


def normal_map(im):
    """Normal map từ đường viền (nổi khối ở mép) cộng chi tiết sáng tối."""
    alpha = im.getchannel("A")
    edge = np.array(alpha.filter(ImageFilter.GaussianBlur(5))).astype(np.float32) / 255
    detail = np.array(im.convert("L").filter(ImageFilter.GaussianBlur(1))).astype(np.float32) / 255
    dy, dx = np.gradient(edge * 6 + detail * 1.5)
    n = np.stack([-dx, dy, np.ones_like(dx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    rgb = Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8), "RGB").convert("RGBA")
    rgb.putalpha(alpha)
    return rgb


def convert(args):
    src, actor, pack, clip = args
    base = os.path.join(src, pack, pack, f"{pack}-{clip}")
    with open(base + ".json", encoding="utf-8") as f:
        meta = list(json.load(f)["frames"].values())
    sheet = Image.open(base + ".png").convert("RGBA")
    rule = RECOLOR.get((actor, clip)) or RECOLOR.get((actor, None))
    if rule:
        sheet = recolor(sheet, *rule)
    frames = []
    for m in meta:
        r = m["frame"]
        frames.append(sheet.crop((r["x"], r["y"], r["x"] + r["w"], r["y"] + r["h"])))
    boxes = [f.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox() for f in frames]
    boxes = [b for b in boxes if b]
    w, h = frames[0].size
    x0, y0 = max(0, min(b[0] for b in boxes) - PAD), max(0, min(b[1] for b in boxes) - PAD)
    x1, y1 = min(w, max(b[2] for b in boxes) + PAD), min(h, max(b[3] for b in boxes) + PAD)
    # Cỡ chẵn để normal map nửa cỡ khớp khít từng ô.
    cw, ch = (x1 - x0 + 1) // 2 * 2, (y1 - y0 + 1) // 2 * 2
    rows = (len(frames) + COLS - 1) // COLS
    cols = min(COLS, len(frames))
    albedo = Image.new("RGBA", (cw * cols, ch * rows))
    normal = Image.new("RGBA", (cw * cols // 2, ch * rows // 2))
    for i, f in enumerate(frames):
        cell = Image.new("RGBA", (cw, ch))
        cell.paste(f.crop((x0, y0, x1, y1)), (0, 0))
        at = (i % COLS * cw, i // COLS * ch)
        albedo.paste(cell, at)
        normal.paste(normal_map(cell).resize((cw // 2, ch // 2), Image.BILINEAR), (at[0] // 2, at[1] // 2))
    name = f"{actor}_{clip.replace('-', '_')}"
    albedo.save(os.path.join(OUT, f"{name}_albedo.webp"), quality=86, method=6)
    normal.save(os.path.join(OUT, f"{name}_normal.webp"), quality=78, method=4)
    p = meta[0]["pivot"]
    return name, {
        "albedo": f"{REL}/{name}_albedo.webp",
        "normal": f"{REL}/{name}_normal.webp",
        "frameWidth": cw,
        "frameHeight": ch,
        "frames": len(frames),
        "pivot": [round((p["x"] * w - x0) / cw, 4), round((p["y"] * h - y0) / ch, 4)],
    }


def hot_wisp(sheets):
    """Ma trơi lúc báo và lúc lao: cùng ngọn lửa, đổi sang cam; dùng chung normal map."""
    src = Image.open(os.path.join(OUT, "fx_fireball_albedo.webp")).convert("RGBA")
    a = np.array(src).astype(np.float32)
    v = a[..., :3].max(-1) / 255
    s = np.clip((a[..., :3].max(-1) - a[..., :3].min(-1)) / np.maximum(a[..., :3].max(-1), 1) * 1.05, 0, 1)
    # Lõi vàng nhạt, thân cam, viền đỏ; giữ nguyên đậm nhạt của ngọn lửa gốc.
    core, body, rim = (np.array(c, np.float32) for c in ((255, 232, 168), (255, 138, 44), (214, 58, 22)))
    t = s[..., None]
    rgb = np.where(t < 0.6, core + (body - core) * t / 0.6, body + (rim - body) * (t - 0.6) / 0.4)
    a[..., :3] = rgb * v[..., None]
    Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA").save(
        os.path.join(OUT, "fx_fireball_hot_albedo.webp"), quality=86, method=6)
    sheets["fx_fireball_hot"] = {**sheets["fx_fireball"], "albedo": f"{REL}/fx_fireball_hot_albedo.webp"}


def main(src):
    shutil.rmtree(OUT, ignore_errors=True)
    os.makedirs(OUT)
    jobs = [(src, a, pack, c) for a, (pack, clips) in SHEETS.items() for c in clips]
    with Pool(4) as pool:
        sheets = dict(pool.map(convert, jobs, chunksize=1))
    hot_wisp(sheets)
    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)
    data["sheets"] = sheets
    with open(DATA, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    with open(os.path.join(src, "swordsman", "swordsman", "LICENSE.txt"), encoding="utf-8") as f:
        license_text = f.read()
    with open(os.path.join(OUT, "LICENSE.txt"), "w", encoding="utf-8") as f:
        f.write("Nguồn: https://spritecanvas.com/free-sprite-sheets/ (" + ", ".join(p for p, _ in SHEETS.values())
                + ").\nĐã cắt lại khung, đổi màu áo Lam và lửa ma trơi, thêm normal map.\n\n" + license_text)


if __name__ == "__main__":
    main(sys.argv[1])
