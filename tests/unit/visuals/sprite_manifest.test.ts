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
const PNG_WIDTH_OFFSET = 16;
const PNG_HEIGHT_OFFSET = 20;

const probeDisk: ImageProbe = (path) => {
  const file = join(PUBLIC_DIR, path);
  if (!existsSync(file)) return null;
  const buf = readFileSync(file);
  return { w: buf.readUInt32BE(PNG_WIDTH_OFFSET), h: buf.readUInt32BE(PNG_HEIGHT_OFFSET) };
};

const manifest = loadSpriteManifest(manifestJson);

describe('F2A-TC-07 danh mục thật có đủ cặp albedo + normal', () => {
  it('mọi file có trên đĩa, cặp cùng kích thước', () => {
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
    const probe: ImageProbe = (p) => (p.endsWith('_normal.png') ? null : probeDisk(p));
    const errors = validateSpriteManifestFiles(manifest, probe);
    const litId = Object.entries(manifest.sprites).find(([, s]) => s.lit)![0];
    const normal = manifest.sprites[litId]!.normal!;
    expect(errors.some((e) => e.includes(litId) && e.includes(normal))).toBe(true);
  });
  it('khác kích thước', () => {
    const litId = Object.entries(manifest.sprites).find(([, s]) => s.lit)![0];
    const normal = manifest.sprites[litId]!.normal!;
    const probe: ImageProbe = (p) => (p === normal ? { w: 1, h: 1 } : probeDisk(p));
    expect(validateSpriteManifestFiles(manifest, probe).some((e) => e.includes(litId))).toBe(true);
  });
  it('lit mà thiếu trường normal trong JSON thì nạp báo lỗi', () => {
    expect(() => loadSpriteManifest({ sprites: { x: { albedo: 'a.png', lit: true } } })).toThrow(
      /x.*normal/,
    );
  });
});
