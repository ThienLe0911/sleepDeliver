import prologueJson from '../../data/story/prologue.json';
import { hasKey, t } from '../core/i18n/text';
import { AnyKey } from '../core/input/any_key';
import { loadPrologue, type PrologueScene } from '../data_types/prologue_data';
import { PrologueModel } from './prologue_model';

const MS_PER_S = 1000;
const FLIES = 16;
/** Rải đom đóm đều mà không thẳng hàng (dãy tỉ lệ vàng). */
const GOLDEN = 0.618;
const FLY = { topPct: 18, spanPct: 62, minS: 7, spanS: 6 } as const;
const PERCENT = 100;
/** Khung chậm (tab ẩn) không được nhảy cóc phần chữ. */
const MAX_FRAME_S = 0.1;

const data = loadPrologue(prologueJson, hasKey);
let open = false;

/** Đang kể chuyện: mô phỏng phải đứng yên (F38 FR5). */
export function prologueOpen(): boolean {
  return open;
}

const url = (name: string): string => `assets/ui/prologue/${name}.webp`;
const imagesOf = (s: PrologueScene): string[] => [url(s.image), url(`front_${s.front}`)];

/** Tải sẵn cảnh đầu khi người chơi còn ở màn tiêu đề. */
export function preloadPrologue(): void {
  for (const src of data.scenes[0] ? imagesOf(data.scenes[0]) : []) new Image().src = src;
}

function el(tag: string, cls: string, parent?: HTMLElement): HTMLElement {
  const e = document.createElement(tag);
  e.className = cls;
  parent?.append(e);
  return e;
}

function buildScene(s: PrologueScene): { root: HTMLElement; ready: Promise<unknown> } {
  const root = el('div', 'pro-scene');
  root.style.setProperty('--drift', `${s.driftPct}%`);
  root.style.setProperty('--lift', String(s.lift));
  const images = imagesOf(s).map((src, i) => {
    const layer = el('div', i === 0 ? 'pro-back' : 'pro-front', root);
    const img = new Image();
    img.alt = '';
    img.draggable = false;
    img.src = src;
    layer.append(img);
    if (i === 0) {
      s.glows.forEach((g, k) => {
        const glow = el('i', 'pro-glow', layer);
        glow.style.cssText = `left:${g.xPct}%;top:${g.yPct}%;width:${g.sizePct}%;--c:${g.color};animation-delay:${-k}s`;
      });
    }
    return img;
  });
  const ready = Promise.all(images.map((img) => img.decode().catch(() => undefined)));
  return { root, ready };
}

function buildFlies(parent: HTMLElement): void {
  for (let i = 0; i < FLIES; i++) {
    const x = (i * GOLDEN) % 1;
    const y = (i * GOLDEN * GOLDEN) % 1;
    const s = FLY.minS + y * FLY.spanS;
    el('i', 'pro-fly', parent).style.cssText =
      `left:${x * PERCENT}%;top:${FLY.topPct + y * FLY.spanPct}%;` +
      `animation-duration:${s}s,${s * GOLDEN}s;animation-delay:${-x * s}s`;
  }
}

/** Chữ hiện dần theo từng từ; cả câu đã nằm sẵn trong trang nên không nhảy dòng. */
function writeText(box: HTMLElement, text: string): void {
  box.replaceChildren();
  box.classList.remove('done');
  let at = 0;
  for (const word of text.split(' ')) {
    const span = el('span', '', box);
    span.textContent = word;
    span.style.animationDelay = `${at / data.charsPerS}s`;
    box.append(' ');
    at += word.length + 1;
  }
}

/** Chiếu chuyện mở đầu phủ lên trên game đang tải; gọi `onEnd` đúng một lần khi khép lại. */
export function playPrologue(onEnd: () => void): void {
  if (open) return;
  open = true;
  const texts = data.scenes.map((s) => t(s.key));
  const model = new PrologueModel(texts.map((x) => x.length / data.charsPerS));
  const root = el('div', '', document.body);
  root.id = 'prologue';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', t('ui.prologue.label'));
  root.style.setProperty('--fade', `${data.fadeS}s`);
  const stage = el('div', 'pro-stage', root);
  const flies = el('div', 'pro-flies', stage);
  buildFlies(flies);
  const panel = el('div', 'pro-panel', root);
  const text = el('p', 'pro-text', panel);
  text.setAttribute('aria-live', 'polite');
  const foot = el('div', 'pro-foot', panel);
  const dots = data.scenes.map(() => el('i', '', foot));
  const hint = el('span', 'pro-hint', foot);
  const skip = el('button', 'pro-skip', root) as HTMLButtonElement;
  skip.type = 'button';
  skip.textContent = t('ui.prologue.skip');

  let shown: HTMLElement | null = null;
  let built = data.scenes[0] ? buildScene(data.scenes[0]) : null;

  const show = (): void => {
    const current = built;
    const old = shown;
    if (!current) return;
    shown = current.root;
    stage.insertBefore(current.root, flies);
    void current.ready.then(() => {
      current.root.classList.add('on');
      if (old) window.setTimeout(() => old.remove(), data.fadeS * MS_PER_S);
    });
    writeText(text, texts[model.index] ?? '');
    dots.forEach((d, i) => d.classList.toggle('on', i <= model.index));
    const last = model.index === data.scenes.length - 1;
    hint.textContent = t(last ? 'ui.prologue.begin' : 'ui.prologue.next');
    const upcoming = data.scenes[model.index + 1];
    built = upcoming ? buildScene(upcoming) : null;
  };

  const close = (): void => {
    if (!open) return;
    open = false;
    keys.dispose();
    root.classList.add('gone');
    window.setTimeout(() => root.remove(), data.fadeS * MS_PER_S);
    onEnd();
  };
  const press = (): void => {
    if (!open) return;
    const result = model.press();
    if (result === 'revealed') text.classList.add('done');
    else if (result === 'next') show();
    else close();
  };
  const keys = new AnyKey((k) => (k === 'skip' ? close() : press()));
  root.addEventListener('pointerdown', press);
  skip.addEventListener('pointerdown', (e) => e.stopPropagation());
  skip.addEventListener('click', close);

  let last = performance.now();
  const frame = (now: number): void => {
    if (!open) return;
    model.step(Math.min((now - last) / MS_PER_S, MAX_FRAME_S));
    last = now;
    keys.poll();
    root.classList.toggle('waiting', model.revealed);
    requestAnimationFrame(frame);
  };
  show();
  requestAnimationFrame(frame);
}
