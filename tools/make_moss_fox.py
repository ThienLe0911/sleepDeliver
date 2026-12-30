"""Dựng Lam (Cáo Rêu), Ma Trơi và nụ hoa đu dây (F36).

Hình và tư thế nằm ở tools/art/moss_fox.js, vẽ hoàn toàn bằng mã trong Chromium.
Cách dùng: python3 tools/make_moss_fox.py   (khoảng 40 giây)
Cần: Node, Playwright (đã ghim trong package.json), Pillow, numpy.
"""
import json
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from multiprocessing import Pool

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from import_spritecanvas import normal_map  # noqa: E402

ROOT = os.path.join(HERE, "..")
RIG = os.path.join(HERE, "art", "moss_fox.js")
RENDER = os.path.join(HERE, "art", "render_fox.mjs")
DATA = os.path.join(ROOT, "data", "visuals", "sprite_actors.json")
REL = "assets/sprites/mossfox"
BUD_REL = "assets/sprites/moss"
SS = 2  # vẽ to gấp đôi rồi thu nhỏ
LAM_SCALE = 0.92
RES = {"fox": 0.6 / LAM_SCALE, "wisp": 0.76, "bud": 1.2}  # px sheet mỗi đơn vị vẽ
CELL = {"fox": (460, 430, 230, 320), "wisp": (260, 320, 130, 210), "bud": (220, 220, 110, 110)}
COLS = 8
PAD = 3


def clips(name):
    """Bảng clip khai báo ngay trong file vẽ, để số khung và tư thế ở cùng một chỗ."""
    src = open(RIG, encoding="utf-8").read()
    body = re.search(r"const " + name + r"\s*=\s*\{(.*?)\};", src, re.S).group(1)
    return {k: (int(n), bool(int(loop)), float(d))
            for k, n, loop, d in re.findall(r"(\w+):\s*\[(\d+),\s*(\d),\s*([\d.]+)\]", body)}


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


def exposure(im):
    """Hạ tông lông sáng để cột nắng và quầng đèn trong game không làm cháy nét mặt; giữ nguyên vùng tối."""
    a = np.asarray(im).astype(np.float32)
    rgb = a[..., :3] / 255
    lum = rgb.max(-1, keepdims=True)
    k = 1 - 0.16 * np.clip((lum - 0.45) / 0.55, 0, 1)  # chỉ phần sáng mới giảm
    grey = rgb.mean(-1, keepdims=True)
    rgb = (grey + (rgb - grey) * 1.15) * k
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 1) * 255, a[..., 3:]]).astype(np.uint8), "RGBA")


def pack(args):
    key, frames, (cw, ch, ox, oy) = args
    boxes = [b for b in (f.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox() for f in frames) if b]
    x0, y0 = min(b[0] for b in boxes), min(b[1] for b in boxes)
    x1, y1 = max(b[2] for b in boxes), max(b[3] for b in boxes)
    if x0 == 0 or y0 == 0 or x1 == cw or y1 == ch:
        print("CẢNH BÁO: khung", key, "chạm mép khung vẽ")
    x0, y0, x1, y1 = max(0, x0 - PAD), max(0, y0 - PAD), min(cw, x1 + PAD), min(ch, y1 + PAD)
    w, h = (x1 - x0 + 1) // 2 * 2, (y1 - y0 + 1) // 2 * 2
    cols, rows = min(COLS, len(frames)), (len(frames) + COLS - 1) // COLS
    glow = key.startswith("wisp")  # Ma Trơi tự phát sáng, không nhận đèn: normal phẳng cỡ nhỏ
    k = 16 if glow else 2
    alb = Image.new("RGBA", (w * cols, h * rows))
    nor = Image.new("RGB", (w * cols // k, h * rows // k), (128, 128, 255))
    if not glow:
        frames = [exposure(f) for f in frames]
    for i, f in enumerate(frames):
        cell = f.crop((x0, y0, x0 + w, y0 + h))
        at = (i % COLS * w, i // COLS * h)
        alb.paste(cell, at)
        if not glow:
            n = normal_map(cell).resize((w // 2, h // 2), Image.BILINEAR)
            nor.paste(n, (at[0] // 2, at[1] // 2), n)
    out = os.path.join(ROOT, "public", REL)
    alb.save(os.path.join(out, f"{key}_albedo.webp"), quality=80, alpha_quality=50, method=6)
    nor.save(os.path.join(out, f"{key}_normal.webp"), quality=60, method=6)
    return key, {"albedo": f"{REL}/{key}_albedo.webp", "normal": f"{REL}/{key}_normal.webp",
                 "frameWidth": w, "frameHeight": h, "frames": len(frames),
                 "pivot": [round((ox - x0) / w, 4), round((oy - y0) / h, 4)]}


def portrait(res):
    """Một khung đứng lớn cho tranh màn tiêu đề; gốc chân ở (230, 320) × res / RES."""
    with tempfile.TemporaryDirectory() as tmp:
        return render("fox", [("idle", 1, True)], tmp, res)["idle"][0], res / RES["fox"]


def main():
    os.makedirs(os.path.join(ROOT, "public", REL), exist_ok=True)
    fox, wisp = clips("CLIPS"), clips("WISP_CLIPS")
    names = sorted(fox, key=lambda n: -fox[n][0])
    parts = [("fox", names[i::3]) for i in range(3)] + [("wisp", list(wisp)), ("bud", ["closed", "open"])]
    table = {"fox": fox, "wisp": wisp, "bud": {"closed": (1, True, 1), "open": (1, True, 1)}}
    with tempfile.TemporaryDirectory() as tmp, ThreadPoolExecutor(3) as pool:
        done = list(pool.map(lambda p: (p[0], render(p[0], [(n, *table[p[0]][n][:2]) for n in p[1]], tmp)), parts))
    jobs = []
    for kind, frames in done:
        if kind == "bud":
            for n, f in frames.items():
                f[0].save(os.path.join(ROOT, "public", BUD_REL, "vine_bud_open.webp" if n == "open" else "vine_bud.webp"), quality=90, method=6)
            continue
        jobs += [(f"{'fox' if kind == 'fox' else 'wisp'}_{n}", f, CELL[kind]) for n, f in frames.items()]
    with Pool(4) as pool:
        sheets = dict(pool.map(pack, jobs, chunksize=1))
    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)
    old = ("spirit_", "fox_", "wisp_")
    order = [f"fox_{n}" for n in fox] + [f"wisp_{n}" for n in wisp]
    data["sheets"] = {**{k: v for k, v in data["sheets"].items() if not k.startswith(old)}, **{k: sheets[k] for k in order}}

    def actor(prefix, table, scale):
        return {"scale": scale, "facesLeft": False, "clips": {
            n: {"sheet": f"{prefix}_{n}", "from": 0, "count": c, "loop": loop,
                **({"fps": round(c / d, 2)} if loop else {"durationS": d})} for n, (c, loop, d) in table.items()}}
    data["actors"]["lam"] = actor("fox", fox, LAM_SCALE)
    data["actors"]["wisp"] = actor("wisp", wisp, 1)
    with open(DATA, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


if __name__ == "__main__":
    main()
