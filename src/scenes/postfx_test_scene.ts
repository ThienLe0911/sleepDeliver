import Phaser from 'phaser';
import postFxJson from '../../data/visuals/postfx_tuning.json';
import manifestJson from '../../data/visuals/sprite_manifest.json';
import { loadPostFxTuning, type PostFxTuning } from '../data_types/postfx_tuning';
import { loadSpriteManifest } from '../data_types/sprite_manifest';
import { PostFx, type PostFxName } from '../visuals/post_fx';
import { createPostFxFactories } from '../visuals/post_fx_factories';
import { loadLutAssets } from './room_visuals';
import { snapshotPixels } from '../visuals/snapshot';

const LINE_W = 2;
const LAMP_SIZE = 10;
const SCENE_W = 1920;
const SCENE_H = 1080;
const ALL_OFF = {
  parallaxBlur: false,
  lighting: false,
  rain: false,
  lut: false,
  grain: false,
  vignette: false,
  chromaticAberration: false,
  bloom: false,
};

declare global {
  interface Window {
    __postfxTest?: {
      setBackground(hex: number): void;
      setLine(x: number | null): void;
      setLamp(x: number | null, y?: number): void;
      setTuning(patch: Partial<PostFxTuning>): void;
      setEnabled(name: PostFxName, on: boolean): void;
      setTick(tick: number): void;
      active(): PostFxName[];
      pixels(x: number, y: number, w: number, h: number): Promise<number[]>;
    };
  }
}

/**
 * Cảnh thử hậu kỳ (`?scene=postfx_test`, dùng cho e2e F2b): nền phẳng đổi màu được, một đường
 * kẻ trắng thẳng đứng, và chuỗi `PostFx` thật; mọi filter tắt lúc đầu, bật từng cái qua `setEnabled`.
 */
export class PostFxTestScene extends Phaser.Scene {
  constructor() {
    super('PostFxTest');
  }

  preload(): void {
    loadLutAssets(this, loadSpriteManifest(manifestJson, 'sprite_manifest.json'));
  }

  create(): void {
    const manifest = loadSpriteManifest(manifestJson, 'sprite_manifest.json');
    const tuning = loadPostFxTuning(postFxJson, Object.keys(manifest.luts), 'postfx_tuning.json');
    const bg = this.add.rectangle(0, 0, SCENE_W, SCENE_H, 0x000000).setOrigin(0, 0);
    const line = this.add
      .rectangle(0, 0, LINE_W, SCENE_H, 0xffffff)
      .setOrigin(0, 0)
      .setVisible(false);
    const lamp = this.add
      .rectangle(0, 0, LAMP_SIZE, LAMP_SIZE, 0xffffff)
      .setOrigin(0, 0)
      .setVisible(false);
    const cam = this.cameras.main;
    const fx = new PostFx(
      cam.filters.external,
      ALL_OFF,
      createPostFxFactories(this.game, cam, tuning),
      tuning.lutBlend,
    );
    window.__postfxTest = {
      setBackground: (hex) => {
        bg.setFillStyle(hex);
      },
      setLine: (x) => {
        line.setVisible(x !== null);
        if (x !== null) line.setX(x);
      },
      setLamp: (x, y = 0) => {
        lamp.setVisible(x !== null);
        if (x !== null) lamp.setPosition(x, y);
      },
      setTuning: (patch) => {
        Object.assign(tuning, patch);
      },
      setEnabled: (name, on) => fx.setEnabled(name, on),
      setTick: (tick) => fx.setTick(tick),
      active: () => fx.active(),
      pixels: async (x, y, w, h) => Array.from(await snapshotPixels(this.game, x, y, w, h)),
    };
  }
}
