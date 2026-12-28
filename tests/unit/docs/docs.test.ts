import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const DOCS = [
  'README.md',
  'docs/player_guide.md',
  'docs/dev_guide.md',
  'docs/status_slice.md',
  'docs/playtest_checklist.md',
];
const read = (p: string): string => readFileSync(join(ROOT, p), 'utf8');
const exists = (p: string): boolean => existsSync(join(ROOT, p));

describe('Tài liệu slice (F19)', () => {
  it.each(DOCS)('F19-TC-01 %s tồn tại và không rỗng', (p) => {
    expect(exists(p), p).toBe(true);
    expect(read(p).length, p).toBeGreaterThan(500);
  });

  it.each(DOCS)('F19-TC-01 liên kết tương đối trong %s trỏ tới tệp có thật', (p) => {
    if (!exists(p)) return expect(exists(p)).toBe(true);
    const links = [...read(p).matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]!);
    const bad = links
      .filter((l) => !/^(https?:|mailto:|#)/.test(l))
      .map((l) => l.split('#')[0]!)
      .filter((l) => l !== '' && !exists(join(dirname(p), l)));
    expect(bad).toEqual([]);
  });

  it.each(DOCS)('F19-TC-02 đường dẫn trong dấu huyền ở %s tồn tại', (p) => {
    if (!exists(p)) return expect(exists(p)).toBe(true);
    const paths = [
      ...read(p).matchAll(/`((?:src|data|tests|docs|tools|localization|\.github)\/[A-Za-z0-9_\-./]+)`/g),
    ].map((m) => m[1]!);
    const bad = paths.filter((x) => !exists(x));
    expect(bad).toEqual([]);
  });
});

describe('Số liệu slice khớp dữ liệu (F19-TC-03)', () => {
  it('status_slice.md ghi đúng số phòng, thư, ghế đá, loại quái, boss', () => {
    expect(exists('docs/status_slice.md')).toBe(true);
    const text = read('docs/status_slice.md');
    const m = /<!-- slice-facts: ([^>]+) -->/.exec(text);
    expect(m, 'thiếu dòng slice-facts').not.toBeNull();
    const stated = Object.fromEntries(
      m![1]!.trim().split(/\s+/).map((kv) => {
        const [k, v] = kv.split('=');
        return [k, Number(v)];
      }),
    );
    const world = JSON.parse(read('data/world/world_map.json')) as { rooms: { file: string }[] };
    const rooms = world.rooms.map(
      (r) =>
        JSON.parse(read(`data/rooms/${r.file}`)) as {
          benches: unknown[];
          letters: unknown[];
          enemies: { kind: string }[];
          boss?: unknown;
        },
    );
    const actual = {
      rooms: rooms.length,
      letters: rooms.reduce((n, r) => n + r.letters.length, 0),
      benches: rooms.reduce((n, r) => n + r.benches.length, 0),
      enemyKinds: new Set(rooms.flatMap((r) => r.enemies.map((e) => e.kind))).size,
      bosses: rooms.filter((r) => r.boss).length,
    };
    expect(stated).toEqual(actual);
  });
});

describe('Checklist chơi thử gộp mọi ca kiểm tay (F19-TC-04)', () => {
  it('mọi TC-30 còn chờ trong validation có mặt trong playtest_checklist.md', () => {
    expect(exists('docs/playtest_checklist.md')).toBe(true);
    const checklist = read('docs/playtest_checklist.md');
    const pending: string[] = [];
    const walk = (dir: string): string[] =>
      readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) =>
        e.isDirectory()
          ? walk(`${dir}/${e.name}`)
          : e.name === 'validation.md'
            ? [`${dir}/${e.name}`]
            : [],
      );
    for (const v of walk('docs/features')) {
      for (const line of read(v).split('\n')) {
        const m = /^\|\s*(F[0-9A-Z]+-TC-30)\b/.exec(line);
        if (!m) continue;
        if (m[1] === 'F19-TC-30') continue; // chính danh sách chơi thử
        if (/✅|Tự động/.test(line)) continue;
        if (/⏳|Kiểm tay/.test(line)) pending.push(m[1]!);
      }
    }
    expect(pending.length).toBeGreaterThan(0);
    const missing = [...new Set(pending)].filter((c) => !checklist.includes(c));
    expect(missing).toEqual([]);
  });
});

describe('architecture.md cập nhật (F19-TC-05)', () => {
  it('có ghi chú đầu file và mục hiện trạng cài đặt web', () => {
    const a = read('docs/architecture/architecture.md');
    expect(a).toContain('docs/dev_guide.md');
    expect(a).toContain('Hiện trạng cài đặt web');
  });
});
