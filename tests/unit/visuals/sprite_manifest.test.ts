import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import manifestJson from '../../../data/visuals/sprite_manifest.json';
import {
  loadSpriteManifest,
  validateSpriteManifestFiles,
  type ImageProbe,
} from '../../../src/data_types/sprite_manifest';

const PUBLIC_DIR = join(__dirname, '../../../public');
/** Đọc cỡ ảnh từ phần đầu file: PNG, hoặc WebP (`VP8X`, `VP8 `, `VP8L`). */
const probeDisk: ImageProbe = (path) => {
  const file = join(PUBLIC_DIR, path);
  if (!existsSync(file)) return null;
  const buf = readFileSync(file);
  if (buf.toString('ascii', 1, 4) === 'PNG') {
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  }
  const kind = buf.toString('ascii', 12, 16);
  if (kind === 'VP8X') return { w: buf.readUIntLE(24, 3) + 1, h: buf.readUIntLE(27, 3) + 1 };
  if (kind === 'VP8 ') {
    return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  }
  const bits = buf.readUInt32LE(21);
  return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
};

const manifest = loadSpriteManifest(manifestJson);

describe('F2A-TC-07 danh mục thật có đủ cặp albedo + normal', () => {
  it('mọi file có trên đĩa, cặp cùng tỉ lệ khung (normal được phép nhỏ hơn, ADR 012)', () => {
    expect(validateSpriteManifestFiles(manifest, probeDisk)).toEqual([]);
  });
  it('sprite có ánh sáng đều khai báo normal; sprite không sáng thì không', () => {
    for (const [id, s] of Object.entries(manifest.sprites)) {
      expect(s.lit ? s.normal !== undefined : s.normal === undefined, id).toBe(true);
    }
    expect(Object.values(manifest.sprites).some((s) => s.lit)).toBe(true);
    expect(Object.values(manifest.sprites).some((s) => !s.lit)).toBe(true);
  });
});

describe('F2A-TC-08 thiếu file báo đúng id và file', () => {
  it('thiếu normal', () => {
    const probe: ImageProbe = (p) => (/_normal\.\w+$/.test(p) ? null : probeDisk(p));
    const errors = validateSpriteManifestFiles(manifest, probe);
    const litId = Object.entries(manifest.sprites).find(([, s]) => s.lit)![0];
    const normal = manifest.sprites[litId]!.normal!;
    expect(errors.some((e) => e.includes(litId) && e.includes(normal))).toBe(true);
  });
  it('khác tỉ lệ khung', () => {
    const litId = Object.entries(manifest.sprites).find(([, s]) => s.lit)![0];
    const normal = manifest.sprites[litId]!.normal!;
    const probe: ImageProbe = (p) => (p === normal ? { w: 1, h: 99 } : probeDisk(p));
    expect(validateSpriteManifestFiles(manifest, probe).some((e) => e.includes(litId))).toBe(true);
  });
  it('lit mà thiếu trường normal trong JSON thì nạp báo lỗi', () => {
    expect(() => loadSpriteManifest({ sprites: { x: { albedo: 'a.png', lit: true } } })).toThrow(
      /x.*normal/,
    );
  });
});
