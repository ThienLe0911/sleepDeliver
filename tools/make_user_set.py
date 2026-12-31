"""Dựng mọi sprite nhân vật từ bộ hình người chơi tự tạo (F40).

Nguồn: tools/art_src/user_set/{allies,monsters,zones}.jpg. Tách nền (art_matte), gắn khớp và uốn
(art_puppet), chuyển động khai báo ở tools/art/user_fox.py và user_cast.py.
Cách dùng: python3 tools/make_user_set.py [nhân vật ...]   (khoảng 40 giây cho cả bộ)
"""
import json
import os
import sys
from multiprocessing import Pool

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "art")]
import user_cast as C  # noqa: E402
import user_fox as F  # noqa: E402
from art_matte import cut, unveil  # noqa: E402
from art_puppet import Puppet, finish, splat  # noqa: E402
from import_spritecanvas import normal_map  # noqa: E402
from user_poses import POSES  # noqa: E402

ROOT = os.path.join(HERE, "..")
DATA = os.path.join(ROOT, "data", "visuals", "sprite_actors.json")
REL = "assets/sprites/user"
LAM = (2.1, 1.0)  # px thế giới mỗi px nguồn, scale khi vẽ
GLOW = ("wisp", "bo")  # tự phát sáng: normal phẳng
COLS, PAD, ROOM = 8, 3, 150
_puppets = {}


def puppet(name):
    if name not in _puppets:
        sheet, box, opts = POSES[name]
        im = cut(sheet, box, **opts)
        if name in F.JOINTS:
            origin, joints = F.JOINTS[name]
            _puppets[name] = Puppet(im, box, joints, F.bones_of(name), origin)
        else:
            origin, joints, bones, size = C.POSE[name]
            _puppets[name] = Puppet(im, box, joints, bones, origin, size)
    return _puppets[name]


class Joints(dict):
    """Khớp của từng tư thế, chỉ tách hình khi cần tới."""

    def __missing__(self, name):
        self[name] = puppet(name).joints
        return self[name]


def layers(actor, clip, u):
    if actor == "lam":
        fox = F.Fox({k: puppet(k).joints for k in F.JOINTS})
        found = [("lam_" + n, k, j) for n, k, j in getattr(fox, clip)(u)]
    else:
        found = getattr(C.Cast(Joints()), f"{actor}_{clip}")(u)
    found = [(puppet(n), puppet(n).warp(j), k) for n, k, j in found if k > 0.01]
    return found


def exposure(im):
    """Hạ vùng quá sáng để nắng và quầng đèn trong game không làm cháy nét mặt."""
    a = np.asarray(im).astype(np.float32)
    rgb = a[..., :3] / 255
    k = 1 - 0.14 * np.clip((rgb.max(-1, keepdims=True) - 0.5) / 0.5, 0, 1)
    return Image.fromarray(np.dstack([rgb * k * 255, a[..., 3:]]).astype(np.uint8), "RGBA")


def spec(actor, clip):
    """(số khung, lặp?, thuộc tính thời gian)."""
    if actor == "lam":
        n, loop, s = F.CLIPS[clip]
        return n, loop, {"loop": True, "fps": round(n / s, 2)} if loop else {"loop": False, "durationS": s}
    row = C.ACTORS[actor][2][clip]
    if row[1] is not None:
        return row[0], True, {"loop": True, "fps": row[1]}
    return row[0], False, {"loop": False, "durationS": row[2]}


def sheet(job):
    actor, clip = job
    world, scale = LAM if actor == "lam" else C.ACTORS[actor][:2]
    res = world / scale
    n, loop, _ = spec(actor, clip)
    frames = [layers(actor, clip, i / n if loop else i / max(1, n - 1)) for i in range(n)]
    pts = np.concatenate([at for f in frames for _, at, _ in f]) * res
    lo, hi = np.floor(pts.min(0)) - PAD, np.ceil(pts.max(0)) + PAD
    lo, hi = np.maximum(lo, -ROOM * 3), np.minimum(hi, ROOM * 3)
    w, h = (int(v + 1) // 2 * 2 for v in hi - lo)
    images = [finish(splat(f, (w, h), (-lo[0], -lo[1]), res)) for f in frames]
    if actor == "bo":
        images = [unveil(m) for m in images]
    boxes = [b for b in (m.getchannel("A").point(lambda v: 255 if v > 10 else 0).getbbox() for m in images) if b]
    x0, y0 = (max(0, min(b[i] for b in boxes) - PAD) for i in (0, 1))
    x1, y1 = (min(s, max(b[i] for b in boxes) + PAD) for i, s in ((2, w), (3, h)))
    fw, fh = (x1 - x0) // 2 * 2, (y1 - y0) // 2 * 2
    cols, rows = min(COLS, n), (n + COLS - 1) // COLS
    glow = actor in GLOW
    k = 16 if glow else 2
    alb = Image.new("RGBA", (fw * cols, fh * rows))
    nor = Image.new("RGB", (max(1, fw * cols // k), max(1, fh * rows // k)), (128, 128, 255))
    for i, m in enumerate(images):
        cell = m.crop((x0, y0, x0 + fw, y0 + fh))
        at = (i % COLS * fw, i // COLS * fh)
        alb.paste(cell if glow else exposure(cell), at)
        if not glow:
            bump = normal_map(cell).resize((fw // 2, fh // 2), Image.BILINEAR)
            nor.paste(bump, (at[0] // 2, at[1] // 2), bump)
    key = f"{actor}_{clip}"
    out = os.path.join(ROOT, "public", REL)
    alb.save(os.path.join(out, f"{key}_albedo.webp"), quality=84, alpha_quality=60, method=6)
    nor.save(os.path.join(out, f"{key}_normal.webp"), quality=58, method=6)
    entry = {"albedo": f"{REL}/{key}_albedo.webp", "normal": f"{REL}/{key}_normal.webp", "frameWidth": fw, "frameHeight": fh,
             "frames": n, "pivot": [round((-lo[0] - x0) / fw, 4), round((-lo[1] - y0) / fh, 4)]}
    if actor in C.ZONE:
        entry["zone"] = C.ZONE[actor]
    return key, entry


def main():
    os.makedirs(os.path.join(ROOT, "public", REL), exist_ok=True)
    wanted = sys.argv[1:] or ["lam", *C.ACTORS]
    clips = {a: list(F.CLIPS if a == "lam" else C.ACTORS[a][2]) for a in wanted}
    names = [n for n in POSES if n in F.JOINTS or n in C.POSE]
    with Pool(4) as pool:  # tách nền một lần, các tiến trình sau thừa hưởng
        _puppets.update(zip(names, pool.map(puppet, names, chunksize=1)))
    with Pool(4) as pool:
        made = dict(pool.map(sheet, [(a, c) for a in wanted for c in clips[a]], chunksize=1))
    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)
    for a in wanted:
        scale = LAM[1] if a == "lam" else C.ACTORS[a][1]
        data["actors"][a] = {"scale": scale, "facesLeft": False, "clips": {
            c: {"sheet": f"{a}_{c}", "from": 0, "count": spec(a, c)[0], **spec(a, c)[2]} for c in clips[a]}}
    used = {c["sheet"] for a in data["actors"].values() for c in a["clips"].values()}
    data["sheets"] = {k: v for k, v in {**data["sheets"], **made}.items() if k in used}
    with open(DATA, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


if __name__ == "__main__":
    main()
