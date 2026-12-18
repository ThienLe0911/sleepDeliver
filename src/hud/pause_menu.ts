import { t } from '../core/i18n/text';
import type { EffectName } from '../data_types/effect_names';
import type { PauseMenuModel } from './pause_menu_model';

export interface PauseMenuHandlers {
  onResume(): void;
  onVolume(id: 'musicVolume' | 'sfxVolume', value: number): void;
  onGentle(on: boolean): void;
  onEffect(name: EffectName, on: boolean): void;
}

export interface PauseMenuHandle {
  open(model: PauseMenuModel): void;
  close(): void;
  readonly isOpen: boolean;
  dispose(): void;
}

/**
 * Menu tạm dừng bằng DOM (F9 Q1): thanh trượt và ô chọn gốc cho iOS. Chỉ dùng chuột/chạm;
 * phím `pause` đi qua `ActionInput`.
 */
export function createPauseMenu(
  handlers: PauseMenuHandlers,
  doc: Document = document,
): PauseMenuHandle {
  const root = doc.createElement('div');
  root.id = 'pause-menu';
  root.hidden = true;
  doc.body.appendChild(root);

  const checkRow = (
    id: string,
    label: string,
    checked: boolean,
    onChange: (v: boolean) => void,
  ) => {
    const row = doc.createElement('div');
    row.className = 'pause-row';
    const lab = doc.createElement('label');
    lab.htmlFor = `pause-${id}`;
    lab.textContent = label;
    const box = doc.createElement('input');
    box.type = 'checkbox';
    box.id = `pause-${id}`;
    box.checked = checked;
    box.addEventListener('change', () => onChange(box.checked));
    row.append(lab, box);
    return row;
  };

  const render = (m: PauseMenuModel): void => {
    const panel = doc.createElement('div');
    panel.className = 'pause-panel';
    const title = doc.createElement('h2');
    title.textContent = t(m.titleKey);
    const resume = doc.createElement('button');
    resume.className = 'pause-resume';
    resume.textContent = t(m.resumeKey);
    resume.addEventListener('click', () => handlers.onResume());
    panel.append(title, resume);
    for (const s of m.sliders) {
      const row = doc.createElement('div');
      row.className = 'pause-row';
      const lab = doc.createElement('label');
      lab.htmlFor = `pause-${s.id}`;
      lab.textContent = t(s.labelKey);
      const input = doc.createElement('input');
      input.type = 'range';
      input.id = `pause-${s.id}`;
      input.min = '0';
      input.max = '1';
      input.step = String(s.step);
      input.value = String(s.value);
      input.addEventListener('input', () => handlers.onVolume(s.id, Number(input.value)));
      row.append(lab, input);
      panel.appendChild(row);
    }
    panel.appendChild(
      checkRow(m.gentle.id, t(m.gentle.labelKey), m.gentle.checked, (v) => handlers.onGentle(v)),
    );
    const hint = doc.createElement('div');
    hint.className = 'pause-note';
    hint.textContent = t(m.gentle.hintKey);
    panel.appendChild(hint);
    const fx = doc.createElement('h3');
    fx.textContent = t(m.effectsTitleKey);
    const note = doc.createElement('div');
    note.className = 'pause-note';
    note.textContent = t(m.effectsNoteKey);
    panel.append(fx, note);
    for (const e of m.effects) {
      panel.appendChild(
        checkRow(`fx-${e.id}`, t(e.labelKey), e.checked, (v) => handlers.onEffect(e.id, v)),
      );
    }
    root.replaceChildren(panel);
  };

  return {
    open(model) {
      render(model);
      root.hidden = false;
    },
    close() {
      root.hidden = true;
    },
    get isOpen() {
      return !root.hidden;
    },
    dispose() {
      root.remove();
    },
  };
}
