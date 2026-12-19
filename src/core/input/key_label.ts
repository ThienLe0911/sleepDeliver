const ARROWS: Record<string, string> = {
  ArrowLeft: '←',
  ArrowUp: '↑',
  ArrowRight: '→',
  ArrowDown: '↓',
};
const LETTER_PREFIX = 'Key';
const DIGIT_PREFIX = 'Digit';
const NUMPAD_PREFIX = 'Numpad';

/** Tên ngắn của mã phím để hiện trong menu (F13 FR7). */
export function keyLabel(code: string): string {
  const arrow = ARROWS[code];
  if (arrow !== undefined) return arrow;
  if (code.startsWith(LETTER_PREFIX) && code.length === LETTER_PREFIX.length + 1) {
    return code.slice(LETTER_PREFIX.length);
  }
  if (code.startsWith(DIGIT_PREFIX)) return code.slice(DIGIT_PREFIX.length);
  if (code.startsWith(NUMPAD_PREFIX)) return `Num ${code.slice(NUMPAD_PREFIX.length)}`;
  return code;
}
