import { t } from '../core/i18n/text';
import type { EffectName } from '../data_types/effect_names';
import type { Action } from '../data_types/input_map';
import type { PauseMenuModel } from './pause_menu_model';

export interface PauseMenuHandlers {
  onResume(): void;
  /** Mở sổ tay bùa (F26 FR5). */
  onJournal(): void;
  onVolume(id: 'musicVolume' | 'sfxVolume', value: number): void;
  onGentle(on: boolean): void;
  onEffect(name: EffectName, on: boolean): void;
  onAutoEffects(on: boolean): void;
  /** Người chơi bấm nút phím của một action: bắt đầu chờ phím mới (F13). */
  onRebind(action: Action): void;
  onKeysReset(): void;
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
    const journal = doc.createElement('button');
    journal.className = 'pause-journal';
    journal.textContent = t(m.journalKey);
    journal.addEventListener('click', () => handlers.onJournal());
    panel.append(title, resume, journal);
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
    panel.appendChild(
      checkRow(m.auto.id, t(m.auto.labelKey), m.auto.checked, (v) => handlers.onAutoEffects(v)),
    );
    if (m.auto.offLabelKeys.length > 0) {
      const off = doc.createElement('div');
      off.className = 'pause-note pause-auto-off';
      off.textContent = `${t(m.auto.offTitleKey)} ${m.auto.offLabelKeys.map((k) => t(k)).join(', ')}`;
      panel.appendChild(off);
    }
    for (const e of m.effects) {
      panel.appendChild(
        checkRow(`fx-${e.id}`, t(e.labelKey), e.checked, (v) => handlers.onEffect(e.id, v)),
      );
    }
    if (m.keys.rows.length > 0) {
      const kt = doc.createElement('h3');
      kt.textContent = t(m.keysTitleKey);
      const kn = doc.createElement('div');
      kn.className = 'pause-note';
      kn.textContent = t(m.keysNoteKey);
      panel.append(kt, kn);
      for (const r of m.keys.rows) {
        const row = doc.createElement('div');
        row.className = 'pause-row';
        const lab = doc.createElement('span');
        lab.textContent = t(r.labelKey);
        const btn = doc.createElement('button');
        btn.className = 'pause-key';
        btn.dataset['action'] = r.action;
        btn.textContent = r.capturing ? t(m.keysCapturingKey) : r.keyText;
        btn.addEventListener('click', () => handlers.onRebind(r.action));
        row.append(lab, btn);
        panel.appendChild(row);
      }
      if (m.keys.messageKey !== null) {
        const msg = doc.createElement('div');
        msg.className = 'pause-note pause-key-message';
        msg.textContent = t(m.keys.messageKey);
        panel.appendChild(msg);
      }
      const reset = doc.createElement('button');
      reset.className = 'pause-keys-reset';
      reset.textContent = t(m.keysResetKey);
      reset.addEventListener('click', () => handlers.onKeysReset());
      panel.appendChild(reset);
    }
    const scrollTop = root.querySelector('.pause-panel')?.scrollTop ?? 0;
    root.replaceChildren(panel);
    panel.scrollTop = scrollTop;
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
