/* global Path2D */
// Bộ xương Cáo Rêu (Lam), Ma Trơi và nụ hoa đu dây (F36): vẽ hoàn toàn bằng mã trên canvas 2D.
// Chạy trong Chromium qua tools/art/render_fox.mjs; đừng gọi trực tiếp.
// Gốc tọa độ nằm giữa hai chân, y âm là lên, người cao khoảng 330 đơn vị.
const TAU = Math.PI * 2,
  lerp = (a, b, u) => a + (b - a) * u,
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  sm = (u) => {
    u = clamp(u);
    return u * u * (3 - 2 * u);
  };
let g,
  BS = 1;
function bbox(pts) {
  let y0 = 1e9,
    y1 = -1e9;
  for (const p of pts) {
    y0 = Math.min(y0, p[1]);
    y1 = Math.max(y1, p[1]);
  }
  return [y0, y1];
}
// đường cong kín trơn qua các điểm (Catmull-Rom)
function blob(pts, closed = true) {
  const P = new Path2D(),
    n = pts.length;
  const at = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  P.moveTo(...pts[0]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      d = at(i + 2);
    P.bezierCurveTo(
      b[0] + (c[0] - a[0]) / 6,
      b[1] + (c[1] - a[1]) / 6,
      c[0] - (d[0] - b[0]) / 6,
      c[1] - (d[1] - b[1]) / 6,
      c[0],
      c[1],
    );
  }
  if (closed) P.closePath();
  P.yy = bbox(pts);
  return P;
}
function leaf(x, y, len, w, ang, bend = 0) {
  const c = Math.cos(ang),
    s = Math.sin(ang);
  const at = (u, v) => {
    const b = bend * u * u * len;
    return [x + c * u * len - s * (v * w + b), y + s * u * len + c * (v * w + b)];
  };
  const P = new Path2D();
  const a = at(0, 0),
    t = at(1, 0),
    l1 = at(0.22, -0.62),
    l2 = at(0.72, -0.5),
    r1 = at(0.22, 0.62),
    r2 = at(0.72, 0.5);
  P.moveTo(...a);
  P.bezierCurveTo(...l1, ...l2, ...t);
  P.bezierCurveTo(...r2, ...r1, ...a);
  P.closePath();
  P.yy = bbox([a, t, l1, l2, r1, r2]);
  P.rib = [0, 0.25, 0.5, 0.75, 0.92].map((u) => at(u, 0));
  return P;
}
function rot(p, o, a) {
  const c = Math.cos(a),
    s = Math.sin(a),
    x = p[0] - o[0],
    y = p[1] - o[1];
  return [o[0] + x * c - y * s, o[1] + x * s + y * c];
}
function paint(P, c, o = {}) {
  const [y0, y1] = P.yy;
  const gr = g.createLinearGradient(0, y0, 0, y1);
  c.fill.forEach((k, i) => gr.addColorStop(i / (c.fill.length - 1), k));
  g.save();
  g.fillStyle = gr;
  g.fill(P);
  g.clip(P);
  const inv = new Path2D();
  inv.rect(-900, -1200, 1800, 2000);
  inv.addPath(P);
  const inner = (dx, dy, bl, col, al) => {
    g.save();
    g.globalAlpha = al;
    g.filter = `blur(${bl * BS}px)`;
    g.translate(dx, dy);
    g.fillStyle = col;
    g.fill(inv, 'evenodd');
    g.restore();
  };
  const k = o.k || 1;
  if (c.shade) inner(11 * k, -15 * k, 11 * k, c.shade, 0.85);
  if (c.rim) {
    inner(-5 * k, 6 * k, 3 * k, c.rim, 0.95);
  }
  if (o.in) o.in();
  g.restore();
  if (c.line) {
    g.strokeStyle = c.line;
    g.lineWidth = (o.lw || 3) * 0.72;
    g.globalAlpha = 0.85;
    g.lineJoin = 'round';
    g.stroke(P);
    g.globalAlpha = 1;
  }
}
function line(pts, w, col, al = 1) {
  g.save();
  g.globalAlpha = al;
  g.strokeStyle = col;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.stroke(blob(pts, false));
  g.restore();
}
function ik(a, b, l1, l2, dir) {
  let dx = b[0] - a[0],
    dy = b[1] - a[1],
    d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.5);
  const base = Math.atan2(dy, dx),
    k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [a[0] + Math.cos(base + dir * k) * l1, a[1] + Math.sin(base + dir * k) * l1];
}
function limb(a, m, b, w0, w1, c) {
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const P = new Path2D();
  P.moveTo(...a);
  P.quadraticCurveTo(...m, ...b);
  for (const [w, col] of [
    [w0 + 3.4, c.line],
    [w0, c.fill[0]],
  ]) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.stroke(P);
  }
  g.strokeStyle = c.rim;
  g.globalAlpha = 0.55;
  g.lineWidth = w0 * 0.28;
  g.translate(-w0 * 0.22, -w0 * 0.12);
  g.stroke(P);
  g.restore();
}
function glow(x, y, r, col, al = 1) {
  g.save();
  g.globalCompositeOperation = 'screen';
  g.globalAlpha = al;
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, col);
  q.addColorStop(0.35, col.replace('rgb', 'rgba').replace(')', ',.35)'));
  q.addColorStop(1, col.replace('rgb', 'rgba').replace(')', ',0)'));
  g.fillStyle = q;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.restore();
}
function lamp(h, k) {
  const y = h[1] + 34;
  line(
    [
      [h[0], h[1]],
      [h[0] + 1, h[1] + 14],
    ],
    3,
    '#5b3a24',
  );
  glow(h[0], y, 30 + 34 * k, 'rgb(255,190,90)', 0.35 + 0.6 * k);
  paint(
    blob([
      [h[0] - 13, y - 15],
      [h[0] + 13, y - 15],
      [h[0] + 17, y],
      [h[0] + 11, y + 16],
      [h[0] - 11, y + 16],
      [h[0] - 17, y],
    ]),
    {
      fill: k > 0.3 ? ['#fff6c8', '#ffc65a', '#f08a34'] : ['#d8c08a', '#a8743e'],
      rim: '#fffbe0',
      line: '#5b2f16',
    },
    { lw: 2.5, k: 0.35 },
  );
  line(
    [
      [h[0] - 12, y - 16],
      [h[0] + 12, y - 16],
    ],
    5,
    '#5b3a24',
  );
  line(
    [
      [h[0] - 9, y + 17],
      [h[0] + 9, y + 17],
    ],
    5,
    '#5b3a24',
  );
}
function sword(h, ang) {
  const c = Math.cos(ang),
    s = Math.sin(ang);
  const P = leaf(h[0] + c * 14, h[1] + s * 14, 140, 25, ang, -0.06);
  glow(h[0] + c * 84, h[1] + s * 84, 52, 'rgb(90,230,215)', 0.4);
  line(
    [
      [h[0] - c * 24, h[1] - s * 24],
      [h[0] + c * 18, h[1] + s * 18],
    ],
    11,
    '#5b3a24',
  );
  paint(
    P,
    { fill: ['#e9fff6', '#7deedd', '#2fa9ad'], shade: '#1c7f92', rim: '#ffffff', line: '#175b66' },
    { lw: 2.5, k: 0.45 },
  );
  line(P.rib, 2.5, '#f4fffb', 0.9);
  const l = leaf(h[0] + c * 14, h[1] + s * 14, 34, 15, ang + 1.9, 0.1);
  paint(l, { fill: ['#c9f08a', '#5fa04a'], rim: '#f3ffd0', line: '#2f5a2c' }, { lw: 2, k: 0.3 });
}
function skel(p, H) {
  const hip = [p.hip[0], H.hip + p.bob],
    up = [Math.sin(p.lean), -Math.cos(p.lean)];
  const neck = [hip[0] + up[0] * H.torso, hip[1] + up[1] * H.torso];
  const headA = p.lean * 0.45 + p.head;
  return {
    hip,
    neck,
    headA,
    R: (q) => {
      const z = rot(q, [0, 0], headA);
      return [neck[0] + z[0], neck[1] + z[1]];
    },
    T: (q) => {
      const z = rot(q, [0, 0], p.lean);
      return [hip[0] + z[0], hip[1] + z[1]];
    },
  };
}
function eyes(R, A, c, p, o) {
  const { mood, blink } = p;
  const open = mood === 'sleep' ? 0 : 1 - blink;
  for (const [x, w] of [
    [o.x - o.gap / 2, 0.86],
    [o.x + o.gap / 2, 1],
  ]) {
    const [cx, cy] = R([x, o.y]);
    g.save();
    g.translate(cx, cy);
    g.rotate(A);
    const rw = o.rw * w,
      rh = o.rh * (mood === 'wonder' ? 1.14 : mood === 'focus' ? 0.8 : mood === 'fear' ? 1.06 : 1);
    if (open < 0.2 || mood === 'joy') {
      g.strokeStyle = c.eye;
      g.lineWidth = 6.5;
      g.lineCap = 'round';
      g.beginPath();
      if (mood === 'joy') g.arc(0, rh * 0.35, rw * 0.95, Math.PI * 1.12, Math.PI * 1.88);
      else g.arc(0, -rh * 0.25, rw * 0.9, Math.PI * 0.15, Math.PI * 0.85);
      g.stroke();
    } else {
      g.scale(1, open);
      g.save();
      g.beginPath();
      g.ellipse(0, 0, rw, rh, 0, 0, TAU);
      const q = g.createLinearGradient(0, -rh, 0, rh);
      q.addColorStop(0, c.eye);
      q.addColorStop(0.45, c.eye);
      q.addColorStop(1, c.iris);
      g.fillStyle = q;
      g.fill();
      g.clip();
      if (mood === 'focus') {
        g.fillStyle = c.lid;
        g.beginPath();
        g.moveTo(-40, -60);
        g.lineTo(40, -60);
        g.lineTo(40, -rh * 0.42);
        g.lineTo(-40, -rh * 0.8);
        g.fill();
      }
      g.restore();
      const s = mood === 'fear' ? 0.6 : 1;
      g.fillStyle = '#fff';
      g.beginPath();
      g.ellipse(
        rw * 0.3,
        mood === 'focus' ? -rh * 0.02 : -rh * 0.36,
        rw * 0.34 * s,
        rh * 0.27 * s,
        0,
        0,
        TAU,
      );
      g.fill();
      g.globalAlpha = 0.75;
      g.beginPath();
      g.arc(-rw * 0.32, rh * 0.4, rw * 0.17, 0, TAU);
      g.fill();
    }
    g.restore();
  }
  const [mx, my] = R([o.x + 2, o.my]);
  g.save();
  g.translate(mx, my);
  g.rotate(A);
  g.strokeStyle = c.eye;
  g.lineWidth = 4;
  g.lineCap = 'round';
  g.beginPath();
  if (mood === 'wonder') {
    g.ellipse(0, 3, 5, 6.5, 0, 0, TAU);
    g.fillStyle = c.eye;
    g.fill();
  } else if (mood === 'fear') {
    g.moveTo(-9, 3);
    g.quadraticCurveTo(-4, -4, 0, 2);
    g.quadraticCurveTo(4, 7, 9, 1);
    g.stroke();
  } else {
    const w = mood === 'joy' ? 11 : 7;
    g.arc(0, -w * 0.5, w, Math.PI * 0.2, Math.PI * 0.8);
    g.stroke();
  }
  g.restore();
  if (o.blush) {
    for (const x of [o.x - o.gap * 0.98, o.x + o.gap * 0.92]) {
      const [q, z] = R([x, o.y + o.rh * 1.15]);
      g.save();
      if (o.clip) g.clip(o.clip);
      g.globalAlpha = mood === 'joy' ? 0.62 : 0.36;
      g.filter = `blur(${4 * BS}px)`;
      g.fillStyle = o.blush;
      g.beginPath();
      g.ellipse(q, z, 13, 7, A, 0, TAU);
      g.fill();
      g.restore();
    }
  }
}
function scarfTail(root, len, w, p, c, ph, drop) {
  const wind = p.wind,
    s = Math.sin(ph) * 0.22;
  const a = lerp(Math.PI * 0.5 + drop, Math.PI * 1.02, wind * 0.86) + s * (0.4 + wind * 0.5);
  paint(leaf(root[0], root[1], len, w, a, (-0.18 + s) * (wind > 0.5 ? 1 : -1)), c, {
    lw: 2.5,
    k: 0.6,
  });
}
const AMB = {
  fill: ['#ffe08a', '#f6a63a', '#c9601f'],
  shade: '#a8431c',
  rim: '#fff3bf',
  line: '#6d2c14',
};
function fox(p) {
  const H = { hip: -84, torso: 66 };
  const K = skel(p, H),
    { hip, neck, headA, R, T } = K;
  const FU = {
    fill: ['#f6fff4', '#cdeede', '#74b8a8'],
    shade: '#3f8784',
    rim: '#ffffff',
    line: '#1d4248',
  };
  const DK = { fill: ['#2c5a5c'], rim: '#8fd8c8', line: '#122e33' };
  const back = p.lag;
  const reach = (s, q, r) => {
    const a = T(s),
      d = Math.hypot(q[0] - a[0], q[1] - a[1]);
    return d <= r ? q : [a[0] + ((q[0] - a[0]) * r) / d, a[1] + ((q[1] - a[1]) * r) / d];
  };
  p.hB = reach([-8, -50], p.hB, 74);
  p.hF = reach([12, -50], p.hF, p.air ? 150 : 72);
  const tail = () => {
    const o = T([-22, -10]);
    const w = p.wind;
    const s = p.sway;
    const an = (p.tailA ?? lerp(-2.35, -3.0, w)) + s * 0.09;
    const L = 212 * (p.tailL ?? 1);
    const c = Math.cos(an),
      n = Math.sin(an);
    const at = (u, v) => {
      const cur = ((p.tailC ?? -0.55 + w * 0.3) + s * 0.12) * u * u * L * 0.6;
      return [o[0] + c * u * L - n * (v + cur), o[1] + n * u * L + c * (v + cur)];
    };
    const brush = blob([
      at(0, -9),
      at(0.22, -30),
      at(0.5, -44),
      at(0.76, -34),
      at(1.02, 2),
      at(0.8, 30),
      at(0.66, 26),
      at(0.55, 42),
      at(0.4, 33),
      at(0.28, 36),
      at(0.12, 15),
    ]);
    const tip = at(0.95, 0);
    glow(tip[0], tip[1], 58, 'rgb(120,255,214)', 0.55 * (p.tipGlow ?? 1));
    paint(brush, FU, {
      in: () => {
        const z = at(0.92, 0);
        const q = g.createRadialGradient(z[0], z[1], 4, z[0], z[1], 96);
        q.addColorStop(0, '#fffbd8');
        q.addColorStop(0.4, 'rgba(150,255,214,.9)');
        q.addColorStop(1, 'rgba(90,220,200,0)');
        g.fillStyle = q;
        g.fillRect(-600, -900, 1200, 1200);
      },
    });
    for (const v of [-16, 0, 14])
      line(
        [0.25, 0.45, 0.62, 0.78].map((u) => at(u, v * (1.25 - u))),
        3,
        '#ffffff',
        0.55,
      );
  };
  if (!p.tailFront) tail();
  if (p.lamp) lamp(p.hB, p.lamp);
  limb(T([-8, -50]), ik(T([-8, -50]), p.hB, 38, 38, 1), p.hB, 14, 11, DK);
  for (const [f, x] of [
    [p.fL, -12],
    [p.fR, 13],
  ]) {
    const h = [hip[0] + x, hip[1] - 6];
    const k = ik(h, [f[0], f[1] - 8], 48, 48, -1);
    limb(h, k, [f[0], f[1] - 8], 16, 11, DK);
    paint(
      blob([
        [f[0] - 10, f[1] - 1],
        [f[0] - 8, f[1] - 15],
        [f[0] + 6, f[1] - 15],
        [f[0] + 24, f[1] - 3],
        [f[0] + 16, f[1] + 1],
      ]),
      { fill: ['#3a7272', '#1f4449'], rim: '#a5eadb', line: '#122e33' },
      { lw: 2.5, k: 0.35 },
    );
  }
  const ear = (x, y, a, len, w, far) => {
    const q = R([x, y]);
    const an = headA + a - back * 0.55 + p.sway * 0.03 * (far ? -1 : 1) + p.ear;
    const c = Math.cos(an),
      s = Math.sin(an);
    const at = (u, v) => [
      q[0] + c * u * len - s * (v * w - back * 18 * u * u),
      q[1] + s * u * len + c * (v * w - back * 18 * u * u),
    ];
    paint(
      blob([at(-0.12, -0.52), at(0.4, -0.42), at(1, -0.02), at(0.42, 0.44), at(-0.12, 0.52)]),
      far ? { ...FU, fill: ['#b7dcd0', '#7fb8ac', '#4a8684'] } : FU,
      { k: 0.7 },
    );
    paint(
      blob([at(0, -0.26), at(0.4, -0.22), at(0.78, 0), at(0.4, 0.24), at(0, 0.28)]),
      { fill: ['#2d6466', '#ff9f6b'], shade: '#1b4247' },
      { k: 0.4 },
    );
    paint(
      leaf(...at(0.9, 0), 26, 13, an + 0.5, 0.1),
      { fill: ['#d8ff9a', '#62ad4d'], rim: '#fff', line: '#27512d' },
      { lw: 2, k: 0.25 },
    );
  };
  if (p.air) limb(T([12, -50]), ik(T([12, -50]), p.hF, 80, 80, 1), p.hF, 14, 11, DK);
  ear(-30, -88, -2.12, 100, 58, true);
  ear(6, -92, -1.52, 122, 66, false);
  paint(
    blob(
      [
        [-22, -74],
        [-34, -34],
        [-28, 6],
        [-4, 18],
        [20, 14],
        [33, -10],
        [31, -42],
        [21, -74],
      ].map(T),
    ),
    FU,
    {
      in: () => {
        const c = T([14, -34]);
        g.save();
        g.filter = `blur(${6 * BS}px)`;
        g.fillStyle = '#ffffff';
        g.globalAlpha = 0.9;
        g.beginPath();
        g.ellipse(c[0], c[1], 17, 34, p.lean, 0, TAU);
        g.fill();
        g.restore();
      },
    },
  );
  // áo choàng lá
  paint(
    blob(
      [
        [-24, -76],
        [-46, -30 - p.wind * 4],
        [-58 - p.wind * 30, 8 - p.wind * 16],
        [-36 - p.wind * 16, 10],
        [-22, 2],
        [-10, 12],
        [-2, -20],
        [8, -72],
      ].map(T),
    ),
    { fill: ['#3f8f6a', '#23665a', '#153f46'], shade: '#0d2c36', rim: '#b4f0b8', line: '#0f2b30' },
    { k: 0.7 },
  );
  const hd = blob(
    [
      [-58, -54],
      [-50, -98],
      [-12, -120],
      [32, -116],
      [60, -88],
      [72, -54],
      [96, -34],
      [78, -18],
      [34, -6],
      [-12, -8],
      [-50, -20],
      [-74, -22],
    ].map(R),
  );
  paint(hd, FU, {
    in: () => {
      const f = R([58, -16]);
      g.save();
      g.filter = `blur(${7 * BS}px)`;
      g.fillStyle = '#ffffff';
      g.globalAlpha = 0.95;
      g.beginPath();
      g.ellipse(f[0], f[1], 46, 20, headA, 0, TAU);
      g.fill();
      g.restore();
      const m = leaf(...R([26, -122]), 44, 22, Math.PI / 2 + headA, 0);
      g.fillStyle = '#4fb59a';
      g.globalAlpha = 0.8;
      g.fill(m);
    },
  });
  {
    const n = R([92, -34]);
    g.fillStyle = '#16333a';
    g.beginPath();
    g.ellipse(n[0], n[1], 8, 6, headA, 0, TAU);
    g.fill();
  }
  eyes(R, headA, { eye: '#16333a', iris: '#ffb44a', lid: '#c4e8d8' }, p, {
    x: 24 + p.look,
    gap: 46,
    y: -58 + (p.lookY ?? 0),
    rw: 12,
    rh: 17,
    my: -27,
    blush: '#ff9f88',
    clip: hd,
  });
  paint(
    blob(
      [
        [-32, -8],
        [-18, -20],
        [14, -18],
        [34, -8],
        [28, 9],
        [0, 14],
        [-28, 8],
      ].map((q) => {
        const z = rot(q, [0, 0], p.lean);
        return [neck[0] + z[0], neck[1] + z[1]];
      }),
    ),
    AMB,
    { k: 0.5 },
  );
  scarfTail([neck[0] - 24, neck[1] + 2], 96, 30, p, AMB, p.ph, 0.2);
  if (p.sw !== null) sword(p.hF, p.sw);
  if (!p.air) limb(T([12, -50]), ik(T([12, -50]), p.hF, 36, 36, 1), p.hF, 15, 12, DK);
  if (p.tailFront) tail();
}

function flame(t, k, cy, W, H, seed) {
  const pts = [];
  const N = 16;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU + Math.PI / 2;
    let x = Math.cos(a) * W,
      y = Math.sin(a);
    const up = y < 0;
    y = y * (up ? H * (0.72 + 0.28 * Math.pow(-Math.sin(a), 2.4)) : W * 0.86);
    if (up) {
      const h = -y / H;
      x *= 1 - 0.62 * h * h;
      x += Math.sin(t + h * 3.4 + seed) * 20 * h * k;
      y += Math.sin(t * 2 + i * 2.1 + seed) * 7 * h;
    }
    pts.push([x, cy + y]);
  }
  return blob(pts);
}
function wisp(mode, u) {
  const t = u * TAU,
    hot = mode === 'warn' || mode === 'dive',
    sleepy = mode === 'sleep' || mode === 'burst';
  const fade = mode === 'burst' ? 1 - sm((u - 0.35) / 0.65) : 1;
  const sq =
    mode === 'warn'
      ? 1 + 0.06 * Math.sin(t * 4)
      : mode === 'burst'
        ? 1 + 0.3 * sm(u / 0.3) * (1 - u)
        : 1;
  g.save();
  g.scale(sq * (0.08 + 0.92 * fade), (0.08 + 0.92 * fade) / sq);
  g.globalAlpha = 1;
  const bob = hot ? 0 : Math.sin(t) * 6;
  g.translate(0, bob);
  const C = hot
    ? {
        g: 'rgb(255,130,60)',
        a: ['#ffe9a0', '#ff9a3c', '#e2442e'],
        b: '#b02a3c',
        c: ['#fffbe0', '#ffd45e', '#ff9a3c'],
        eye: '#5a1420',
      }
    : {
        g: 'rgb(70,200,235)',
        a: ['#a8fff4', '#3fcbe6', '#2a63c9'],
        b: '#2a3aa8',
        c: ['#ffffff', '#c9fff6', '#6fe6ec'],
        eye: '#12305c',
      };
  glow(0, -6, 118, C.g, 0.4);
  const st = mode === 'dive' ? 1.5 : mode === 'warn' ? 0.8 : mode === 'sleep' ? 0.72 : 1;
  for (let i = 0; i < 4; i++) {
    const v = (u + i * 0.25) % 1;
    g.globalAlpha = (1 - v) * 0.8;
    const q = blob(
      [
        [-7, 0],
        [0, -13],
        [7, 0],
        [0, 8],
      ].map((q) => [q[0] * (1 - v * 0.5) + Math.sin(i * 2.2 + t) * 34, q[1] - 70 * st - v * 70]),
    );
    q.yy = [-200, 0];
    g.fillStyle = C.a[1];
    g.fill(q);
  }
  g.globalAlpha = 1;
  g.save();
  g.globalAlpha = 0.8;
  paint(flame(t, 1, 8, 62, 128 * st, 0), { fill: C.a, shade: C.b, rim: '#ffffff' }, { k: 0.9 });
  g.restore();
  paint(flame(t + 0.8, 0.8, 14, 44, 82 * st, 1.3), { fill: C.c, rim: '#ffffff' }, { k: 0.6 });
  // hai tay lửa
  for (const d of [-1, 1])
    paint(
      leaf(
        d * 50,
        12,
        46,
        22,
        d > 0
          ? -0.35 + Math.sin(t) * 0.25 - (mode === 'warn' ? 0.8 : 0)
          : Math.PI + 0.35 - Math.sin(t) * 0.25 + (mode === 'warn' ? 0.8 : 0),
        d * 0.25,
      ),
      { fill: C.a, rim: '#fff' },
      { k: 0.4 },
    );
  g.fillStyle = C.eye;
  for (const d of [-1, 1]) {
    g.save();
    g.translate(d * 17 + 4, 8);
    if (hot) {
      g.rotate(-d * 0.4);
      g.beginPath();
      g.ellipse(0, 0, 8, 11, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#ffe9a0';
      g.beginPath();
      g.arc(1, 1, 3.4, 0, TAU);
      g.fill();
      g.fillStyle = C.c[1];
      g.fillRect(-14, -14, 28, 9);
    } else {
      const bl = sleepy ? 0.1 : u > 0.9 ? 0.15 : 1;
      g.scale(1, bl);
      g.beginPath();
      g.ellipse(0, 0, 8, 12.5, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(2.5, -4.5, 3.2, 0, TAU);
      g.fill();
    }
    g.restore();
    g.fillStyle = C.eye;
  }
  g.beginPath();
  if (hot) {
    g.moveTo(-9, 32);
    g.quadraticCurveTo(4, 20, 17, 32);
    g.quadraticCurveTo(4, 42, -9, 32);
    g.fill();
  } else {
    g.ellipse(4, 30, sleepy ? 3 : 4.5, sleepy ? 2.5 : 5.5, 0, 0, TAU);
    g.fill();
  }
  g.restore();
}
function bud(near) {
  g.save();
  const o = near ? 1 : 0.35;
  glow(0, 10, 70, 'rgb(255,190,110)', 0.5);
  const PK = {
    fill: ['#fff0f6', '#ff9ec2', '#d9508e'],
    shade: '#a8306f',
    rim: '#ffffff',
    line: '#6d1f4e',
  };
  for (const a of [-1.25, 1.25, -0.72, 0.72, 0])
    paint(leaf(Math.sin(a * o) * 6, -24, 72, 38, Math.PI / 2 - a * o * 1.05, 0), PK, {
      lw: 2.2,
      k: 0.55,
    });
  glow(0, 30, 52, 'rgb(255,236,170)', 1);
  g.fillStyle = '#fffbe0';
  g.beginPath();
  g.arc(0, 24 + o * 8, 8 + o * 4, 0, TAU);
  g.fill();
  paint(
    leaf(-20, -32, 26, 18, 0.5, 0),
    { fill: ['#c6ee8c', '#4d9a55'], rim: '#fff', line: '#1f4a33' },
    { lw: 2, k: 0.3 },
  );
  paint(
    leaf(20, -32, 26, 18, Math.PI - 0.5, 0),
    { fill: ['#c6ee8c', '#4d9a55'], rim: '#fff', line: '#1f4a33' },
    { lw: 2, k: 0.3 },
  );
  g.restore();
}
// ---------- Tư thế: mỗi clip là hàm của u (0..1) ----------
const base = () => ({
  hip: [0, -92],
  lean: 0,
  bob: 0,
  head: 0,
  fL: [-20, 0],
  fR: [20, 0],
  hB: [-42, -116],
  hF: [44, -112],
  sw: 0.95,
  wind: 0.15,
  sway: 0,
  lag: 0,
  blink: 0,
  mood: 'calm',
  ear: 0,
  look: 0,
  ph: 0,
});
const keys = (u, ...ks) => {
  for (let i = 1; i < ks.length; i++)
    if (u <= ks[i][0]) {
      const [a, b] = [ks[i - 1], ks[i]];
      return lerp(a[1], b[1], sm((u - a[0]) / (b[0] - a[0])));
    }
  return ks[ks.length - 1][1];
};
const bump = (u) => Math.sin(Math.PI * clamp(u));
const swing = (cx, cy, r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
const breathe = (p, u, k = 1) => {
  const s = Math.sin(u * TAU * 2);
  p.bob = s * 3.6 * k;
  p.head += Math.sin(u * TAU) * 0.03 * k;
  p.hF[1] += s * 3 * k;
  p.hB[1] += s * 3.5 * k;
  p.sway = Math.sin(u * TAU);
  p.ph = u * TAU * 2;
  p.wind = 0.14 + 0.05 * Math.sin(u * TAU);
  return p;
};
const lying = (p, k, u = 0) => {
  p.hip = [lerp(0, -26, k), -92];
  p.bob = lerp(0, 54, k) + Math.sin(u * TAU) * 1.6 * k;
  p.lean = lerp(p.lean, 1.12, k);
  p.head = lerp(p.head, -0.36, k);
  p.fL = [lerp(-20, 6, k), 0];
  p.fR = [lerp(20, 34, k), 0];
  p.hB = [lerp(-42, 40, k), lerp(-116, -8, k)];
  p.hF = [lerp(44, 62, k), lerp(-112, -8, k)];
  p.lag = k * 0.5;
  p.wind = lerp(0.1, 1, k);
  return p;
};
/** Đường kiếm: `a` là góc kiếm, tay chạy theo cung quanh vai. */
const cut = (p, a, r = 60) => {
  p.sw = a;
  p.hF = swing(12 + p.lean * 50, -134 + p.bob, r, a * 0.86);
  return p;
};
const POSES = {
  idle(u) {
    const p = breathe(base(), u);
    p.blink =
      u > 0.44 && u < 0.5
        ? bump((u - 0.44) / 0.06)
        : u > 0.9 && u < 0.95
          ? bump((u - 0.9) / 0.05)
          : 0;
    p.ear = u > 0.62 && u < 0.7 ? 0.12 * bump((u - 0.62) / 0.08) : 0;
    return p;
  },
  look(u) {
    const p = breathe(base(), u);
    const k = keys(u, [0, 0], [0.16, -1], [0.42, -1], [0.56, 1], [0.84, 1], [1, 0]);
    p.look = k * 11;
    p.head += k < 0 ? -0.05 * k : -0.1 * k;
    p.ear = 0.1 * bump((u * 2) % 1);
    p.blink = bump((u - 0.44) / 0.1) * (u > 0.44 && u < 0.54 ? 1 : 0);
    p.sway *= 1.5;
    return p;
  },
  wonder(u) {
    const p = breathe(base(), u);
    const k = keys(u, [0, 0], [0.14, 1], [0.82, 1], [1, 0]);
    p.mood = k > 0.4 ? 'wonder' : 'calm';
    p.head -= 0.2 * k;
    p.lookY = -5 * k;
    p.look = 5 * k;
    p.ear = 0.16 * k;
    p.bob -= 7 * k;
    p.tipGlow = 1 + 0.6 * k;
    p.sway = Math.sin(u * TAU * 2) * (1 + k);
    return p;
  },
  joy(u) {
    const p = base();
    const h = Math.abs(Math.sin(u * TAU));
    const k = keys(u, [0, 0], [0.1, 1], [0.88, 1], [1, 0]);
    p.mood = k > 0.3 ? 'joy' : 'calm';
    p.bob = -h * 30 * k + 7 * (1 - h) * k;
    p.fL = [-20, -h * 26 * k];
    p.fR = [20, -h * 26 * k];
    p.hF = [lerp(44, 84, k), lerp(-112, -150, k) - h * 8];
    p.hB = [lerp(-42, -54, k), lerp(-116, -172, k) - h * 8];
    p.sw = lerp(0.95, -0.72, k);
    p.lag = (0.5 - h) * 0.5 * k;
    p.head = Math.sin(u * TAU) * 0.08 * k;
    p.sway = Math.sin(u * TAU * 2) * 2;
    p.ph = u * TAU * 2;
    p.wind = 0.3;
    return p;
  },
  fear(u) {
    const p = base();
    const j = Math.sin(u * TAU * 4);
    p.mood = 'fear';
    p.hip = [-8, -92];
    p.bob = 15 + j * 0.9;
    p.lean = -0.1;
    p.head = 0.12 + j * 0.012;
    p.lag = 0.75;
    p.ear = -0.1;
    p.hB = [6, -116];
    p.hF = [34, -122];
    p.sw = -0.55 + j * 0.02;
    p.fL = [-26, 0];
    p.fR = [14, 0];
    p.tailA = 2.75;
    p.tailC = 0.45;
    p.tailL = 0.86;
    p.sway = j * 0.3;
    p.ph = u * TAU;
    return p;
  },
  run(u) {
    const p = base();
    const f = u * TAU;
    const foot = (a) => [Math.cos(a) * 70 + 8, -Math.max(0, Math.sin(a)) * 50];
    p.fR = foot(f);
    p.fL = foot(f + Math.PI);
    p.bob = -Math.abs(Math.sin(f + 0.5)) * 19 + 7;
    p.lean = 0.3;
    p.head = -0.09 + Math.sin(f * 2) * 0.045;
    p.hB = [-24 + Math.cos(f) * 46, -112 + Math.sin(f * 2) * 6];
    p.hF = [30 + Math.cos(f + Math.PI) * 20, -100];
    p.sw = 2.72 + Math.sin(f) * 0.09;
    p.wind = 1;
    p.sway = Math.sin(f * 2 - 0.9) * 1.25;
    p.lag = 0.42 + Math.sin(f * 2 - 0.6) * 0.18;
    p.ph = f * 2;
    p.mood = 'focus';
    return p;
  },
  turn(u) {
    const p = base();
    const k = 1 - sm(u);
    p.sx = lerp(0.42, 1, sm(u * 1.15));
    p.bob = 9 * bump(u);
    p.look = -13 * k;
    p.lean = 0.12 * k;
    p.tailA = lerp(-2.4, -0.9, k);
    p.tailC = lerp(-0.5, 0.5, k);
    p.lag = -0.3 * k;
    p.wind = 0.5 * k + 0.15;
    p.fL = [-26, 0];
    p.fR = [24, -10 * bump(u)];
    p.sw = lerp(0.95, 1.7, k);
    p.mood = 'focus';
    return p;
  },
  brake(u) {
    const p = base();
    const k = keys(u, [0, 0.5], [0.25, 1], [1, 0]);
    p.lean = -0.3 * k;
    p.hip = [-14 * k, -92];
    p.bob = 16 * k;
    p.fR = [lerp(20, 62, k), 0];
    p.fL = [lerp(-20, 16, k), 0];
    p.hB = [-52, -150 + 20 * (1 - k)];
    p.hF = [52, -124];
    p.sw = lerp(0.95, 0.2, k);
    p.lag = -0.45 * k;
    p.head = 0.12 * k;
    p.tailA = lerp(-2.35, -1.75, k);
    p.tailC = lerp(-0.55, 0.7, k);
    p.wind = 0.15;
    p.ph = 2 + k * 2;
    p.mood = 'focus';
    return p;
  },
  land(u) {
    const p = base();
    const k = keys(u, [0, 0.75], [0.22, 1], [0.62, -0.12], [1, 0]);
    p.bob = 34 * k;
    p.lean = 0.16 * k;
    p.head = 0.1 * k;
    p.fL = [-20 - 12 * k, 0];
    p.fR = [20 + 14 * k, 0];
    p.hB = [-52, -116 - 24 * k];
    p.hF = [56, -112 - 10 * k];
    p.sw = 0.95 - 0.3 * k;
    p.lag = 0.7 * k;
    p.tailA = lerp(-2.35, -1.95, k);
    p.tailC = lerp(-0.55, -1.1, k);
    p.blink = k > 0.8 ? 0.5 : 0;
    return p;
  },
  jump(u) {
    const p = base();
    const k = sm(u);
    p.air0 = 1;
    p.bob = -6;
    p.lean = 0.14;
    p.head = -0.12;
    p.fL = [lerp(-30, -26, k), lerp(4, -34, k)];
    p.fR = [lerp(6, 34, k), lerp(-2, -52, k)];
    p.hB = [-46, lerp(-96, -150, k)];
    p.hF = [50, lerp(-100, -138, k)];
    p.sw = lerp(2.2, 1.6, k);
    p.lag = lerp(0.85, 0.3, k);
    p.tailA = lerp(2.05, 2.5, k);
    p.tailC = lerp(0.1, -0.2, k);
    p.wind = 0.1;
    p.ph = k * 2;
    return p;
  },
  spin(u) {
    const p = base();
    const k = bump(u);
    p.rot = sm(u) * TAU;
    p.bob = 6;
    p.lean = 0.35 * k;
    p.head = 0.2 * k;
    p.fL = [4, -44 * k - 12];
    p.fR = [30, -50 * k - 16];
    p.hB = [-20, -100];
    p.hF = [42, -104];
    p.sw = lerp(1.6, 2.7, k);
    p.lag = 0.5;
    p.tailA = lerp(2.5, -2.9, 0.5);
    p.tailC = -1.2;
    p.tailL = 0.92;
    p.wind = 1;
    p.ph = u * TAU;
    p.mood = 'joy';
    return p;
  },
  fall(u) {
    const p = base();
    const k = sm(u);
    const f = Math.sin(u * TAU);
    p.bob = -4;
    p.lean = 0.06;
    p.head = 0.1 * k;
    p.fL = [-24, lerp(-34, -8, k)];
    p.fR = [28, lerp(-50, -20, k)];
    p.hB = [-62, lerp(-150, -172, k)];
    p.hF = [62, lerp(-138, -166, k)];
    p.sw = lerp(1.4, 0.1, k) + f * 0.03;
    p.lag = lerp(0.2, -0.38, k);
    p.tailA = lerp(-2.4, -1.95, k);
    p.tailC = lerp(-0.4, 0.15, k);
    p.wind = lerp(0.4, 0.6, k);
    p.ph = u * 4;
    return p;
  },
  attack_1(u) {
    const p = base();
    const s = keys(u, [0, 0], [0.18, -0.25], [0.4, 1], [0.62, 1], [1, 0]);
    const a = keys(u, [0, -1.2], [0.18, -2.5], [0.42, 1.1], [0.62, 1.25], [1, 0.95]);
    p.lean = 0.24 * s;
    p.bob = 12 * Math.max(0, s);
    cut(p, a, 62);
    p.hB = [-46, -112 - 20 * s];
    p.fR = [20 + 40 * Math.max(0, s), 0];
    p.fL = [-20 - 16 * s, 0];
    p.lag = 0.4 * s;
    p.head = -0.05 * s;
    p.wind = 0.2 + 0.6 * Math.max(0, s);
    p.tailA = lerp(-2.35, -2.95, Math.max(0, s));
    p.sway = Math.sin(u * TAU) * 1.6;
    p.ph = u * 5;
    p.mood = 'focus';
    return p;
  },
  attack_2(u) {
    const p = base();
    const s = keys(u, [0, 0.3], [0.18, -0.1], [0.42, 1], [0.6, 1], [1, 0]);
    const a = keys(u, [0, 1.1], [0.18, 2.1], [0.44, -1.25], [0.62, -1.5], [1, 0.95]);
    p.lean = 0.12 * s;
    p.bob = -10 * Math.max(0, s) + 10 * (u < 0.2 ? 1 : 0) * bump(u / 0.2);
    cut(p, a, 64);
    p.hB = [-40, -100];
    p.fR = [34 + 14 * s, 0];
    p.fL = [-24 - 10 * s, -6 * Math.max(0, s)];
    p.lag = -0.2 * s;
    p.head = -0.16 * s;
    p.wind = 0.5;
    p.tailA = lerp(-2.35, 2.9, Math.max(0, s) * 0.35);
    p.tailA = -2.35 - 0.75 * Math.max(0, s);
    p.tailC = -0.55 - 0.35 * s;
    p.sway = Math.cos(u * TAU) * 1.4;
    p.ph = 2 + u * 5;
    p.mood = 'focus';
    return p;
  },
  attack_3(u) {
    const p = base();
    const s = keys(u, [0, 0], [0.2, -0.7], [0.36, 1], [0.6, 1], [1, 0]);
    const a = keys(u, [0, -1.5], [0.2, -2.75], [0.38, 1.35], [0.62, 1.45], [1, 0.95]);
    const q = Math.max(0, s);
    p.lean = 0.4 * s;
    p.bob = 20 * q - 16 * Math.max(0, -s);
    cut(p, a, 66);
    p.hB = [-50 - 10 * q, -118 - 34 * q];
    p.fR = [20 + 62 * q, -10 * Math.max(0, -s)];
    p.fL = [-20 - 32 * q, 0];
    p.lag = 0.62 * s;
    p.head = -0.1 * s;
    p.wind = 0.2 + 0.8 * q;
    p.tailA = lerp(-2.35, -3.1, q) + 0.4 * Math.max(0, -s);
    p.tailC = -0.55 + 0.5 * q;
    p.sway = Math.sin(u * TAU) * 2;
    p.ph = u * 6;
    p.mood = 'focus';
    return p;
  },
  guard(u) {
    const p = base();
    const k = sm(u);
    p.bob = 15 * k;
    p.hip = [-6 * k, -92];
    p.lean = -0.06 * k;
    p.hF = [lerp(44, 52, k), lerp(-112, -128, k)];
    p.hB = [lerp(-42, 34, k), lerp(-116, -118, k)];
    p.sw = lerp(0.95, -1.35, k);
    p.fL = [-34 * k - 20 * (1 - k), 0];
    p.fR = [20 + 10 * k, 0];
    p.lag = 0.3 * k;
    p.tailA = lerp(-2.35, -2.75, k);
    p.tailC = -0.55 - 0.4 * k;
    p.mood = 'focus';
    return p;
  },
  cast(u) {
    const p = base();
    const k = keys(u, [0, 0], [0.2, -0.6], [0.36, 1], [0.72, 1], [1, 0]);
    const q = Math.max(0, k);
    p.lean = 0.2 * k;
    p.bob = 9 * q;
    p.sw = lerp(0.95, 2.5, Math.abs(k) > 0.5 ? 1 : Math.abs(k) * 2);
    p.hF = [lerp(44, -6, Math.abs(k)), -106];
    p.hB = [lerp(-30, 70, (k + 0.6) / 1.6), lerp(-104, -150, q)];
    p.lamp = 0.25 + q * 0.9;
    p.lampFront = k > 0;
    p.fR = [20 + 34 * q, 0];
    p.fL = [-20 - 12 * q, 0];
    p.lag = 0.35 * k;
    p.wind = 0.2 + 0.5 * q;
    p.head = -0.08 * k;
    p.tipGlow = 1 + q;
    p.tailC = -0.55 - 0.25 * k;
    p.sway = Math.sin(u * TAU) * 1.5;
    p.ph = u * 5;
    p.mood = q > 0.5 ? 'wonder' : 'focus';
    return p;
  },
  dash(u) {
    const p = base();
    p.lean = 0.86;
    p.head = -0.5;
    p.bob = 30;
    p.fL = [-86, -26 - u * 8];
    p.fR = [-58, -12];
    p.hip = [-14, -92];
    p.hB = [-50, -60];
    p.hF = [-10, -52];
    p.sw = 2.95;
    p.lag = 0.85;
    p.tailA = -3.06;
    p.tailC = -0.05 + 0.1 * Math.sin(u * TAU);
    p.tailL = 1.12;
    p.wind = 1;
    p.sway = Math.sin(u * TAU);
    p.ph = u * TAU;
    p.mood = 'focus';
    return p;
  },
  vine(u) {
    const p = base();
    const s = Math.sin(u * TAU);
    p.air = 1;
    p.lean = 0.5;
    p.head = -0.3;
    p.bob = 4 + s * 2;
    p.hF = [104, -236];
    p.hB = [-28, -92];
    p.fR = [-42 - s * 7, -26];
    p.fL = [-72 - s * 9, -20];
    p.sw = null;
    p.wind = 0.95;
    p.lag = 0.55 + 0.08 * s;
    p.tailA = 2.98;
    p.tailC = 0.1;
    p.sway = s * 1.2;
    p.ph = u * TAU;
    p.mood = 'joy';
    return p;
  },
  surf(u) {
    const p = base();
    const s = Math.sin(u * TAU);
    p.bob = 20 + s * 3;
    p.hip = [-4, -92];
    p.lean = 0.16 + s * 0.03;
    p.head = -0.1;
    p.fL = [-34, 0];
    p.fR = [36, 0];
    p.hB = [-62, -140 + s * 6];
    p.hF = [60, -122 - s * 4];
    p.sw = 0.35 + s * 0.05;
    p.wind = 0.92;
    p.lag = 0.42 + 0.08 * s;
    p.sway = s * 1.3;
    p.ph = u * TAU * 2;
    p.mood = 'calm';
    return p;
  },
  hurt(u) {
    const p = base();
    const k = 1 - sm(u * 0.85);
    p.lean = -0.42 * k;
    p.head = -0.2 * k;
    p.bob = 8 * k;
    p.hip = [-8 * k, -92];
    p.fR = [20 + 22 * k, -18 * k];
    p.hB = [-58, -150];
    p.hF = [58, -150 + 20 * (1 - k)];
    p.sw = lerp(0.95, -0.5, k);
    p.lag = -0.7 * k;
    p.tailA = lerp(-2.35, -1.5, k);
    p.tailC = lerp(-0.55, 0.8, k);
    p.mood = 'fear';
    p.blink = u < 0.45 ? 1 : 0;
    p.ph = k * 3;
    return p;
  },
  sit(u) {
    const p = base();
    const s = Math.sin(u * TAU);
    p.hip = [-14, -92];
    p.bob = 56 + s * 1.5;
    p.lean = 0.05;
    p.head = 0.03 + s * 0.025;
    p.fL = [34, 0];
    p.fR = [52, 0];
    p.hB = [18, -58];
    p.hF = [34, -60];
    p.sw = null;
    p.tailFront = 1;
    p.tailA = -0.12;
    p.tailC = -0.42;
    p.tailL = 0.62;
    p.sway = s * 0.7;
    p.lag = 0.08;
    p.blink = u > 0.8 && u < 0.95 ? bump((u - 0.8) / 0.15) : 0;
    p.ph = u * TAU;
    return p;
  },
  rest(u) {
    const p = lying(base(), 1, u);
    p.sw = null;
    p.mood = 'sleep';
    p.tailFront = 1;
    p.tailA = 0.17;
    p.tailC = -0.26;
    p.tailL = 0.78;
    p.sway = Math.sin(u * TAU) * 0.35;
    p.ph = u * TAU;
    p.lag = 0.55 + 0.03 * Math.sin(u * TAU);
    return p;
  },
  death(u) {
    const k = sm((u - 0.12) / 0.55);
    const p = lying(base(), k);
    p.bob -= 26 * bump(u / 0.22) * (u < 0.22 ? 1 : 0);
    p.head += -0.3 * (1 - k) * sm(u / 0.12);
    p.sw = k < 0.15 ? lerp(0.95, 1.6, u * 5) : null;
    p.mood = u < 0.4 ? 'fear' : 'sleep';
    p.blink = u < 0.25 ? 0.7 : 0;
    p.tailFront = k > 0.6 ? 1 : 0;
    p.tailA = k > 0.6 ? lerp(1.2, 0.17, sm((k - 0.6) / 0.4)) : lerp(-2.35, -3.6, k / 0.6);
    p.tailC = lerp(-0.55, -0.26, k);
    p.tailL = lerp(1, 0.78, k);
    p.tipGlow = 1 - 0.5 * k;
    p.ph = u * 4;
    return p;
  },
};
/** Tên clip: số khung, có lặp không, dài bao nhiêu giây. */
const CLIPS = {
  idle: [32, 1, 3.2],
  run: [16, 1, 0.46],
  jump: [8, 0, 0.4],
  fall: [8, 0, 0.35],
  attack_1: [11, 0, 0.38],
  attack_2: [11, 0, 0.37],
  attack_3: [17, 0, 0.6],
  guard: [5, 0, 0.12],
  cast: [16, 0, 0.57],
  rest: [16, 1, 3.2],
  dash: [6, 0, 0.2],
  hurt: [9, 0, 0.3],
  death: [24, 0, 1.2],
  turn: [5, 0, 0.12],
  brake: [8, 0, 0.26],
  land: [8, 0, 0.24],
  spin: [12, 0, 0.36],
  vine: [8, 1, 0.5],
  surf: [12, 1, 1],
  sit: [16, 1, 3.2],
  look: [22, 0, 2.6],
  wonder: [20, 0, 1.8],
  joy: [16, 0, 1.1],
  fear: [12, 1, 0.6],
};
const WISP_CLIPS = {
  fly: [16, 1, 1.6],
  warn: [8, 1, 0.32],
  dive: [8, 1, 0.32],
  sleep: [12, 1, 2.4],
  burst: [12, 0, 0.5],
};
function drawFox(name, u) {
  const p = POSES[name](u);
  g.save();
  if (p.rot) {
    g.translate(0, -120);
    g.rotate(p.rot);
    g.translate(0, 120);
  }
  if (p.sx !== undefined) g.scale(p.sx, 1);
  fox(p);
  g.restore();
}
/** Vẽ một khung vào ctx đã đặt gốc và tỉ lệ `s`. */
function renderFrame(ctx, kind, name, u, s) {
  g = ctx;
  BS = s / 0.8;
  if (kind === 'fox') drawFox(name, u);
  else if (kind === 'wisp') wisp(name === 'fly' ? 'float' : name, u);
  else bud(name === 'open');
}
Object.assign(globalThis, { CLIPS, WISP_CLIPS, renderFrame });
