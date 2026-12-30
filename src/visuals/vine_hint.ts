/** Chữ nhắc cạnh nụ hoa đu dây (F36 FR6): khóa trong text.csv, `{key}` thay bằng tên phím. */
export function vineHintKey(owned: boolean, touch: boolean): string {
  if (!owned) return 'ui.hint.swing_locked';
  return touch ? 'ui.hint.swing_touch' : 'ui.hint.swing';
}
