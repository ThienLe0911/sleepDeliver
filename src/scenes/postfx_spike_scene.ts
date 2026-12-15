import Phaser from 'phaser';

const BaseFilterShader = Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader;

const FRAG_INVERT = [
  '#pragma phaserTemplate(shaderName)',
  'precision mediump float;',
  'uniform sampler2D uMainSampler;',
  'varying vec2 outTexCoord;',
  'void main ()',
  '{',
  '    vec4 c = texture2D(uMainSampler, outTexCoord);',
  '    gl_FragColor = vec4(1.0 - c.rgb, c.a);',
  '}',
].join('\n');

/** Dải LUT 256×16 (16 lát 16×16 theo chiều ngang, lát = kênh lam). */
const FRAG_LUT = [
  '#pragma phaserTemplate(shaderName)',
  'precision highp float;',
  'uniform sampler2D uMainSampler;',
  'uniform sampler2D uLutSampler;',
  'varying vec2 outTexCoord;',
  'void main ()',
  '{',
  '    vec4 c = texture2D(uMainSampler, outTexCoord);',
  '    float b = c.b * 15.0;',
  '    float s0 = floor(b);',
  '    float s1 = min(s0 + 1.0, 15.0);',
  '    float f = b - s0;',
  '    float u = c.r * 15.0 + 0.5;',
  '    float v = 1.0 - (c.g * 15.0 + 0.5) / 16.0;', // texture canvas bị lật dọc
  '    vec3 a0 = texture2D(uLutSampler, vec2((s0 * 16.0 + u) / 256.0, v)).rgb;',
  '    vec3 a1 = texture2D(uLutSampler, vec2((s1 * 16.0 + u) / 256.0, v)).rgb;',
  '    gl_FragColor = vec4(mix(a0, a1, f), c.a);',
  '}',
].join('\n');

/** Bloom giả một lượt: cộng phần sáng hơn ngưỡng của 24 mẫu quanh điểm ảnh. */
const FRAG_BLOOM = [
  '#pragma phaserTemplate(shaderName)',
  'precision mediump float;',
  'uniform sampler2D uMainSampler;',
  'uniform float uThreshold;',
  'uniform float uStrength;',
  'uniform vec2 uRadius;',
  'varying vec2 outTexCoord;',
  'void main ()',
  '{',
  '    vec4 base = texture2D(uMainSampler, outTexCoord);',
  '    vec3 glow = vec3(0.0);',
  '    float total = 0.0;',
  '    for (int i = -2; i <= 2; i++)',
  '    {',
  '        for (int j = -2; j <= 2; j++)',
  '        {',
  '            vec2 o = vec2(float(i), float(j)) * 0.5 * uRadius;',
  '            float w = 1.0 / (1.0 + float(i * i + j * j));',
  '            vec3 s = texture2D(uMainSampler, outTexCoord + o).rgb;',
  '            glow += max(s - vec3(uThreshold), vec3(0.0)) * w;',
  '            total += w;',
  '        }',
  '    }',
  '    gl_FragColor = vec4(base.rgb + uStrength * glow / total * 6.0, base.a);',
  '}',
].join('\n');

class SpikeBloomNode extends BaseFilterShader {
  constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) {
    super('FilterSpikeBloom', manager, undefined, FRAG_BLOOM);
  }

  override setupUniforms(controller: SpikeBloomController): void {
    const pm = this.programManager;
    pm.setUniform('uThreshold', controller.threshold);
    pm.setUniform('uStrength', controller.strength);
    pm.setUniform('uRadius', [controller.radiusPx / 1920, controller.radiusPx / 1080]);
  }
}

class SpikeBloomController extends Phaser.Filters.Controller {
  threshold = 0.75;
  strength = 0.5;
  radiusPx = 12;
  constructor(camera: Phaser.Cameras.Scene2D.Camera) {
    super(camera, 'FilterSpikeBloom');
  }
}

class SpikeInvertNode extends BaseFilterShader {
  constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) {
    super('FilterSpikeInvert', manager, undefined, FRAG_INVERT);
  }
}

class SpikeLutNode extends BaseFilterShader {
  constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) {
    super('FilterSpikeLut', manager, undefined, FRAG_LUT);
  }

  override setupTextures(controller: SpikeLutController, textures: unknown[]): void {
    textures[1] = controller.glTexture;
  }

  override setupUniforms(): void {
    this.programManager.setUniform('uLutSampler', 1);
  }
}

class SpikeLutController extends Phaser.Filters.Controller {
  glTexture: unknown;
  constructor(camera: Phaser.Cameras.Scene2D.Camera, textureKey: string) {
    super(camera, 'FilterSpikeLut');
    this.glTexture = camera.scene.sys.textures.getFrame(textureKey)?.glTexture;
  }
}

type Mode = 'none' | 'invert' | 'lutIdentity' | 'lutSwap' | 'vignette' | 'bloom';

declare global {
  interface Window {
    __postfx?: {
      setMode(m: Mode): void;
      avg(x: number, y: number, w: number, h: number): Promise<[number, number, number]>;
      patches: Record<string, { x: number; y: number; w: number; h: number }>;
    };
  }
}

/** Spike F2b-T1 (`?scene=postfx_spike`): filter tùy chỉnh, LUT làm texture thứ hai, filter có sẵn. */
export class PostFxSpikeScene extends Phaser.Scene {
  constructor() {
    super('PostFxSpike');
  }

  create(): void {
    const renderer = this.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
    renderer.renderNodes.addNodeConstructor('FilterSpikeInvert', SpikeInvertNode);
    renderer.renderNodes.addNodeConstructor('FilterSpikeLut', SpikeLutNode);
    renderer.renderNodes.addNodeConstructor('FilterSpikeBloom', SpikeBloomNode);

    const patches = {
      a: { x: 100, y: 100, w: 200, h: 200, color: 0xc83c1e },
      b: { x: 400, y: 100, w: 200, h: 200, color: 0x1e78dc },
      center: { x: 954, y: 534, w: 12, h: 12, color: 0x808080 },
      lamp: { x: 1500, y: 300, w: 10, h: 10, color: 0xffffff },
      nearLamp: { x: 1512, y: 300, w: 10, h: 10, color: 0x000000 },
      farDark: { x: 1700, y: 700, w: 10, h: 10, color: 0x000000 },
      corner: { x: 4, y: 4, w: 40, h: 40, color: 0x808080 },
    };
    for (const p of Object.values(patches)) {
      this.add.rectangle(p.x, p.y, p.w, p.h, p.color).setOrigin(0, 0);
    }
    this.makeLut('lut_identity', (r, g, b) => [r, g, b]);
    this.makeLut('lut_swap', (r, g, b) => [b, g, r]);

    const cam = this.cameras.main;
    window.__postfx = {
      setMode: (m) => {
        cam.filters.external.clear();
        if (m === 'invert')
          cam.filters.external.add(new Phaser.Filters.Controller(cam, 'FilterSpikeInvert'));
        if (m === 'lutIdentity')
          cam.filters.external.add(new SpikeLutController(cam, 'lut_identity'));
        if (m === 'lutSwap') cam.filters.external.add(new SpikeLutController(cam, 'lut_swap'));
        if (m === 'bloom') cam.filters.external.add(new SpikeBloomController(cam));
        if (m === 'vignette') cam.filters.external.addVignette(0.5, 0.5, 0.5, 0.5);
      },
      avg: (x, y, w, h) =>
        new Promise((resolve) => {
          renderer.snapshotArea(x, y, w, h, (img) => {
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            if (ctx === null) throw new Error('không tạo được canvas 2D');
            ctx.drawImage(img as HTMLImageElement, 0, 0);
            const d = ctx.getImageData(0, 0, w, h).data;
            const t = [0, 0, 0];
            for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) t[c]! += d[i * 4 + c]!;
            resolve([t[0]! / (w * h), t[1]! / (w * h), t[2]! / (w * h)]);
          });
        }),
      patches,
    };
  }

  private makeLut(
    key: string,
    map: (r: number, g: number, b: number) => [number, number, number],
  ): void {
    const tex = this.textures.createCanvas(key, 256, 16);
    if (tex === null) throw new Error('không tạo được texture LUT');
    const ctx = tex.getContext();
    const img = ctx.createImageData(256, 16);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 256; x++) {
        const [r, g, b] = map(x % 16, y, Math.floor(x / 16));
        const i = (y * 256 + x) * 4;
        img.data[i] = Math.round((r / 15) * 255);
        img.data[i + 1] = Math.round((g / 15) * 255);
        img.data[i + 2] = Math.round((b / 15) * 255);
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    tex.refresh();
  }
}
