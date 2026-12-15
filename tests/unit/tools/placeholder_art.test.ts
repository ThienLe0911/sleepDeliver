import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import manifestJson from '../../../data/visuals/sprite_manifest.json';
import { generateAll } from '../../../tools/make_placeholder_art.mjs';

const MAX_BYTES = 100 * 1024;
const sha = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex');

describe('F2A-TC-08 công cụ placeholder', () => {
  const a = generateAll();
  const b = generateAll();
  it('tất định: hai lần sinh cùng byte', () => {
    expect([...a.keys()].sort()).toEqual([...b.keys()].sort());
    for (const [k, v] of a) expect(sha(v)).toBe(sha(b.get(k)!));
  });
  it('sinh đủ mọi file trong danh mục, mỗi file ≤ 100 KB', () => {
    const sprites = (
      manifestJson as { sprites: Record<string, { albedo: string; normal?: string }> }
    ).sprites;
    for (const s of Object.values(sprites)) {
      for (const p of [s.albedo, s.normal]) {
        if (p === undefined) continue;
        const bytes = a.get(p);
        expect(bytes, p).toBeDefined();
        expect(bytes!.length, p).toBeLessThanOrEqual(MAX_BYTES);
      }
    }
  });
});
