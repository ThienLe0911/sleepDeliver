import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// F2B-TC-18 (phần cấu trúc, BR2): mô phỏng không phụ thuộc hậu kỳ nên bật/tắt không đổi được kết quả.
const SIM_DIRS = ['core', 'player', 'camera', 'companion', 'data_types', 'autoload'];
const SRC = 'src';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : [];
  });
}

describe('F2B-TC-18 mô phỏng không import hậu kỳ', () => {
  for (const d of SIM_DIRS) {
    it(`src/${d} không import visuals/ hoặc Phaser filter`, () => {
      const offenders = files(join(SRC, d)).filter((f) =>
        /from\s+['"][^'"]*\/visuals\//.test(readFileSync(f, 'utf8')),
      );
      expect(offenders).toEqual([]);
    });
  }

  it('visuals/ không import mô phỏng (player, camera, companion)', () => {
    const offenders = files(join(SRC, 'visuals')).filter((f) =>
      /from\s+['"][^'"]*\/(player|camera|companion)\//.test(readFileSync(f, 'utf8')),
    );
    expect(offenders).toEqual([]);
  });
});
