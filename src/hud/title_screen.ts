import { t } from '../core/i18n/text';

const FADE_MS = 900;
const PERCENT = 100;
const PARALLEL = 4;

/** Màn tiêu đề (F22 FR8): tranh, tên game, thanh tải. Nằm dưới lớp bấm `#start-overlay`. */
export function initTitleScreen(doc: Document = document): void {
  const set = (id: string, key: string): void => {
    const el = doc.getElementById(id);
    if (el) el.textContent = t(key);
  };
  doc.title = t('ui.boot.title');
  set('title-name', 'ui.boot.title');
  set('title-tagline', 'ui.title.tagline');
  set('title-legend', 'ui.title.legend');
  set('title-loading-text', 'ui.title.loading');
  set('start-overlay', 'ui.title.start');
  set('replay-prologue', 'ui.title.replay');
}

export function showTitleLoading(doc: Document = document): void {
  doc.getElementById('title-screen')?.classList.add('loading');
}

export function setTitleProgress(ratio: number, doc: Document = document): void {
  const bar = doc.getElementById('title-bar-fill');
  if (bar) bar.style.width = `${Math.round(ratio * PERCENT)}%`;
}

/** Game đã dựng xong cảnh đầu: màn tiêu đề tan ra. Gọi nhiều lần cũng được. */
export function hideTitle(doc: Document = document): void {
  const el = doc.getElementById('title-screen');
  if (!el || el.classList.contains('gone')) return;
  el.classList.add('gone');
  window.setTimeout(() => el.remove(), FADE_MS);
}

/** Tải trước ảnh vào bộ đệm trình duyệt khi người chơi còn đang xem tiêu đề. */
export function prefetch(urls: string[]): void {
  const queue = [...urls];
  const next = (): void => {
    const url = queue.shift();
    if (url === undefined) return;
    fetch(url)
      .then((r) => r.blob())
      .catch(() => undefined)
      .finally(next);
  };
  for (let i = 0; i < PARALLEL; i++) next();
}
