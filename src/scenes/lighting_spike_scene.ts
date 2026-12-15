import Phaser from 'phaser';

const SIZE = 128;
const SCALE = 4;
const CENTER = { x: 960, y: 540 };
const LIGHT_RADIUS = 600;
const LIGHT_COLOR = 0xffd9a0;
const AMBIENT = 0x202830;
const BG = 0x15181d;
const HALF = 0.5;

declare global {
  interface Window {
    __spike?: {
      setLight(x: number, y: number): void;
      pixel(x: number, y: number): Promise<[number, number, number]>;
      center: { x: number; y: number };
      radiusPx: number;
    };
  }
}

/** Spike F2a-T1 (`?scene=lighting_spike`): một sprite albedo + normal sáng theo một đèn. */
export class LightingSpikeScene extends Phaser.Scene {
  constructor() {
    super('LightingSpike');
  }

  preload(): void {
    this.load.image('spike_sphere', [
      'assets/sprites/spike_sphere_albedo.png',
      'assets/sprites/spike_sphere_normal.png',
    ]);
  }

  create(): void {
    this.add.rectangle(CENTER.x, CENTER.y, 1920, 1080, BG);
    this.lights.enable();
    this.lights.setAmbientColor(AMBIENT);
    const light = this.lights.addLight(CENTER.x, CENTER.y, LIGHT_RADIUS, LIGHT_COLOR, 1.5);
    this.add.image(CENTER.x, CENTER.y, 'spike_sphere').setScale(SCALE).setLighting(true);
    const renderer = this.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
    window.__spike = {
      setLight: (x, y) => light.setPosition(x, y),
      pixel: (x, y) =>
        new Promise((resolve) => {
          renderer.snapshotPixel(x, y, (c) => {
            const p = c as Phaser.Display.Color;
            resolve([p.red, p.green, p.blue]);
          });
        }),
      center: CENTER,
      radiusPx: SIZE * SCALE * HALF * 0.84,
    };
  }
}
