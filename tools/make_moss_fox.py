"""Dựng nụ hoa đu dây (F36) từ tools/art/moss_fox.js, vẽ bằng mã trong Chromium.

Lam và Ma Trơi từ F40 dựng bằng tools/make_user_set.py; file vẽ còn giữ vì nụ hoa và cuốn sổ trong
tranh mở đầu dùng chung cọ.
Cách dùng: python3 tools/make_moss_fox.py
"""
import json
import os
import subprocess
import sys
import tempfile

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

ROOT = os.path.join(HERE, "..")
RENDER = os.path.join(HERE, "art", "render_fox.mjs")
BUD_REL = "assets/sprites/moss"
SS = 2  # vẽ to gấp đôi rồi thu nhỏ
RES = {"bud": 1.2}  # px ảnh mỗi đơn vị vẽ
CELL = {"bud": (220, 220, 110, 110)}


def render(kind, jobs, folder, res=None):
    res = res or RES[kind]
    w, h, ox, oy = (round(v * SS * res / RES[kind]) for v in CELL[kind])
    spec = {"width": w, "height": h, "originX": ox, "originY": oy, "scale": res * SS,
            "jobs": [{"kind": kind, "name": n, "frames": c, "loop": loop, "out": os.path.join(folder, f"{kind}_{n}.png")}
                     for n, c, loop in jobs]}
    path = os.path.join(folder, f"{kind}_{jobs[0][0]}.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(spec, f)
    subprocess.run(["node", RENDER, path], check=True)
    out = {}
    for n, c, _ in jobs:
        strip = Image.open(os.path.join(folder, f"{kind}_{n}.png")).convert("RGBa")
        strip = strip.resize((w // SS, h // SS * c), Image.LANCZOS).convert("RGBA")
        out[n] = [strip.crop((0, i * (h // SS), w // SS, (i + 1) * (h // SS))) for i in range(c)]
    return out


def main():
    with tempfile.TemporaryDirectory() as tmp:
        for name, frames in render("bud", [("closed", 1, True), ("open", 1, True)], tmp).items():
            frames[0].save(os.path.join(ROOT, "public", BUD_REL, "vine_bud_open.webp" if name == "open" else "vine_bud.webp"), quality=90, method=6)


if __name__ == "__main__":
    main()
