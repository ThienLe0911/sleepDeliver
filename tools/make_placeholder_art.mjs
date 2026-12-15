// Sinh ảnh placeholder tất định theo cặp albedo + normal (ADR 003). Chỉ dùng Node thuần.
// Dùng: node tools/make_placeholder_art.mjs [thư_mục_đích]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Buffer } from 'node:buffer';
import process from 'node:process';
import { deflateSync } from 'node:zlib';

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** Mã hóa ảnh RGBA 8 bit (không interlace). `rgba` là Uint8Array w*h*4. */
export function encodePng(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // độ sâu bit
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0; // filter None
    Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Quả cầu nổi trên nền phẳng: albedo xám ấm có ô nhẹ, normal theo mặt cầu. */
export function sphereSprite(size) {
  const albedo = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(size * size * 4);
  const c = (size - 1) / 2;
  const r = size * 0.42;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const dx = (x - c) / r;
      const dy = (y - c) / r;
      const d2 = dx * dx + dy * dy;
      const checker = ((x >> 4) + (y >> 4)) & 1 ? 0 : 14;
      const base = 190 + checker;
      albedo[i] = base;
      albedo[i + 1] = base - 8;
      albedo[i + 2] = base - 20;
      albedo[i + 3] = 255;
      if (d2 < 1) {
        const nz = Math.sqrt(1 - d2);
        normal[i] = Math.round((dx * 0.5 + 0.5) * 255);
        normal[i + 1] = Math.round((dy * 0.5 + 0.5) * 255);
        normal[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      } else {
        normal[i] = 128;
        normal[i + 1] = 128;
        normal[i + 2] = 255;
      }
      normal[i + 3] = 255;
    }
  }
  return { albedo, normal };
}

// ---- Vẽ điểm ảnh -------------------------------------------------------------------------------

function makeImage(w, h) {
  return { w, h, data: new Uint8Array(w * h * 4) };
}

function setPx(img, x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h) return;
  const i = (y * img.w + x) * 4;
  img.data[i] = r;
  img.data[i + 1] = g;
  img.data[i + 2] = b;
  img.data[i + 3] = a;
}

function fillRect(img, x0, y0, w, h, r, g, b, a = 255) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) setPx(img, x, y, r, g, b, a);
}

function flatNormal(img) {
  fillRect(img, 0, 0, img.w, img.h, 128, 128, 255);
}

/** Pháp tuyến đơn vị (nx, ny, nz) → màu RGB của normal map. */
function setNormal(img, x, y, nx, ny, nz) {
  const len = Math.hypot(nx, ny, nz) || 1;
  const e = (v) => Math.round(((v / len) * 0.5 + 0.5) * 255);
  setPx(img, x, y, e(nx), e(ny), e(nz));
}

/** Bộ sinh số ngẫu nhiên tất định (LCG). */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const toPng = (img) => encodePng(img.w, img.h, img.data);
const BAND = 8; // lượng tử hóa màu để PNG nhỏ

// ---- Nền (không nhận ánh sáng, chỉ albedo) -------------------------------------------------------

function bgSky() {
  const img = makeImage(512, 256);
  for (let y = 0; y < img.h; y++) {
    const t = Math.floor((y / img.h) * 24) / 24;
    setRowColor(img, y, 24 + 22 * t, 32 + 30 * t, 44 + 34 * t);
  }
  return img;
}

function setRowColor(img, y, r, g, b) {
  fillRect(img, 0, y, img.w, 1, Math.round(r), Math.round(g), Math.round(b));
}

function silhouettes(img, seed, minH, maxH, minW, maxW, color, windowColor) {
  const rand = rng(seed);
  let x = 0;
  while (x < img.w) {
    const w = Math.floor(minW + rand() * (maxW - minW));
    const h = Math.floor(minH + rand() * (maxH - minH));
    fillRect(img, x, img.h - h, w, h, ...color);
    if (windowColor) {
      for (let wy = img.h - h + 12; wy < img.h - 8; wy += 24) {
        for (let wx = x + 8; wx < x + w - 8; wx += 20) {
          if (rand() < 0.3) fillRect(img, wx, wy, 8, 12, ...windowColor);
        }
      }
    }
    x += w + Math.floor(rand() * 12);
  }
}

function bgCity() {
  const img = makeImage(1024, 256);
  silhouettes(img, 11, 60, 220, 40, 110, [38, 48, 62], [120, 130, 100]);
  return img;
}

function bgTrain() {
  const img = makeImage(1024, 128);
  for (let x = 0; x < img.w; x += 256) {
    fillRect(img, x + 4, 24, 248, 84, 52, 62, 76);
    fillRect(img, x + 4, 100, 248, 8, 30, 36, 46);
    for (let wx = x + 20; wx < x + 240; wx += 48) fillRect(img, wx, 40, 32, 32, 150, 140, 96);
  }
  return img;
}

function bgRoof() {
  const img = makeImage(1024, 256);
  fillRect(img, 0, 0, img.w, 28, 46, 54, 66);
  for (let x = 0; x < img.w; x += 128) {
    for (let k = 0; k < 28; k++) fillRect(img, x + k, 28 + k, 8, 1, 46, 54, 66);
    fillRect(img, x, 0, 12, 200, 40, 48, 60);
  }
  return img;
}

function bgPillars() {
  const img = makeImage(1024, 384);
  for (let x = 64; x < img.w; x += 256) {
    fillRect(img, x, 0, 40, 384, 58, 66, 78);
    fillRect(img, x + 6, 0, 4, 384, 74, 82, 94);
    fillRect(img, x + 56, 120, 120, 56, 70, 74, 60); // bảng giờ tàu
    fillRect(img, x + 64, 128, 104, 40, 120, 124, 90);
  }
  return img;
}

function fgWires() {
  const img = makeImage(1024, 256);
  for (let k = 0; k < 3; k++) {
    const y0 = 40 + k * 56;
    for (let x = 0; x < img.w; x++) {
      const sag = Math.round(24 * Math.sin((x / 512) * Math.PI) ** 2);
      fillRect(img, x, y0 + sag, 1, 3, 18, 20, 26);
    }
  }
  return img;
}

// ---- Sprite nhận ánh sáng (albedo + normal) -----------------------------------------------------

function litTile(w, h, shade, bevel) {
  const albedo = makeImage(w, h);
  const normal = makeImage(w, h);
  flatNormal(normal);
  const rand = rng(w * 31 + h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = Math.floor(rand() * 3) * 4;
      const v = Math.floor((shade + n) / BAND) * BAND;
      setPx(albedo, x, y, v, v + 4, v + 12);
      if (y < bevel) setNormal(normal, x, y, 0, -(bevel - y) / bevel, 1); // mép trên hướng lên
    }
  }
  return { albedo, normal };
}

function wallTile() {
  const w = 128;
  const h = 128;
  const albedo = makeImage(w, h);
  const normal = makeImage(w, h);
  flatNormal(normal);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const row = Math.floor(y / 32);
      const xx = (x + (row % 2) * 32) % 64;
      const yy = y % 32;
      const mortar = xx < 3 || yy < 3;
      const v = mortar ? 70 : 112;
      setPx(albedo, x, y, v, v + 4, v + 10);
      if (!mortar) {
        const nx = xx < 7 ? -0.6 : xx > 59 ? 0.6 : 0;
        const ny = yy < 7 ? -0.6 : yy > 27 ? 0.6 : 0;
        if (nx !== 0 || ny !== 0) setNormal(normal, x, y, nx, ny, 1);
      }
    }
  }
  return { albedo, normal };
}

function lampPost() {
  const w = 64;
  const h = 256;
  const albedo = makeImage(w, h);
  const normal = makeImage(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const head = y < 40 && x > 8 && x < 56;
      const pole = y >= 40 && x > 24 && x < 40;
      if (!head && !pole) {
        setPx(albedo, x, y, 0, 0, 0, 0);
        setPx(normal, x, y, 128, 128, 255, 0);
        continue;
      }
      const cx = head ? 32 : 32;
      const half = head ? 24 : 8;
      const nx = (x - cx) / half;
      const v = head ? 168 : 76;
      setPx(albedo, x, y, v, v + 6, v + 14);
      setNormal(normal, x, y, nx, 0, Math.sqrt(Math.max(0.05, 1 - nx * nx)));
    }
  }
  return { albedo, normal };
}

const BG_DIR = 'assets/backgrounds/rain_station';
const SPRITE_DIR = 'assets/sprites';

/** Sinh mọi ảnh placeholder. Trả Map: đường dẫn trong `public/` → byte PNG. Tất định (NFR4). */
export function generateAll() {
  const out = new Map();
  for (const [id, make] of [
    ['bg_sky', bgSky],
    ['bg_city', bgCity],
    ['bg_train', bgTrain],
    ['bg_roof', bgRoof],
    ['bg_pillars', bgPillars],
    ['fg_wires', fgWires],
  ]) {
    out.set(`${BG_DIR}/${id}_albedo.png`, toPng(make()));
  }
  const lit = {
    ground_tile: litTile(128, 128, 96, 8),
    platform_tile: litTile(128, 32, 120, 6),
    wall_tile: wallTile(),
    lamp_post: lampPost(),
  };
  for (const [id, pair] of Object.entries(lit)) {
    out.set(`${SPRITE_DIR}/${id}_albedo.png`, toPng(pair.albedo));
    out.set(`${SPRITE_DIR}/${id}_normal.png`, toPng(pair.normal));
  }
  // Quả cầu của spike T1 (không nằm trong danh mục).
  const sphere = sphereSprite(128);
  out.set(`${SPRITE_DIR}/spike_sphere_albedo.png`, encodePng(128, 128, sphere.albedo));
  out.set(`${SPRITE_DIR}/spike_sphere_normal.png`, encodePng(128, 128, sphere.normal));
  return out;
}

const outRoot = process.argv[2] ?? 'public';
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  for (const [path, bytes] of generateAll()) {
    const file = join(outRoot, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, bytes);
  }
}
