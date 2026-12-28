// Mã hóa PNG và sinh quả cầu thử ánh sáng (`?scene=lighting_spike`). Ảnh thật của game: make_forest_art.py. Chỉ dùng Node thuần.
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

const SPRITE_DIR = 'assets/sprites';

/** Sinh mọi ảnh placeholder. Trả Map: đường dẫn trong `public/` → byte PNG. Tất định (NFR4). */
export function generateAll() {
  const out = new Map();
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
