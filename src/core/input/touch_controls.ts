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

const DASH_BUTTON: TouchButton = { id: 'dash', label: '💨', action: 'dash' };

export type TouchHandle = (() => void) & {
  /** Hiện nút Bước Sương (F7c FR6) khi đã có kỹ năng; ẩn thì gỡ khỏi DOM. */
  setDashVisible(on: boolean): void;
};

/** Máy cảm ứng chính (điện thoại, máy tính bảng) hoặc ép bằng ?touch=1. */
export function wantsTouchControls(win: Window = window): boolean {
  return win.matchMedia('(pointer: coarse)').matches || win.location.search.includes('touch=1');
}

/** Dựng nút cảm ứng, nối vào ActionInput. Trả hàm gỡ. Hỗ trợ nhiều ngón cùng lúc. */
export function attachTouchControls(
  input: ActionInput,
  doc: Document = document,
  onPause?: () => void,
): TouchHandle {
  const root = doc.createElement('div');
  root.id = 'touch-controls';
  const hint = doc.createElement('div');
  hint.id = 'rotate-hint';
  hint.textContent = t('ui.touch.rotate');
  root.appendChild(hint);

  if (onPause) {
    // Nút ☰ (F9 FR8): mở menu tạm dừng; không phải action nên không có `data-action`.
    const menu = doc.createElement('button');
    menu.className = 'touch-menu';
    menu.textContent = '☰';
    menu.setAttribute('aria-label', t('ui.touch.pause'));
    menu.addEventListener('click', (e) => {
      e.preventDefault();
      onPause();
    });
    root.appendChild(menu);
  }

  const cleanups: (() => void)[] = [];
  const makeButton = (b: TouchButton): HTMLButtonElement => {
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
    cleanups.push(() => input.setTouch(b.action, false));
    return el;
  };
  for (const b of BUTTONS) root.appendChild(makeButton(b));
  let dashEl: HTMLButtonElement | null = null;
  doc.body.appendChild(root);
  const detach = (): void => {
    for (const c of cleanups) c();
    root.remove();
  };
  return Object.assign(detach, {
    setDashVisible(on: boolean): void {
      if (on && !dashEl) {
        dashEl = makeButton(DASH_BUTTON);
        root.appendChild(dashEl);
      } else if (!on && dashEl) {
        input.setTouch(DASH_BUTTON.action, false);
        dashEl.remove();
        dashEl = null;
      }
    },
  });
}
