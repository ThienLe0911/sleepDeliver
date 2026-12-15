import { describe, expect, it } from 'vitest';
import { parseCsv } from '../../../src/core/i18n/text';

describe('parseCsv', () => {
  it('đọc key và cột vi', () => {
    const m = parseCsv('keys,vi\nui.boot.title,Người Đưa Thư\n');
    expect(m.get('ui.boot.title')).toBe('Người Đưa Thư');
  });
  it('giữ dấu phẩy trong ngoặc kép', () => {
    expect(parseCsv('keys,vi\na,"x, y"\n').get('a')).toBe('x, y');
  });
});
