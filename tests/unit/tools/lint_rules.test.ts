import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();
const run = async (code: string, filePath: string) => {
  const [r] = await eslint.lintText(code, { filePath });
  return r!.messages.filter((m) => m.severity === 2);
};

describe('F0W-TC-09 luật lint dự án', () => {
  it('số thô trong src/player bị bắt', async () => {
    const m = await run('export const speed = 380 * 2;\n', 'src/player/x.ts');
    expect(m.some((x) => x.ruleId === 'no-magic-numbers')).toBe(true);
  });
  it('hằng đặt tên (const) được ở mọi thư mục, kể cả src/core', async () => {
    expect(await run('export const w = 1920;\n', 'src/core/x.ts')).toEqual([]);
  });
  it('0, 1, -1 trong gameplay được', async () => {
    expect(await run('export const a = [0, 1, -1].length;\n', 'src/combat/x.ts')).toEqual([]);
  });
  it('đọc phím trực tiếp ngoài src/core/input bị bắt', async () => {
    const a = await run("export const k = 'KeyA';\n", 'src/player/x.ts');
    const b = await run('export const f = (e: KeyboardEvent) => e;\n', 'src/scenes/x.ts');
    const c = await run(
      'export const g = (s: {addKey(k: string): void}) => s.addKey("x");\n',
      'src/scenes/x.ts',
    );
    for (const m of [a, b, c])
      expect(m.some((x) => x.ruleId === 'no-restricted-syntax')).toBe(true);
  });
  it('src/core/input được đọc phím', async () => {
    expect(await run('export const f = (e: KeyboardEvent) => e;\n', 'src/core/input/x.ts')).toEqual(
      [],
    );
  });
});

const F11_DIRS = ['camera', 'companion', 'world', 'zones', 'audio'];

describe('F11 luật no-magic-numbers mở rộng', () => {
  it.each(F11_DIRS)('F11-TC-01 số thô bị bắt ở src/%s', async (d) => {
    const m = await run('export const speed = 380 * 2;\n', `src/${d}/x.ts`);
    expect(m.some((x) => x.ruleId === 'no-magic-numbers')).toBe(true);
  });
  it.each(F11_DIRS)('F11-TC-02 0, 1, -1 được ở src/%s', async (d) => {
    expect(await run('export const a = [0, 1, -1].length;\n', `src/${d}/x.ts`)).toEqual([]);
  });
  it('F11-TC-04 năm thư mục hiện có không vi phạm', async () => {
    const results = await eslint.lintFiles(F11_DIRS.map((d) => `src/${d}/**/*.ts`));
    const errors = results.flatMap((r) => r.messages.filter((m) => m.severity === 2));
    expect(errors).toEqual([]);
  });
});

const F18_DIRS = ['core', 'hud', 'autoload', 'scenes', 'data_types'];
const GAMEPLAY_DIRS = [
  'player',
  'combat',
  'enemies',
  'bosses',
  'visuals',
  'camera',
  'companion',
  'world',
  'zones',
  'audio',
];
const DEV_SCENES = ['lighting_spike_scene', 'postfx_spike_scene', 'postfx_test_scene'];
const magic = (m: { ruleId: string | null }[]) => m.some((x) => x.ruleId === 'no-magic-numbers');

describe('F18 luật no-magic-numbers cho phần còn lại', () => {
  it.each(F18_DIRS)('F18-TC-01 số lạ bị bắt ở src/%s', async (d) => {
    expect(magic(await run('export const w = 1920 * 3;\n', `src/${d}/x.ts`))).toBe(true);
    expect(magic(await run('export const w = 24 + 3;\n', `src/${d}/x.ts`))).toBe(true);
  });
  it('F18-TC-01 số lạ bị bắt ở src/main.ts', async () => {
    expect(magic(await run('export const w = 1920 * 3;\n', 'src/main.ts'))).toBe(true);
  });
  it.each([...F18_DIRS, 'main.ts'])('F18-TC-02 0,5, 2, 0, 1, -1 được ở src/%s', async (d) => {
    const path = d === 'main.ts' ? 'src/main.ts' : `src/${d}/x.ts`;
    const code = 'export const a = [0, 1, -1, 2, 0.5].length * 2 + 0.5;\n';
    expect(magic(await run(code, path))).toBe(false);
  });
  it.each(GAMEPLAY_DIRS)(
    'F18-TC-03 2 và 0,5 vẫn bị bắt ở src/%s (gameplay không nới)',
    async (d) => {
      expect(magic(await run('export const a = 3 * 2;\n', `src/${d}/x.ts`))).toBe(true);
      expect(magic(await run('export const a = 3 * 0.5;\n', `src/${d}/x.ts`))).toBe(true);
    },
  );
  it.each(DEV_SCENES)('F18-TC-04 cảnh dev %s không bị luật bắt', async (n) => {
    expect(magic(await run('export const w = 1920 * 3;\n', `src/scenes/${n}.ts`))).toBe(false);
  });
  it('F18-TC-04 file khác trong src/scenes bị bắt', async () => {
    expect(magic(await run('export const w = 1920 * 3;\n', 'src/scenes/main_scene.ts'))).toBe(true);
  });
  it('F18-TC-05 toàn bộ file mới được phủ không còn lỗi', async () => {
    const patterns = [...F18_DIRS.map((d) => `src/${d}/**/*.ts`), 'src/main.ts'];
    const results = await eslint.lintFiles(patterns);
    const errors = results.flatMap((r) =>
      r.messages.filter((m) => m.severity === 2).map((m) => `${r.filePath}:${m.line} ${m.ruleId}`),
    );
    expect(errors).toEqual([]);
  });
});

describe('F18-TC-06 hằng đặt tên giữ giá trị cũ', () => {
  it('train_set_data: số toa hợp lệ vẫn là 3 hoặc 4', async () => {
    const { MIN_CAR_COUNT, MAX_CAR_COUNT } = await import('../../../src/data_types/train_set_data');
    expect([MIN_CAR_COUNT, MAX_CAR_COUNT]).toEqual([3, 4]);
  });
});
