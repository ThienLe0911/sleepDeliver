/* global g:writable, BS:writable, Path2D, TAU, blob, leaf, paint, line, glow, limb, lamp, fox, wisp, POSES */
/* eslint @typescript-eslint/no-unused-vars: off */
// Nhân vật và đạo cụ cho tranh mở đầu (F38). Nạp sau moss_fox.js, dùng chung cọ vẽ với Lam.
// Gốc tọa độ giữa hai chân, y âm là lên. Thầy An cao khoảng 430 đơn vị, Lam khoảng 330.
const COAT = {
  fill: ['#7a5f7d', '#4d3d5c', '#2b2740'],
  shade: '#1a1a30',
  rim: '#ffd9a0',
  line: '#17152a',
};
const COAT_BACK = {
  fill: ['#54456a', '#33304c', '#201f36'],
  shade: '#14142a',
  rim: '#c99f86',
  line: '#17152a',
};
const SKIN = { fill: ['#ffd9b4', '#eab088'], shade: '#b06e5a', rim: '#fff3dc', line: '#5a3230' };
const BEARD = {
  fill: ['#ffffff', '#dfe3ea', '#a9b2c6'],
  shade: '#7a84a4',
  rim: '#fff',
  line: '#454c68',
};
const FELT = {
  fill: ['#8a6a45', '#5e4531', '#3b2b26'],
  shade: '#241a1c',
  rim: '#ffd9a0',
  line: '#1f1618',
};
const LEATHER = { fill: ['#9a6b43', '#6b452e'], shade: '#38231d', rim: '#ffcf96', line: '#2a1916' };
const SLEEVE = { fill: ['#5f4d70'], rim: '#8d7590', line: '#17152a' };
const BOOT = { fill: ['#6b4a35', '#33231f'], rim: '#e0a878', line: '#1c1213' };

function boot(x, y) {
  paint(
    blob([
      [x - 15, y],
      [x - 14, y - 30],
      [x + 12, y - 30],
      [x + 17, y - 16],
      [x + 36, y - 9],
      [x + 36, y],
    ]),
    BOOT,
    { k: 0.5 },
  );
}

/** Đầu thầy An quay phải, tâm mặt ở (x, y), nghiêng `a`. */
function anHead(x, y, a) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  paint(
    blob([
      [-34, -30],
      [-40, 0],
      [-28, 24],
      [-14, 6],
      [-12, -26],
    ]),
    BEARD,
    { k: 0.4 },
  );
  paint(
    blob([
      [-28, -34],
      [-30, 6],
      [-8, 32],
      [22, 28],
      [32, 6],
      [34, -30],
      [4, -46],
    ]),
    SKIN,
    { k: 0.6 },
  );
  paint(
    blob([
      [-24, 6],
      [-26, 34],
      [-4, 74],
      [14, 92],
      [28, 66],
      [40, 34],
      [36, 14],
      [14, 20],
      [-6, 12],
    ]),
    BEARD,
    { k: 0.6 },
  );
  for (const v of [-8, 6, 20])
    line(
      [
        [v, 26],
        [v * 0.9 + 3, 50],
        [v * 0.5 + 9, 74],
      ],
      2.4,
      '#ffffff',
      0.7,
    );
  paint(
    blob([
      [30, -8],
      [46, 4],
      [44, 14],
      [28, 14],
    ]),
    SKIN,
    { k: 0.3, lw: 2.4 },
  );
  paint(
    blob([
      [8, 14],
      [26, 10],
      [46, 18],
      [34, 26],
      [12, 24],
    ]),
    BEARD,
    { k: 0.25, lw: 2.2 },
  );
  // Mắt cười hiền, kính tròn gọng đồng.
  line(
    [
      [8, -8],
      [14, -13],
      [21, -8],
    ],
    3.6,
    '#3a2430',
  );
  g.strokeStyle = '#e8b468';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(15, -9, 13, 0, TAU);
  g.stroke();
  g.fillStyle = 'rgba(255,240,200,.18)';
  g.fill();
  line(
    [
      [2, -11],
      [-26, -14],
    ],
    2.6,
    '#e8b468',
  );
  paint(
    blob([
      [6, -30],
      [22, -31],
      [32, -25],
      [20, -24],
    ]),
    BEARD,
    { k: 0.2, lw: 2 },
  );
  // Mũ rộng vành, chóp mềm, dải khăn và lá cài.
  paint(
    blob([
      [-34, -34],
      [-38, -72],
      [-62, -104],
      [-36, -104],
      [0, -92],
      [24, -70],
      [32, -34],
    ]),
    FELT,
    { k: 0.7 },
  );
  paint(
    blob([
      [-86, -26],
      [-40, -44],
      [20, -46],
      [72, -34],
      [84, -22],
      [24, -26],
      [-40, -22],
    ]),
    FELT,
    { k: 0.45 },
  );
  line(
    [
      [-36, -46],
      [-4, -54],
      [29, -48],
    ],
    9,
    '#c8743a',
  );
  line(
    [
      [-35, -49],
      [-4, -57],
      [28, -51],
    ],
    2.4,
    '#ffd08a',
    0.8,
  );
  paint(
    leaf(8, -54, 36, 16, -1.1, 0.1),
    { fill: ['#d8ff9a', '#62ad4d'], rim: '#fff', line: '#27512d' },
    { lw: 2, k: 0.25 },
  );
  g.restore();
}

function pack(x, y, k = 1) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  paint(
    blob([
      [-62, -58],
      [-68, 30],
      [-40, 52],
      [6, 46],
      [10, -56],
      [-24, -74],
    ]),
    LEATHER,
    { k: 0.8 },
  );
  paint(
    blob([
      [-64, -52],
      [-60, -14],
      [-26, -2],
      [8, -14],
      [10, -54],
      [-24, -72],
    ]),
    { ...LEATHER, fill: ['#b07e50', '#7c5236'] },
    { k: 0.6 },
  );
  line(
    [
      [-28, -8],
      [-28, 16],
    ],
    7,
    '#e0b060',
  );
  paint(
    blob([
      [-72, -92],
      [-76, -70],
      [-20, -62],
      [22, -72],
      [18, -94],
      [-30, -100],
    ]),
    { fill: ['#7fb09a', '#3f7068'], shade: '#1f4448', rim: '#dff5dc', line: '#17343a' },
    { k: 0.5 },
  );
  for (const v of [-46, -6])
    line(
      [
        [v, -99],
        [v + 3, -80],
        [v, -64],
      ],
      5,
      '#4a3026',
    );
  g.restore();
}

/** Thầy An bước đi về bên phải, tay giơ gậy treo đèn. */
function anWalk() {
  pack(-52, -232);
  limb([-18, -92], [-30, -60], [-38, -22], 26, 20, {
    fill: ['#2b2740'],
    rim: '#8a7090',
    line: '#17152a',
  });
  boot(-40, 0);
  limb([16, -92], [34, -60], [30, -22], 26, 20, {
    fill: ['#33304c'],
    rim: '#8a7090',
    line: '#17152a',
  });
  boot(30, 0);
  paint(
    blob([
      [-38, -306],
      [-56, -230],
      [-66, -130],
      [-82, -52],
      [-34, -40],
      [4, -52],
      [46, -38],
      [66, -56],
      [52, -140],
      [46, -236],
      [34, -304],
      [0, -318],
    ]),
    COAT,
    {
      in: () => {
        for (const [a, b] of [
          [-26, -46],
          [14, 18],
        ])
          line(
            [
              [a, -210],
              [(a + b) / 2, -130],
              [b, -48],
            ],
            5,
            '#1a1a30',
            0.45,
          );
      },
    },
  );
  line(
    [
      [-46, -176],
      [0, -168],
      [50, -180],
    ],
    11,
    '#6b452e',
  );
  line(
    [
      [-46, -179],
      [0, -171],
      [50, -183],
    ],
    2.6,
    '#ffcf96',
    0.7,
  );
  line(
    [
      [34, -300],
      [8, -240],
      [-34, -190],
    ],
    9,
    '#6b452e',
  );
  // Gậy và đèn
  line(
    [
      [118, 6],
      [112, -150],
      [108, -330],
    ],
    11,
    '#4a3026',
  );
  line(
    [
      [115, 4],
      [109, -150],
      [105, -330],
    ],
    3,
    '#d0a070',
    0.7,
  );
  line(
    [
      [108, -326],
      [118, -350],
      [142, -344],
      [146, -322],
    ],
    8,
    '#4a3026',
  );
  g.save();
  g.translate(146, -322);
  g.scale(1.3, 1.3);
  lamp([0, 0], 1);
  g.restore();
  limb([14, -278], [54, -236], [106, -232], 32, 24, SLEEVE);
  paint(
    blob([
      [98, -246],
      [120, -244],
      [124, -226],
      [108, -216],
      [96, -224],
    ]),
    SKIN,
    { k: 0.3 },
  );
  anHead(8, -334, 0.04);
}

/** Thầy An quỳ một gối, một tay đưa ra, một tay cầm đèn. */
function anKneel() {
  pack(-70, -176);
  paint(
    blob([
      [-34, -240],
      [-62, -170],
      [-84, -80],
      [-116, -4],
      [-30, 0],
      [40, -6],
      [92, -8],
      [84, -74],
      [52, -112],
      [44, -190],
      [32, -244],
      [0, -254],
    ]),
    COAT_BACK,
    { k: 0.9 },
  );
  boot(66, 0);
  paint(
    blob([
      [-34, -242],
      [-56, -170],
      [-70, -86],
      [-60, -12],
      [-14, -6],
      [8, -58],
      [54, -72],
      [92, -46],
      [96, -92],
      [58, -124],
      [46, -190],
      [34, -240],
      [0, -254],
    ]),
    COAT,
    {
      in: () =>
        line(
          [
            [-14, -190],
            [-22, -110],
            [-30, -24],
          ],
          5,
          '#1a1a30',
          0.45,
        ),
    },
  );
  line(
    [
      [-46, -124],
      [2, -116],
      [50, -134],
    ],
    11,
    '#6b452e',
  );
  // Tay xa cầm đèn hạ thấp
  g.save();
  g.translate(150, -120);
  g.scale(1.35, 1.35);
  lamp([0, 0], 1);
  g.restore();
  limb([18, -212], [84, -182], [146, -128], 30, 22, SLEEVE);
  paint(
    blob([
      [138, -140],
      [158, -138],
      [162, -120],
      [146, -112],
      [134, -122],
    ]),
    SKIN,
    { k: 0.3 },
  );
  anHead(20, -268, 0.2);
}

/** Bơ: đom đóm cánh lá của thầy An. */
function bo(k = 1) {
  g.save();
  g.scale(k, k);
  glow(0, 0, 120, 'rgb(255,226,130)', 0.75);
  const WING = { fill: ['#ffffff', '#e4ffd8', '#a8e8b8'], rim: '#fff', line: '#4a8a68' };
  paint(leaf(-4, -6, 62, 30, -2.5, 0.12), WING, { k: 0.3, lw: 2.4 });
  paint(leaf(4, -6, 62, 30, -0.64, -0.12), WING, { k: 0.3, lw: 2.4 });
  paint(leaf(-3, 0, 38, 20, 2.7, 0.1), WING, { k: 0.25, lw: 2 });
  paint(leaf(3, 0, 38, 20, 0.44, -0.1), WING, { k: 0.25, lw: 2 });
  paint(
    blob([
      [-13, -16],
      [-15, 4],
      [-8, 26],
      [0, 34],
      [8, 26],
      [15, 4],
      [13, -16],
      [0, -26],
    ]),
    { fill: ['#6a5238', '#ffd25a', '#fff6c0'], rim: '#fffbe0', line: '#5a3a1c' },
    { k: 0.35, lw: 2.4 },
  );
  for (const s of [-1, 1]) {
    line(
      [
        [s * 5, -24],
        [s * 9, -38],
        [s * 17, -44],
      ],
      2.6,
      '#6a5238',
    );
    g.fillStyle = '#2a1c14';
    g.beginPath();
    g.ellipse(s * 6, -11, 3, 4.4, 0, 0, TAU);
    g.fill();
  }
  g.restore();
}

/** Bìa nhật ký rỗng ruột: da nâu, khóa đồng, vài mép giấy rách. */
function cover() {
  g.save();
  g.rotate(-0.16);
  const poly = (pts) => {
    const P = new Path2D();
    pts.forEach((q, i) => (i ? P.lineTo(...q) : P.moveTo(...q)));
    P.closePath();
    P.yy = [-60, 60];
    return P;
  };
  paint(
    poly([
      [-70, -46],
      [-76, 44],
      [-3, 54],
      [0, -42],
    ]),
    LEATHER,
    { k: 0.5 },
  );
  paint(
    poly([
      [0, -42],
      [-3, 54],
      [76, 38],
      [66, -56],
    ]),
    { ...LEATHER, fill: ['#c08a58', '#7c5236'] },
    { k: 0.5 },
  );
  for (const q of [
    [
      [-62, -38],
      [-67, 36],
      [-12, 44],
    ],
    [
      [60, -47],
      [68, 31],
      [12, 43],
    ],
  ]) {
    g.strokeStyle = '#f0c070';
    g.lineWidth = 2.6;
    g.globalAlpha = 0.75;
    g.beginPath();
    q.forEach((z, i) => (i ? g.lineTo(...z) : g.moveTo(...z)));
    g.stroke();
    g.globalAlpha = 1;
  }
  paint(
    leaf(36, 14, 34, 20, -1.3, 0.1),
    { fill: ['#ffe2a0', '#d89a48'], rim: '#fff', line: '#6a4424' },
    { k: 0.25, lw: 2 },
  );
  const TORN = { fill: ['#fff3d2', '#e2cb98'], rim: '#fff', line: '#7a5a38' };
  paint(
    blob([
      [-1, -36],
      [4, 40],
      [17, 34],
      [10, 18],
      [20, 4],
      [11, -12],
      [18, -32],
    ]),
    TORN,
    { k: 0.3, lw: 2.2 },
  );
  paint(
    blob([
      [-3, -36],
      [-1, 40],
      [-13, 36],
      [-7, 14],
      [-15, -4],
      [-8, -22],
    ]),
    TORN,
    { k: 0.3, lw: 2.2 },
  );
  g.restore();
}

/** Lam trong tranh: tư thế có sẵn, bỏ kiếm khi chưa lên đường. */
function lamPose(name, u, change = {}) {
  fox({ ...POSES[name](u), ...change });
}

const CAST = {
  an_walk: anWalk,
  an_kneel: anKneel,
  bo: () => bo(1),
  cover,
  lam_sleep: () => lamPose('rest', 0.2),
  lam_sit: () => lamPose('sit', 0.1, { head: -0.06 }),
  lam_wonder: () => lamPose('wonder', 0.5, { sw: null, hF: [54, -128], hB: [-30, -112] }),
  lam_ready: () => lamPose('cast', 0.62, { mood: 'calm', lookY: -3 }),
  wisp_sleep: () => wisp('sleep', 0.2),
};
function renderCast(ctx, name, s) {
  g = ctx;
  BS = s / 0.8;
  CAST[name]();
}
Object.assign(globalThis, { CAST, renderCast });
