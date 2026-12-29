import { t } from '../core/i18n/text';
import type { ForgeBranch } from '../data_types/growth_data';
import type { CharmCard, ForgeRow, JournalModel } from './journal_model';

export interface JournalHandlers {
  onClose(): void;
  onCharm(id: string): void;
  onForge(branch: ForgeBranch): void;
}

export interface JournalHandle {
  open(model: JournalModel): void;
  close(): void;
  readonly isOpen: boolean;
  /** Chuyển ô đang chọn (phím, tay cầm). */
  move(step: number): void;
  press(): void;
  dispose(): void;
}

/** Sổ tay bùa và rèn (F26 FR5), bảng DOM như menu tạm dừng để cuộn và chạm tự nhiên trên iOS. */
export function createJournal(handlers: JournalHandlers, doc: Document = document): JournalHandle {
  const root = doc.createElement('div');
  root.id = 'journal';
  root.hidden = true;
  doc.body.appendChild(root);

  const el = (tag: string, className: string, text = ''): HTMLElement => {
    const e = doc.createElement(tag);
    e.className = className;
    e.textContent = text;
    return e;
  };
  const icon = (name: string, className: string): HTMLElement => {
    const img = doc.createElement('img');
    img.src = `assets/ui/${name}.webp`;
    img.alt = '';
    img.className = className;
    return img;
  };
  const button = (
    key: string,
    className: string,
    enabled: boolean,
    onClick: () => void,
  ): HTMLButtonElement => {
    const b = doc.createElement('button');
    b.className = className;
    b.dataset['key'] = key;
    b.disabled = !enabled;
    b.addEventListener('click', onClick);
    return b;
  };

  const charmCard = (c: CharmCard): HTMLElement => {
    const state = `${c.known ? '' : ' unknown'}${c.worn ? ' worn' : ''}`;
    const b = button(c.id, `journal-charm${state}`, c.enabled, () => handlers.onCharm(c.id));
    b.setAttribute('aria-pressed', String(c.worn));
    const words = el('span', 'journal-words');
    words.append(el('strong', '', t(c.titleKey)), el('span', '', t(c.textKey)));
    b.append(icon(c.id, 'journal-icon'), words);
    if (c.worn) b.append(el('em', 'journal-worn', t('ui.journal.worn')));
    return b;
  };

  const forgeRow = (f: ForgeRow): HTMLElement => {
    const row = el('div', 'journal-forge');
    const words = el('span', 'journal-words');
    const title = el('strong', '', t(f.titleKey));
    const pips = el('i', 'journal-pips');
    for (let i = 0; i < f.max; i++) pips.append(el('b', i < f.level ? 'on' : ''));
    title.append(pips);
    words.append(title, el('span', '', t(f.textKey)));
    row.append(icon(`forge_${f.branch}`, 'journal-icon'), words);
    if (f.cost !== null) {
      const b = button(`forge_${f.branch}`, 'journal-buy', f.enabled, () =>
        handlers.onForge(f.branch),
      );
      b.append(doc.createTextNode(t('ui.journal.forge')), icon('dust', 'journal-dust'));
      b.append(doc.createTextNode(String(f.cost)));
      row.append(b);
    }
    return row;
  };

  const render = (m: JournalModel): void => {
    const focused = (doc.activeElement as HTMLElement | null)?.dataset?.['key'];
    const scrollTop = root.querySelector('.journal-panel')?.scrollTop ?? 0;
    const panel = el('div', 'journal-panel');
    const head = el('div', 'journal-head');
    const dust = el('span', 'journal-purse');
    dust.append(icon('dust', 'journal-dust'), doc.createTextNode(String(m.dust)));
    const close = button('close', 'journal-close', true, () => handlers.onClose());
    close.textContent = '✕';
    close.setAttribute('aria-label', t('ui.pause.resume'));
    head.append(el('h2', '', t('ui.journal.title')), dust, close);
    const slots = el('h3', '', t('ui.journal.charms'));
    const dots = el('i', 'journal-pips journal-slots');
    for (let i = 0; i < m.maxSlots; i++)
      dots.append(el('b', i < m.used ? 'on' : i < m.slots ? '' : 'locked'));
    slots.append(dots);
    const grid = el('div', 'journal-grid');
    grid.append(...m.charms.map(charmCard));
    const forge = el('div', 'journal-forges');
    forge.append(...m.forge.map(forgeRow));
    const charms = [slots];
    if (m.slots < m.maxSlots) charms.push(el('p', 'journal-note', t('ui.journal.slots_note')));
    charms.push(grid);
    const smithy = [
      el('h3', '', t('ui.journal.forge_title')),
      el('p', 'journal-note', t(m.noteKey)),
      forge,
    ];
    panel.append(head, ...(m.resting ? [...smithy, ...charms] : [...charms, ...smithy]));
    root.replaceChildren(panel);
    panel.scrollTop = scrollTop;
    if (focused !== undefined)
      root.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
  };

  const buttons = (): HTMLButtonElement[] => [
    ...root.querySelectorAll<HTMLButtonElement>('button:not([disabled])'),
  ];

  return {
    open(model) {
      render(model);
      root.hidden = false;
    },
    close() {
      root.hidden = true;
      root.replaceChildren();
    },
    get isOpen() {
      return !root.hidden;
    },
    move(step) {
      const list = buttons();
      const at = list.indexOf(doc.activeElement as HTMLButtonElement);
      // Chưa chọn gì thì bắt đầu ở ô bùa đầu tiên (ô 0 là nút đóng).
      const next = at < 0 ? Math.min(1, list.length - 1) : (at + step + list.length) % list.length;
      list[next]?.focus();
    },
    press() {
      const now = doc.activeElement as HTMLButtonElement | null;
      if (now && root.contains(now)) now.click();
    },
    dispose() {
      root.remove();
    },
  };
}
