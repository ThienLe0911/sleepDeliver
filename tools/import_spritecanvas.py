#!/usr/bin/env python3
"""Nhập sheet CC0 của SpriteCanvas (F21, F22): cắt sát khung, sinh normal map, nén WebP.

Cách dùng: python3 -I tools/import_spritecanvas.py <thư mục đã giải nén các zip>
Dựng lại riêng normal map từ ảnh đã nhập: python3 tools/import_spritecanvas.py --normals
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
    "keeper": ("cozy-witch", ["idle", "brew"]),
    "ronin": ("lantern-samurai", ["idle"]),
    "slime": ("slime", ["idle", "walk"]),
    "mushroom": ("mushroom", ["idle", "walk", "attack", "hurt", "death"]),
    "goblin": ("goblin", ["idle", "walk", "attack", "hurt", "death"]),
    "golem": ("golem", ["idle", "walk", "attack", "hurt", "death"]),
    "fx": ("effects", ["explosion"]),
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


def save_normal(cells, size, cols, name):
    """Ghép normal nửa cỡ lên nền phẳng, bỏ kênh trong suốt (albedo đã che) cho nhẹ (F36)."""
    cw, ch = size
    rows = (len(cells) + cols - 1) // cols
    sheet = Image.new("RGB", (cw * min(cols, len(cells)) // 2, ch * rows // 2), (128, 128, 255))
    for i, cell in enumerate(cells):
        n = normal_map(cell).resize((cw // 2, ch // 2), Image.BILINEAR)
        sheet.paste(n, (i % cols * cw // 2, i // cols * ch // 2), n)
    sheet.save(os.path.join(OUT, f"{name}_normal.webp"), quality=78, method=6)


def renormal(args):
    """Dựng lại normal từ albedo đã nhập (`--normals`), không cần gói gốc."""
    name, s = args
    im = Image.open(os.path.join(ROOT, "public", s["albedo"])).convert("RGBA")
    w, h = s["frameWidth"], s["frameHeight"]
    cells = [im.crop((i % COLS * w, i // COLS * h, (i % COLS + 1) * w, (i // COLS + 1) * h)) for i in range(s["frames"])]
    save_normal(cells, (w, h), COLS, name)


def convert(args):
    src, actor, pack, clip = args
    base = os.path.join(src, pack, pack, f"{pack}-{clip}")
    with open(base + ".json", encoding="utf-8") as f:
        meta = list(json.load(f)["frames"].values())
    sheet = Image.open(base + ".png").convert("RGBA")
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
    cells = []
    for i, f in enumerate(frames):
        cell = Image.new("RGBA", (cw, ch))
        cell.paste(f.crop((x0, y0, x1, y1)), (0, 0))
        at = (i % COLS * cw, i // COLS * ch)
        albedo.paste(cell, at)
        cells.append(cell)
    name = f"{actor}_{clip.replace('-', '_')}"
    albedo.save(os.path.join(OUT, f"{name}_albedo.webp"), quality=86, method=6)
    save_normal(cells, (cw, ch), COLS, name)
    p = meta[0]["pivot"]
    return name, {
        "albedo": f"{REL}/{name}_albedo.webp",
        "normal": f"{REL}/{name}_normal.webp",
        "frameWidth": cw,
        "frameHeight": ch,
        "frames": len(frames),
        "pivot": [round((p["x"] * w - x0) / cw, 4), round((p["y"] * h - y0) / ch, 4)],
    }


def main(src):
    shutil.rmtree(OUT, ignore_errors=True)
    os.makedirs(OUT)
    jobs = [(src, a, pack, c) for a, (pack, clips) in SHEETS.items() for c in clips]
    with Pool(4) as pool:
        sheets = dict(pool.map(convert, jobs, chunksize=1))
    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)
    data["sheets"] = {**data["sheets"], **sheets}
    with open(DATA, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    with open(os.path.join(src, "goblin", "goblin", "LICENSE.txt"), encoding="utf-8") as f:
        license_text = f.read()
    with open(os.path.join(OUT, "LICENSE.txt"), "w", encoding="utf-8") as f:
        f.write("Nguồn: https://spritecanvas.com/free-sprite-sheets/ (" + ", ".join(p for p, _ in SHEETS.values())
                + ").\nĐã cắt lại khung, thêm normal map.\n\n" + license_text)


if __name__ == "__main__":
    if sys.argv[1] == "--normals":
        with open(DATA, encoding="utf-8") as f:
            todo = [(k, v) for k, v in json.load(f)["sheets"].items() if REL in v["albedo"]]
        with Pool(4) as pool:
            pool.map(renormal, todo, chunksize=1)
    else:
        main(sys.argv[1])
