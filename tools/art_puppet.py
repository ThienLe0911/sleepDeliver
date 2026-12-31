"""Uốn một hình vẽ theo khớp xương (F40).

Mỗi tư thế là một ảnh RGBA phóng `UP` lần kèm các khớp (tọa độ bảng nguồn). Mỗi xương biến đổi theo
khớp đích, điểm ảnh đi theo các xương gần nó, nên nét vẽ gốc được giữ mà chuyển động liền mạch.
"""
import math

import numpy as np
from PIL import Image

from art_matte import UP


class Puppet:
    def __init__(self, image, box, joints, bones, origin, size=1.0):
        """bones: [(khớp đầu, khớp cuối, bán kính, lớp)]; lớp lớn thì che lớp nhỏ. size: phóng hình này
        lên bao nhiêu để bằng cỡ các hình khác của cùng nhân vật."""
        a = np.asarray(image).astype(np.float32)
        ox, oy = origin
        if oy is None:  # gốc ở đáy hình
            oy = box[1] + (np.nonzero((a[..., 3] > 128).sum(1) > 6)[0][-1] + 1) / UP
        self.size = size
        self.joints = {k: np.array([x - ox, y - oy], float) * size for k, (x, y) in joints.items()}
        keep = a[..., 3] > 2
        yy, xx = np.nonzero(keep)
        self.shape = keep.shape
        self.index = np.full(keep.shape, -1)
        self.index[keep] = np.arange(len(xx))
        self.pos = np.stack([(xx + 0.5) / UP + box[0] - ox, (yy + 0.5) / UP + box[1] - oy], -1) * size
        self.source = self.pos
        self.rgb, self.alpha = a[keep][:, :3], a[keep][:, 3] / 255
        self.tail = {"tt", "tm"}
        self.bones = [(p, q, r * size, z) for p, q, r, z in bones if p in self.joints and q in self.joints]
        w = []
        for p, q, r, _ in self.bones:
            P, Q = self.joints[p], self.joints[q]
            d = Q - P
            t = np.clip(((self.pos - P) @ d) / max(d @ d, 1e-6), 0, 1)
            far = np.hypot(*(self.pos - P - t[:, None] * d).T) / r
            w.append(1 / (far ** 2 + 0.12) ** 2.5)
        w = np.stack(w, -1)
        self.weights = w / w.sum(-1, keepdims=True)
        self.is_tail = sum((self.weights[:, i] for i, b in enumerate(self.bones) if b[0] in self.tail), np.zeros(len(xx)))
        self.depth = np.exp(self.weights @ np.array([b[3] for b in self.bones], float) * 1.6)

    def warp(self, joints):
        out = np.zeros_like(self.pos)
        for i, (p, q, _, _) in enumerate(self.bones):
            P, Q, A, B = self.joints[p], self.joints[q], joints[p], joints[q]
            d, e = Q - P, B - A
            n0, n1 = math.hypot(*d) or 1e-6, math.hypot(*e) or 1e-6
            u, v = d / n0, e / n1
            rel = self.pos - P
            along, side = rel @ u, rel @ np.array([-u[1], u[0]])
            out += self.weights[:, i:i + 1] * (A + (along * n1 / n0)[:, None] * v + side[:, None] * np.array([-v[1], v[0]]))
        return out

    def spread(self, at, tear=2.6):
        """Trả về (vị trí, diện tích, chỉ số gốc); chỗ bị kéo giãn được rải dày hơn để không thủng."""
        grid = np.full((*self.shape, 2), np.nan)
        grid[self.index >= 0] = at
        on = self.index >= 0

        def slope(axis):
            a, b = np.roll(grid, -1, axis) - grid, grid - np.roll(grid, 1, axis)
            g = np.where(np.isfinite(a) & np.isfinite(b), (a + b) / 2, np.where(np.isfinite(a), a, b))[on]
            return np.nan_to_num(g)

        gx, gy = slope(1), slope(0)
        area = np.clip(np.abs(gx[:, 0] * gy[:, 1] - gx[:, 1] * gy[:, 0]) * UP * UP, 0.02, 60)
        long = np.maximum(np.hypot(*gx.T), np.hypot(*gy.T)) * UP
        keep = long < tear * self.size  # chỗ hai chi tách nhau: bỏ sợi nối
        wide = keep & (long > 1.15)
        calm = keep & ~wide
        idx = np.arange(len(at))
        spots, areas, ids = [at[calm]], [area[calm]], [idx[calm]]
        for a in (-1 / 3, 0, 1 / 3):
            for b in (-1 / 3, 0, 1 / 3):
                spots.append(at[wide] + a * gx[wide] + b * gy[wide])
                areas.append(area[wide] / 9)
                ids.append(idx[wide])
        return np.concatenate(spots), np.concatenate(areas), np.concatenate(ids)


def paint(pup, at, part, size, origin, res):
    """Rải điểm ảnh của một hình đã uốn → ảnh nhân sẵn alpha (h, w, 4). part: "tail", "body" hoặc None."""
    w, h = size
    at, area, ids = pup.spread(at)
    share = 1 if part is None else np.clip((pup.is_tail[ids] - 0.4) * 5, 0, 1)
    if part == "body":
        share = 1 - share
    x, y = at[:, 0] * res + origin[0] - 0.5, at[:, 1] * res + origin[1] - 0.5
    area = area * (res / UP) ** 2 * pup.alpha[ids] * share
    depth, tone = pup.depth[ids], pup.rgb[ids]
    ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - ix, y - iy
    cover = np.zeros(w * h)
    tint = np.zeros((w * h, 4))
    for dx, dy, k in ((0, 0, (1 - fx) * (1 - fy)), (1, 0, fx * (1 - fy)), (0, 1, (1 - fx) * fy), (1, 1, fx * fy)):
        px, py = ix + dx, iy + dy
        ok = (px >= 0) & (py >= 0) & (px < w) & (py < h)
        idx = (py * w + px)[ok]
        v = (area * k)[ok]
        cover += np.bincount(idx, v, w * h)
        v = v * depth[ok]
        tint[:, 3] += np.bincount(idx, v, w * h)
        for c in range(3):
            tint[:, c] += np.bincount(idx, v * tone[ok][:, c], w * h)
    a = np.clip(cover * 1.1, 0, 1)
    rgb = tint[:, :3] / np.maximum(tint[:, 3:], 1e-9)
    return np.dstack([(rgb * a[:, None]).reshape(h, w, 3), a.reshape(h, w)])


def splat(layers, size, origin, res):
    """layers: [(puppet, vị trí mới, độ đậm)]. Thân chuyển mờ giữa các hình; đuôi chỉ lấy từ hình đậm nhất."""
    lead = max(layers, key=lambda v: v[2])
    if len(layers) == 1:
        return paint(lead[0], lead[1], None, size, origin, res) * lead[2]
    body = sum(paint(p, at, "body", size, origin, res) * k for p, at, k in layers)
    tail = paint(lead[0], lead[1], "tail", size, origin, res)
    return body + tail * (1 - np.clip(body[..., 3:], 0, 1))


def finish(total, sharpen=0.35):
    a = np.clip(total[..., 3], 0, 1)
    rgb = total[..., :3] / np.maximum(total[..., 3:], 1e-4)
    im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a * 255]).astype(np.uint8), "RGBA")
    if not sharpen:
        return im
    from PIL import ImageFilter
    soft = np.asarray(Image.fromarray(np.clip(total[..., :3], 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1))).astype(float)
    crisp = rgb + sharpen * (total[..., :3] - soft)
    return Image.fromarray(np.dstack([np.clip(crisp, 0, 255), a * 255]).astype(np.uint8), "RGBA")


# --- phép biến đổi khớp: nhận và trả {tên: np.array} trong hệ tọa độ gốc chân ---

def blend(a, b, t):
    return {k: a[k] * (1 - t) + b[k] * t for k in a if k in b}


def move(j, names, dx=0.0, dy=0.0):
    out = dict(j)
    for n in names.split():
        if n in out:
            out[n] = out[n] + np.array([dx, dy])
    return out


def turn(j, names, pivot, deg):
    """Xoay các khớp quanh một khớp; dương là ngả về phía trước (xuôi kim đồng hồ)."""
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    p = j[pivot] if isinstance(pivot, str) else np.array(pivot, float)
    out = dict(j)
    for n in (j if names == "*" else names.split()):
        if n in out:
            x, y = out[n] - p
            out[n] = p + np.array([x * c - y * s, x * s + y * c])
    return out


def scale(j, sx, sy, pivot=(0, 0)):
    p = np.array(pivot, float)
    return {k: p + (v - p) * np.array([sx, sy]) for k, v in j.items()}


def ease(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def ramp(u, a, b):
    return ease((u - a) / (b - a))
