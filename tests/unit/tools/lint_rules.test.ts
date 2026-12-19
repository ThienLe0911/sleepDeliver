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
  it('số thô ngoài thư mục gameplay thì được', async () => {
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
  it.each(['core', 'hud', 'scenes', 'autoload'])(
    'F11-TC-03 src/%s vẫn không bị bắt số thô',
    async (d) => {
      expect(await run('export const w = 1920;\n', `src/${d}/x.ts`)).toEqual([]);
    },
  );
  it('F11-TC-04 năm thư mục hiện có không vi phạm', async () => {
    const results = await eslint.lintFiles(F11_DIRS.map((d) => `src/${d}/**/*.ts`));
    const errors = results.flatMap((r) => r.messages.filter((m) => m.severity === 2));
    expect(errors).toEqual([]);
  });
});
