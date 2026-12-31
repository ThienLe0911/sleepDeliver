"""Tách nhân vật khỏi bảng asset nền xanh đậm (F40).

Nét viền tối của nhân vật chặn vết loang từ mép ô; phần loang được nhưng sáng hơn nền là quầng
sáng, được giữ lại thành bán trong suốt. Chỉ dùng Pillow và numpy.
"""
import os

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "art_src", "user_set")
UP = 3  # tách ở cỡ phóng 3 lần cho mép mịn
_sheets = {}


def sheet(name):
    if name not in _sheets:
        _sheets[name] = Image.open(os.path.join(SRC, f"{name}.jpg")).convert("RGB")
    return _sheets[name]


def grow(seed, allowed, limit=4000):
    """Loang bốn hướng trong vùng `allowed`."""
    cur = seed & allowed
    for _ in range(limit):
        nxt = cur.copy()
        # quét tích lũy theo hàng rồi theo cột: nhanh hơn nhiều so với từng điểm ảnh
        for axis in (0, 1):
            for flip in (False, True):
                a = np.flip(nxt, axis) if flip else nxt
                w = np.flip(allowed, axis) if flip else allowed
                idx = np.arange(a.shape[axis]).reshape((-1, 1) if axis == 0 else (1, -1))
                last_seed = np.maximum.accumulate(np.where(a, idx, -1), axis)
                last_wall = np.maximum.accumulate(np.where(w, -1, idx), axis)
                b = w & (last_seed > last_wall)
                nxt = nxt | (np.flip(b, axis) if flip else b)
        if (nxt == cur).all():
            break
        cur = nxt
    return cur


def blur(a, r):
    """Làm mờ hộp hai lượt bằng tổng tích lũy."""
    n = 2 * r + 1
    for _ in range(2):
        for axis in (0, 1):
            pad = [(0, 0)] * a.ndim
            pad[axis] = (r + 1, r)
            c = np.cumsum(np.pad(a, pad, mode="edge"), axis, dtype=np.float64)
            size = a.shape[axis]
            a = (np.take(c, np.arange(n, n + size), axis) - np.take(c, np.arange(size), axis)) / n
    return a.astype(np.float32)


def crisp(rgb, steps, dt=0.22):
    """Lọc xung: đẩy điểm ảnh về phía sáng hoặc tối gần nhất nên nét viền phóng to vẫn gọn."""
    for _ in range(steps):
        smooth = blur(rgb, 1)
        g = np.pad(rgb, ((1, 1), (1, 1), (0, 0)), mode="edge")
        n = np.pad(smooth, ((1, 1), (1, 1), (0, 0)), mode="edge").mean(-1)
        lap = n[2:, 1:-1] + n[:-2, 1:-1] + n[1:-1, 2:] + n[1:-1, :-2] - 4 * n[1:-1, 1:-1]
        up, down = g[2:, 1:-1] - rgb, rgb - g[:-2, 1:-1]
        right, left = g[1:-1, 2:] - rgb, rgb - g[1:-1, :-2]
        limit = lambda a, b: np.where(a * b > 0, np.sign(a) * np.minimum(np.abs(a), np.abs(b)), 0)
        slope = np.hypot(limit(up, down), limit(right, left))
        rgb = rgb - dt * np.tanh(lap / 3)[..., None] * slope
    # vùng phẳng thì làm mịn lại, để không lộ hạt của ảnh nén
    soft = blur(rgb, 1)
    edge = np.clip(np.abs(blur(rgb, 2) - soft).max(-1, keepdims=True) / 5, 0, 1)
    return np.clip(soft + (rgb - soft) * edge, 0, 255)


def backdrop(rgb, tol):
    """Nền thay đổi dần trong ô: khớp mặt bậc hai qua các điểm gần màu mép ô."""
    h, w, _ = rgb.shape
    m = max(3, min(h, w) // 25)
    ring = np.ones((h, w), bool)
    ring[m:-m, m:-m] = False
    mid = np.median(rgb[ring], 0)
    yy, xx = np.mgrid[0:h, 0:w]
    x, y = xx / w - 0.5, yy / h - 0.5
    basis = np.stack([np.ones_like(x), x, y, x * y, x * x, y * y], -1)
    ok = np.abs(rgb - mid).max(-1) < tol
    bg = np.broadcast_to(mid, rgb.shape)
    for _ in range(3):
        coef, *_ = np.linalg.lstsq(basis[ok][::7], rgb[ok][::7], rcond=None)
        bg = basis @ coef
        ok = np.abs(rgb - bg).max(-1) < tol * 0.6
    return bg


def pockets(cand, min_px, spread):
    """Các mảng nền bị vây kín, ví dụ khoảng giữa hai chân."""
    found = np.zeros_like(cand)
    left = np.asarray(Image.fromarray((cand * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5))) > 0
    while left.any():
        y, x = np.argwhere(left)[0]
        s = np.zeros_like(left)
        s[y, x] = True
        part = grow(s, left)
        if part.sum() >= min_px:
            found |= grow(part, spread)
        left &= ~part
    return found


def cut(name, box, tol=26, glow=1.0, dead=14, floor=None, erase=(), keep=None, holes=(), aura=0, lines=(), hole_px=30, speck=0, sharp=5,
        pocket=13, aura_px=7, aura_box=None, teal=False, veil=0, tidy=False, mirror=False):
    """Cắt một ô, trả về ảnh RGBA phóng `UP` lần.

    floor: y nguồn của mặt đất, bóng đổ dưới mức này bị bỏ. erase: các ô nguồn cần xóa (nét rung,
    mảnh của khung bên cạnh). keep: đa giác nguồn giới hạn. holes: điểm nguồn nằm trong nền bị vây kín.
    aura: ngưỡng của viền quầng sáng quanh phần tự phát sáng. lines: (x, y) đường lưới chữ thập trong ô.
    speck: bỏ đốm rời nhỏ hơn chừng này điểm ảnh nguồn. sharp: số bước làm gọn nét.
    pocket: độ lệch màu tối đa của nền bị vây kín. aura_px: bề dày viền quầng sáng. teal: nền xanh
    đậm loang lổ, nhân vật không có màu này.
    aura_box: chỉ xét quầng sáng trong ô này. veil: thân bằng sương, càng tối càng trong.
    tidy: bỏ vụn viền tối nằm ngoài thân.
    mirror: lật ngang trong ô.
    hole_px: nền bị vây kín rộng hơn chừng này thì tự khoét.
    """
    x0, y0, x1, y1 = box
    im = sheet(name).crop(box).resize(((x1 - x0) * UP, (y1 - y0) * UP), Image.LANCZOS)
    rgb = crisp(np.asarray(im).astype(np.float32), sharp)
    h, w, _ = rgb.shape
    bg = backdrop(rgb, tol)
    diff = rgb - bg
    near = np.abs(diff).max(-1) < tol
    if teal:
        near |= (rgb[..., 2] - rgb[..., 0] > 16) & (rgb.max(-1) < 150)
    grid = np.zeros((h, w), bool)
    for lx, ly in lines:
        band = np.zeros((h, w), bool)
        cx, cy = int((lx - x0) * UP), int((ly - y0) * UP)
        band[:, max(0, cx - 7):cx + 8] = True
        band[max(0, cy - 7):cy + 8, :] = True
        teal = (diff[..., 0] < 34) & (diff[..., 1] > -8) & (diff[..., 2] > -8) & (diff[..., 2] > diff[..., 0] - 4) & (np.abs(diff).max(-1) < 70)
        near |= band & teal
        grid |= band
    seed = np.zeros((h, w), bool)
    seed[[0, -1], :] = True
    seed[:, [0, -1]] = True
    for hx, hy in holes:
        seed[int((hy - y0) * UP), int((hx - x0) * UP)] = True
    out = grow(seed, near)
    out |= pockets(~out & (np.abs(diff).max(-1) < pocket), hole_px * UP * UP, (np.abs(diff).max(-1) < max(tol, pocket + 6)) & ~out)
    if aura:
        shine = (diff.min(-1) > -8) & (np.abs(diff).max(-1) < aura)
        if aura_box:
            zone = np.zeros((h, w), bool)
            a, b, c, e = ((v - o) * UP for v, o in zip(aura_box, (x0, y0, x0, y0)))
            zone[b:e, a:c] = True
            shine &= zone
        reach = out.copy()
        for _ in range(aura_px):
            reach |= shine & (np.asarray(Image.fromarray((reach * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0)
        out = reach
    solid = ~out
    # màu "thật" của mép lấy từ phần nằm sâu bên trong
    inner = np.asarray(Image.fromarray((solid * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5))) > 127
    weight = blur(inner[..., None].astype(np.float32), 3)
    fg = blur(rgb * inner[..., None], 3) / np.maximum(weight, 1e-4)
    d = fg - bg
    cover = np.clip((diff * d).sum(-1) / np.maximum((d * d).sum(-1), 40), 0, 1)
    rim = ~inner & (weight[..., 0] > 0.02)
    alpha = np.where(solid, 1.0, 0.0)
    alpha = np.where(rim & solid, np.maximum(cover, 0.35), alpha)
    alpha = np.where(rim & ~solid, cover * 0.5, alpha)
    color = np.where((rim & (cover > 0.25))[..., None], np.clip(bg + diff / np.maximum(alpha, 0.35)[..., None], 0, 255), rgb)
    # quầng sáng: phần sáng hơn nền, đổi thành màu sáng mang alpha thấp
    res = np.clip(diff - dead, 0, None)
    lift = res.max(-1)
    ga = np.clip(lift / 200, 0, 1) * glow * out
    ga = np.where(grid & (diff[..., 0] < 34), 0, ga)
    gc = np.clip(res / np.maximum(lift, 1)[..., None] * 255, 0, 255)
    use = ga > alpha
    color = np.where(use[..., None], gc, color)
    alpha = np.where(use, ga, alpha)
    if veil:
        alpha = alpha * np.clip(np.abs(diff).max(-1) / veil, 0, 1)
    if tidy:
        mask = Image.fromarray((alpha * 255).astype(np.uint8))
        body = np.asarray(mask.filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(11))) > 90
        alpha = np.where((color.max(-1) < 75) & ~body, 0, alpha)
    if floor is not None:
        fy = int((floor - y0) * UP)
        lum = np.abs(diff).max(-1)
        alpha[fy:][lum[fy:] < tol * 2.2] = 0
    for ex in erase:
        a, b, c, e = ((v - o) * UP for v, o in zip(ex, (x0, y0, x0, y0)))
        alpha[max(0, b):max(0, e), max(0, a):max(0, c)] = 0
    if keep is not None:
        from PIL import ImageDraw
        m = Image.new("L", (w, h))
        ImageDraw.Draw(m).polygon([((px - x0) * UP, (py - y0) * UP) for px, py in keep], fill=255)
        alpha = alpha * np.asarray(m.filter(ImageFilter.GaussianBlur(2))) / 255
    m = 2
    alpha[:m] = alpha[-m:] = 0
    alpha[:, :m] = alpha[:, -m:] = 0
    im = Image.fromarray(np.dstack([np.clip(color, 0, 255), alpha * 255]).astype(np.uint8), "RGBA")
    if mirror:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    return drop_specks(im, speck) if speck else im


def drop_specks(im, min_px):
    """Bỏ các đốm rời nhỏ hơn `min_px` điểm ảnh nguồn; dò ở cỡ thu nhỏ cho nhanh."""
    a = np.asarray(im).copy()
    small = im.getchannel("A").resize((im.width // 2, im.height // 2), Image.BOX)
    left = np.asarray(small) > 90
    big = np.zeros_like(left)
    while left.any():
        y, x = np.argwhere(left)[0]
        y0, y1, x0, x1 = max(0, y - 1), y + 3, max(0, x - 2), x + 3
        if left[y0:y1, x0:x1].sum() == left[max(0, y - 2):y + 4, max(0, x - 3):x + 4].sum():
            left[y0:y1, x0:x1] = False  # hạt bụi vài điểm ảnh
            continue
        s = np.zeros_like(left)
        s[y, x] = True
        part = grow(s, left)
        if part.sum() * 4 >= min_px * UP * UP:
            big |= part
        left &= ~part
    near = Image.fromarray((big * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(UP * 2)).resize(im.size)
    a[..., 3] = np.where(np.asarray(near) > 8, a[..., 3], 0)
    return Image.fromarray(a, "RGBA")


def unveil(im):
    """Quầng sáng quanh Bơ: phần càng tối càng trong, giữ màu đèn."""
    a = np.asarray(im).astype(np.float32)
    k = np.clip((a[..., :3].max(-1) - 70) / 110, 0, 1)
    rgb = np.clip(a[..., :3] / np.maximum(k, 0.55)[..., None], 0, 255)
    return Image.fromarray(np.dstack([rgb, a[..., 3] * k]).astype(np.uint8), "RGBA")
