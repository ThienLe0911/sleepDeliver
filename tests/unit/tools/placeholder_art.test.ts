import { createHash } from 'node:crypto';
import { statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import manifestJson from '../../../data/visuals/sprite_manifest.json';
import { loadSpriteManifest } from '../../../src/data_types/sprite_manifest';
import { generateAll } from '../../../tools/make_placeholder_art.mjs';

const MAX_BYTES = 320 * 1024;
const sha = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex');

describe('F2A-TC-08 công cụ placeholder', () => {
  const a = generateAll();
  const b = generateAll();
  it('tất định: hai lần sinh cùng byte', () => {
    expect([...a.keys()].sort()).toEqual([...b.keys()].sort());
    for (const [k, v] of a) expect(sha(v)).toBe(sha(b.get(k)!));
  });
  it('mọi ảnh trong danh mục có trên đĩa và nằm trong ngân sách từng file (F22)', () => {
    for (const s of Object.values(loadSpriteManifest(manifestJson).sprites)) {
      for (const p of [s.albedo, s.normal]) {
        if (p === undefined) continue;
        const size = statSync(`public/${p}`).size;
        expect(size, p).toBeGreaterThan(0);
        expect(size, p).toBeLessThanOrEqual(MAX_BYTES);
      }
    }
  });
});
