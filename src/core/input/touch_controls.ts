import type { Action } from '../../data_types/input_map';
import { t } from '../i18n/text';
import type { ActionInput } from './actions';

interface TouchButton {
  id: string;
  label: string;
  action: Action;
}

const BUTTONS: TouchButton[] = [
  { id: 'left', label: '◀', action: 'move_left' },
  { id: 'right', label: '▶', action: 'move_right' },
  { id: 'jump', label: '▲', action: 'jump' },
  { id: 'attack', label: '✦', action: 'attack' },
  { id: 'guard', label: '⛨', action: 'guard' },
  { id: 'lantern', label: '❂', action: 'lantern' },
  { id: 'interact', label: '✋', action: 'interact' },
];

/** Máy cảm ứng chính (điện thoại, máy tính bảng) hoặc ép bằng ?touch=1. */
export function wantsTouchControls(win: Window = window): boolean {
  return win.matchMedia('(pointer: coarse)').matches || win.location.search.includes('touch=1');
}

/** Dựng nút cảm ứng, nối vào ActionInput. Trả hàm gỡ. Hỗ trợ nhiều ngón cùng lúc. */
export function attachTouchControls(input: ActionInput, doc: Document = document): () => void {
  const root = doc.createElement('div');
  root.id = 'touch-controls';
  const hint = doc.createElement('div');
  hint.id = 'rotate-hint';
  hint.textContent = t('ui.touch.rotate');
  root.appendChild(hint);

  const cleanups: (() => void)[] = [];
  for (const b of BUTTONS) {
    const el = doc.createElement('button');
    el.className = `touch-btn touch-${b.id}`;
    el.dataset['action'] = b.action;
    el.textContent = b.label;
    el.setAttribute('aria-label', b.action);
    const down = (e: PointerEvent): void => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      input.setTouch(b.action, true);
      el.classList.add('pressed');
    };
    const up = (e: PointerEvent): void => {
      e.preventDefault();
      input.setTouch(b.action, false);
      el.classList.remove('pressed');
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    root.appendChild(el);
    cleanups.push(() => input.setTouch(b.action, false));
  }
  doc.body.appendChild(root);
  return () => {
    for (const c of cleanups) c();
    root.remove();
  };
}
