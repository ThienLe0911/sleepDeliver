import csv from '../../../localization/text.csv?raw';

const KEY_COLUMN = 0;
const VALUE_COLUMN = 1;
const HEADER_ROWS = 1;

function splitRow(row: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let quoted = false;
  for (const ch of row) {
    if (ch === '"') quoted = !quoted;
    else if (ch === ',' && !quoted) {
      cells.push(cur);
      cur = '';
    } else cur += ch;
  }
  cells.push(cur);
  return cells;
}

export function parseCsv(source: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const row of source.split(/\r?\n/).slice(HEADER_ROWS)) {
    if (row.trim() === '') continue;
    const cells = splitRow(row);
    out.set(cells[KEY_COLUMN] ?? '', cells[VALUE_COLUMN] ?? '');
  }
  return out;
}

const table = parseCsv(csv);

/** Văn bản người chơi thấy luôn đi qua key (AGENTS.md). Thiếu key thì trả lại chính key. */
export function t(key: string): string {
  return table.get(key) ?? key;
}

/** Key có trong `text.csv` không (ContentDB kiểm thiếu key, F8 FR9). */
export function hasKey(key: string): boolean {
  return table.has(key);
}
