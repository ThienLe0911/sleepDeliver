import Phaser from 'phaser';
import { hudModel, shouldHideHud, type HudInput } from '../hud/hud_model';
import { BOSS_HUD_KEY, type BossHudInput } from './boss_view';
import { LETTERBOX_BAR_KEY } from './letterbox_scene';

export const HUD_KEY = 'hudInput';
export const HUD_SITTING_KEY = 'hudSitting';
/** `{title, body}` của thư đang đọc, hoặc null (F8 FR5/FR8). */
export const LETTER_READING_KEY = 'hudLetter';
/** Lời dẫn đang nói (F22 FR7). */
export const STORY_KEY = 'hudStory';
/** Tên phòng vừa vào (F22 FR7). */
export const BANNER_KEY = 'hudBanner';
/** Đoạn kết (F22 FR8). */
export const ENDING_KEY = 'hudEnding';

export interface FadingText {
  text: string;
  alpha: number;
}

/** Tên phòng, kèm dòng nhắc những gì còn lại (F24 FR7). */
export interface BannerHud extends FadingText {
  hint: string;
}

export interface StoryHud extends FadingText {
  touch: boolean;
  /** Cách tắt câu này (F39 FR6). */
  hint: string;
}

export interface EndingHud {
  title: string;
  lines: string[];
  alpha: number;
  touch: boolean;
}

export const HUD_FONT = 'Georgia, "Palatino Linotype", "Times New Roman", serif';

const VIEW_W = 1920;
const VIEW_H = 1080;
const DEPTH = { back: 900, front: 901, text: 902, veil: 950, ending: 951 };
const MARGIN = 36;
const HEART = { px: 58, gap: 2, lowRate: 0.008, lowPulse: 0.1, popMs: 420, popScale: 1.7 };
const OIL = { y: 98, frameW: 300, frameH: 44, padX: 27, padY: 14, h: 16, color: 0xffb43a };
const SEEDS = { x: 356, y: 120, px: 32, gap: 32, popScale: 1.5 };
const DUST = { x: 520, y: 120 };
const BOSS = {
  y: 1000,
  frameW: 940,
  frameH: 52,
  padX: 31,
  padY: 15,
  h: 21,
  color: 0xd8683a,
  lag: 0xffe0b0,
  lagRate: 0.025,
  nameY: 962,
  namePx: 30,
};
const BACK_COLOR = 0x0d1a1e;
const SHINE = 0xffffff;
const SHINE_ALPHA = 0.28;
const BACK_ALPHA = 0.78;
const LETTER = {
  w: 1040,
  minH: 300,
  bottom: 90,
  padX: 74,
  padY: 48,
  titlePx: 40,
  bodyPx: 31,
  gap: 14,
  line: 9,
  title: '#7a3b1d',
  body: '#3d2a1a',
};
/** Trên cảm ứng trang nhật ký to hơn và nằm trên hàng nút (F39). */
const LETTER_TOUCH = { w: 1380, bottom: 350, titlePx: 50, bodyPx: 42 };
/** Dòng nhỏ "E: đã đọc" dưới lời dẫn và trong trang nhật ký (F39). */
const DISMISS = { px: 24, touchPx: 34, gap: 8, letterColor: '#8a5a34' };
const STORY = { y: 1022, px: 32, wrap: 1640, padX: 60, padY: 20, alpha: 0.42, line: 6 };
/** Có nút cảm ứng ở đáy thì lời dẫn lên trên và to hơn cho màn hình nhỏ. */
const STORY_TOUCH = { y: 230, px: 46, wrap: 1340 };
const BANNER = {
  y: 250,
  touchY: 430,
  px: 74,
  lineW: 420,
  lineGap: 34,
  spacing: 6,
  hintPx: 32,
  hintGap: 40,
};
const ENDING = {
  titleY: 260,
  titlePx: 96,
  bodyY: 390,
  bodyPx: 36,
  wrap: 1180,
  gap: 34,
  veil: 0.72,
};
/** Có nút cảm ứng thì đoạn kết lên cao và trải rộng hơn để không chui xuống dưới nút (F39). */
const ENDING_TOUCH = { titleY: 150, bodyY: 240, bodyPx: 38, wrap: 1580 };
const INK = '#f6ecd2';
const GOLD = '#ffd98a';
const GOLD_HEX = 0xffd98a;
const SHADOW = '#06100f';
const STROKE_PX = 6;

/** Scene phủ riêng (camera zoom 1, không bị hậu kỳ): máu, dầu, trùm, thư, lời dẫn, đoạn kết. */
export class HudScene extends Phaser.Scene {
  private hearts: Phaser.GameObjects.Image[] = [];
  private heartFull: boolean[] = [];
  private vitals: (Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle)[] = [];
  private seedIcon!: Phaser.GameObjects.Image;
  private seedText!: Phaser.GameObjects.Text;
  private dustIcon!: Phaser.GameObjects.Image;
  private dustText!: Phaser.GameObjects.Text;
  private oilFill!: Phaser.GameObjects.Rectangle;
  private oilShine!: Phaser.GameObjects.Rectangle;
  private boss!: Phaser.GameObjects.Container;
  private bossName!: Phaser.GameObjects.Text;
  private bossFill!: Phaser.GameObjects.Rectangle;
  private bossLag!: Phaser.GameObjects.Rectangle;
  private lag = 1;
  private letter!: Phaser.GameObjects.Container;
  private letterPanel!: Phaser.GameObjects.Image;
  private letterTitle!: Phaser.GameObjects.Text;
  private letterBody!: Phaser.GameObjects.Text;
  private letterHint!: Phaser.GameObjects.Text;
  private storyHint!: Phaser.GameObjects.Text;
  private letterShown: string | null = null;
  private story!: Phaser.GameObjects.Container;
  private storyBack!: Phaser.GameObjects.Graphics;
  private storyText!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Container;
  private bannerText!: Phaser.GameObjects.Text;
  private bannerHint!: Phaser.GameObjects.Text;
  private ending!: Phaser.GameObjects.Container;
  private endingTitle!: Phaser.GameObjects.Text;
  private endingBody!: Phaser.GameObjects.Text;

  constructor() {
    super('Hud');
  }

  preload(): void {
    for (const id of [
      'heart_full',
      'heart_empty',
      'oil_frame',
      'boss_frame',
      'parchment',
      'seed',
      'dust',
    ])
      this.load.image(`ui_${id}`, `assets/ui/${id}.webp`);
  }

  private text(px: number, color: string, wrap = 0): Phaser.GameObjects.Text {
    return this.add.text(0, 0, '', {
      fontFamily: HUD_FONT,
      fontSize: `${px}px`,
      color,
      align: 'center',
      ...(wrap > 0 ? { wordWrap: { width: wrap } } : {}),
    });
  }

  create(): void {
    this.hearts = [];
    this.heartFull = [];
    const oilX = MARGIN - 2 + OIL.padX;
    const oilW = OIL.frameW - OIL.padX * 2;
    const oilBack = this.add
      .rectangle(oilX, OIL.y + OIL.padY, oilW, OIL.h, BACK_COLOR, BACK_ALPHA)
      .setOrigin(0, 0)
      .setDepth(DEPTH.back);
    this.oilFill = this.add
      .rectangle(oilX, OIL.y + OIL.padY, oilW, OIL.h, OIL.color)
      .setOrigin(0, 0)
      .setDepth(DEPTH.back);
    this.oilShine = this.add
      .rectangle(oilX, OIL.y + OIL.padY + 2, oilW, OIL.h * 0.5 - 2, SHINE, SHINE_ALPHA)
      .setOrigin(0, 0)
      .setDepth(DEPTH.back);
    const oilFrame = this.add
      .image(MARGIN - 2, OIL.y, 'ui_oil_frame')
      .setOrigin(0, 0)
      .setDepth(DEPTH.front);
    this.vitals = [oilBack, this.oilFill, this.oilShine, oilFrame];
    this.seedIcon = this.add.image(SEEDS.x, SEEDS.y, 'ui_seed').setDepth(DEPTH.front);
    this.seedText = this.text(SEEDS.px, INK)
      .setStroke(SHADOW, STROKE_PX)
      .setOrigin(0, 0.5)
      .setPosition(SEEDS.x + SEEDS.gap, SEEDS.y)
      .setDepth(DEPTH.front);
    this.dustIcon = this.add.image(DUST.x, DUST.y, 'ui_dust').setDepth(DEPTH.front);
    this.dustText = this.text(SEEDS.px, INK)
      .setStroke(SHADOW, STROKE_PX)
      .setOrigin(0, 0.5)
      .setPosition(DUST.x + SEEDS.gap, DUST.y)
      .setDepth(DEPTH.front);
    this.createBossBar();
    this.createLetter();
    this.createStory();
    this.createEnding();
  }

  private createBossBar(): void {
    const x = (VIEW_W - BOSS.frameW) / 2;
    const w = BOSS.frameW - BOSS.padX * 2;
    const bar = (color: number, alpha = 1): Phaser.GameObjects.Rectangle =>
      this.add
        .rectangle(x + BOSS.padX, BOSS.y + BOSS.padY, w, BOSS.h, color, alpha)
        .setOrigin(0, 0);
    const back = bar(BACK_COLOR, BACK_ALPHA);
    this.bossLag = bar(BOSS.lag);
    this.bossFill = bar(BOSS.color);
    this.bossName = this.text(BOSS.namePx, GOLD)
      .setStroke(SHADOW, STROKE_PX - 2)
      .setOrigin(0.5, 0)
      .setPosition(VIEW_W / 2, BOSS.nameY);
    const frame = this.add.image(x, BOSS.y, 'ui_boss_frame').setOrigin(0, 0);
    this.boss = this.add
      .container(0, 0, [back, this.bossLag, this.bossFill, frame, this.bossName])
      .setDepth(DEPTH.front)
      .setVisible(false);
  }

  private createLetter(): void {
    this.letterPanel = this.add.image(VIEW_W / 2, 0, 'ui_parchment').setOrigin(0.5, 0);
    this.letterTitle = this.text(LETTER.titlePx, LETTER.title).setOrigin(0.5, 0);
    this.letterBody = this.text(LETTER.bodyPx, LETTER.body, LETTER.w - LETTER.padX * 2)
      .setAlign('left')
      .setLineSpacing(LETTER.line)
      .setOrigin(0.5, 0);
    this.letterHint = this.text(DISMISS.px, DISMISS.letterColor)
      .setFontStyle('italic')
      .setOrigin(0.5, 0);
    this.letter = this.add
      .container(0, 0, [this.letterPanel, this.letterTitle, this.letterBody, this.letterHint])
      .setDepth(DEPTH.text)
      .setAlpha(0);
  }

  private createStory(): void {
    this.storyBack = this.add.graphics();
    this.storyText = this.text(STORY.px, INK, STORY.wrap)
      .setFontStyle('italic')
      .setStroke(SHADOW, STROKE_PX)
      .setLineSpacing(STORY.line)
      .setOrigin(0.5, 0.5);
    this.storyHint = this.text(DISMISS.px, GOLD).setStroke(SHADOW, STROKE_PX).setOrigin(0.5, 0.5);
    this.story = this.add
      .container(VIEW_W / 2, STORY.y, [this.storyBack, this.storyText, this.storyHint])
      .setDepth(DEPTH.text)
      .setAlpha(0);
    this.bannerText = this.text(BANNER.px, INK)
      .setLetterSpacing(BANNER.spacing)
      .setStroke(SHADOW, STROKE_PX)
      .setOrigin(0.5, 0.5);
    const rule = this.add.graphics();
    const y = this.bannerText.height * 0.5 + BANNER.lineGap;
    const half = BANNER.lineW * 0.5;
    rule.lineGradientStyle(2, GOLD_HEX, GOLD_HEX, GOLD_HEX, GOLD_HEX, 1);
    rule.lineBetween(-half, y, half, y);
    rule.fillStyle(GOLD_HEX).fillCircle(0, y, STROKE_PX);
    this.bannerHint = this.text(BANNER.hintPx, INK)
      .setStroke(SHADOW, STROKE_PX)
      .setOrigin(0.5, 0.5)
      .setPosition(0, y + BANNER.hintGap);
    this.banner = this.add
      .container(VIEW_W / 2, BANNER.y, [this.bannerText, rule, this.bannerHint])
      .setDepth(DEPTH.text)
      .setAlpha(0);
  }

  private createEnding(): void {
    const veil = this.add.rectangle(0, 0, VIEW_W, VIEW_H, BACK_COLOR, ENDING.veil).setOrigin(0, 0);
    this.endingTitle = this.text(ENDING.titlePx, GOLD)
      .setStroke(SHADOW, STROKE_PX)
      .setOrigin(0.5, 0.5)
      .setPosition(VIEW_W / 2, ENDING.titleY);
    this.endingBody = this.text(ENDING.bodyPx, INK, ENDING.wrap)
      .setLineSpacing(ENDING.gap * 0.5)
      .setOrigin(0.5, 0)
      .setPosition(VIEW_W / 2, ENDING.bodyY);
    this.ending = this.add
      .container(0, 0, [veil, this.endingTitle, this.endingBody])
      .setDepth(DEPTH.veil)
      .setAlpha(0);
  }

  private syncLetter(): void {
    const r = this.registry.get(LETTER_READING_KEY) as
      { title: string; body: string; hint: string; touch: boolean } | null | undefined;
    const key = r ? `${r.title}\n${r.body}` : null;
    if (key === this.letterShown) return;
    this.letterShown = key;
    this.tweens.killTweensOf(this.letter);
    const fadeMs = HEART.popMs;
    if (!r) {
      this.tweens.add({ targets: this.letter, alpha: 0, y: MARGIN, duration: fadeMs });
      return;
    }
    const size = r.touch ? LETTER_TOUCH : LETTER;
    this.letterTitle.setFontSize(size.titlePx).setText(r.title);
    this.letterBody
      .setFontSize(size.bodyPx)
      .setWordWrapWidth(size.w - LETTER.padX * 2)
      .setText(r.body);
    this.letterHint.setFontSize(r.touch ? DISMISS.touchPx : DISMISS.px).setText(r.hint);
    const inner =
      this.letterTitle.height + this.letterBody.height + this.letterHint.height + LETTER.gap * 2;
    const h = Math.max(LETTER.minH, inner + LETTER.padY * 2);
    const top = VIEW_H - size.bottom - h;
    this.letterPanel.setY(top).setDisplaySize(size.w, h);
    const start = top + (h - inner) * 0.5;
    this.letterTitle.setPosition(VIEW_W / 2, start);
    const bodyY = start + this.letterTitle.height + LETTER.gap;
    this.letterBody.setPosition(VIEW_W / 2, bodyY);
    this.letterHint.setPosition(VIEW_W / 2, bodyY + this.letterBody.height + LETTER.gap);
    this.letter.setY(MARGIN);
    this.tweens.add({
      targets: this.letter,
      alpha: 1,
      y: 0,
      duration: fadeMs,
      ease: 'Cubic.Out',
    });
  }

  private syncStory(): void {
    const s = this.registry.get(STORY_KEY) as StoryHud | null | undefined;
    if (s?.touch && this.story.y !== STORY_TOUCH.y) {
      this.story.setY(STORY_TOUCH.y);
      this.banner.setY(BANNER.touchY);
      this.storyText.setFontSize(STORY_TOUCH.px).setWordWrapWidth(STORY_TOUCH.wrap);
      this.storyHint.setFontSize(DISMISS.touchPx);
    }
    if (s && (s.text !== this.storyText.text || s.hint !== this.storyHint.text)) {
      this.storyText.setText(s.text);
      this.storyHint.setText(s.hint);
      const w = this.storyText.width + STORY.padX * 2;
      const lines = this.storyText.height + DISMISS.gap + this.storyHint.height;
      const h = lines + STORY.padY * 2;
      this.storyText.setY((this.storyText.height - lines) * 0.5);
      this.storyHint.setY((lines - this.storyHint.height) * 0.5);
      this.storyBack.clear();
      // Nền mờ dần về hai mép thay vì hộp chữ nhật.
      const [a, z] = [STORY.alpha, 0];
      this.storyBack
        .fillGradientStyle(BACK_COLOR, BACK_COLOR, BACK_COLOR, BACK_COLOR, z, a, z, a)
        .fillRect(-w * 0.5, -h * 0.5, w * 0.5, h)
        .fillGradientStyle(BACK_COLOR, BACK_COLOR, BACK_COLOR, BACK_COLOR, a, z, a, z)
        .fillRect(0, -h * 0.5, w * 0.5, h);
    }
    this.story.setAlpha(s?.alpha ?? 0);
    const b = this.registry.get(BANNER_KEY) as BannerHud | null | undefined;
    if (b && b.text !== this.bannerText.text) this.bannerText.setText(b.text);
    if (b && b.hint !== this.bannerHint.text) this.bannerHint.setText(b.hint);
    this.banner.setAlpha(b?.alpha ?? 0);
    const e = this.registry.get(ENDING_KEY) as EndingHud | null | undefined;
    if (e && e.title !== this.endingTitle.text) {
      if (e.touch) {
        this.endingTitle.setY(ENDING_TOUCH.titleY);
        this.endingBody
          .setY(ENDING_TOUCH.bodyY)
          .setFontSize(ENDING_TOUCH.bodyPx)
          .setWordWrapWidth(ENDING_TOUCH.wrap);
      }
      this.endingTitle.setText(e.title);
      this.endingBody.setText(e.lines.join('\n\n'));
    }
    this.ending.setAlpha(e?.alpha ?? 0);
  }

  override update(time: number): void {
    const input = this.registry.get(HUD_KEY) as HudInput | undefined;
    if (input === undefined) return;
    // Cú máy điện ảnh (letterbox) thì ẩn HUD để thanh đen sạch; lời dẫn và đoạn kết vẫn hiện.
    const cinematic = ((this.registry.get(LETTERBOX_BAR_KEY) as number | undefined) ?? 0) > 0;
    const sitting = (this.registry.get(HUD_SITTING_KEY) as boolean | undefined) ?? false;
    const show = !shouldHideHud({ sitting, cinematic });
    this.syncLetter();
    this.syncStory();
    this.syncVitals(input, show, time);
    this.syncBoss(show);
  }

  private syncVitals(input: HudInput, show: boolean, time: number): void {
    const m = hudModel(input);
    while (this.hearts.length < m.hearts.length) {
      const i = this.hearts.length;
      this.hearts.push(
        this.add
          .image(
            MARGIN + (i + 0.5) * (HEART.px + HEART.gap),
            MARGIN + HEART.px * 0.5,
            'ui_heart_full',
          )
          .setDepth(DEPTH.front),
      );
    }
    const low = m.hearts.filter((f) => f).length === 1;
    m.hearts.forEach((full, i) => {
      const h = this.hearts[i]!;
      if (this.heartFull[i] !== undefined && this.heartFull[i] !== full) {
        this.tweens.killTweensOf(h);
        h.setScale(HEART.popScale);
        this.tweens.add({ targets: h, scale: 1, duration: HEART.popMs, ease: 'Back.Out' });
      } else if (low && full && i === 0) {
        h.setScale(1 + HEART.lowPulse * Math.max(0, Math.sin(time * HEART.lowRate)));
      }
      this.heartFull[i] = full;
      h.setTexture(full ? 'ui_heart_full' : 'ui_heart_empty').setVisible(show);
    });
    for (const v of this.vitals) v.setVisible(show);
    this.syncCounter(this.seedIcon, this.seedText, m.seedText, show);
    this.syncCounter(this.dustIcon, this.dustText, m.dustText, show);
    const w = (OIL.frameW - OIL.padX * 2) * m.oilRatio;
    this.oilFill.setSize(w, OIL.h);
    this.oilShine.setSize(w, OIL.h * 0.5 - 2);
  }

  /** Một bộ đếm có biểu tượng: đổi số thì biểu tượng nảy lên. */
  private syncCounter(
    icon: Phaser.GameObjects.Image,
    label: Phaser.GameObjects.Text,
    text: string | null,
    show: boolean,
  ): void {
    const on = show && text !== null;
    icon.setVisible(on);
    label.setVisible(on);
    if (text === null || text === label.text) return;
    if (label.text !== '') {
      this.tweens.killTweensOf(icon);
      icon.setScale(SEEDS.popScale);
      this.tweens.add({
        targets: icon,
        scale: 1,
        duration: HEART.popMs,
        ease: 'Back.Out',
      });
    }
    label.setText(text);
  }

  private syncBoss(show: boolean): void {
    const boss = this.registry.get(BOSS_HUD_KEY) as BossHudInput | undefined;
    const on = show && boss?.visible === true;
    this.boss.setVisible(on);
    if (!on) {
      this.lag = 1;
      return;
    }
    if (this.bossName.text !== boss.name) this.bossName.setText(boss.name);
    const w = BOSS.frameW - BOSS.padX * 2;
    const ratio = Math.max(0, boss.ratio);
    this.lag = Math.max(ratio, this.lag - BOSS.lagRate * (this.lag - ratio) - BOSS.lagRate / w);
    this.bossFill.setSize(w * ratio, BOSS.h);
    this.bossLag.setSize(w * this.lag, BOSS.h);
  }
}
