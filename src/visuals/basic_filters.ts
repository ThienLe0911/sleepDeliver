import Phaser from 'phaser';
import type { PostFxTuning } from '../data_types/postfx_tuning';

const BaseFilterShader = Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader;
type Manager = Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager;

export const GRAIN_NODE = 'FilterGrain';
export const VIGNETTE_NODE = 'FilterVignetteEdge';
export const CHROMATIC_NODE = 'FilterChromaticEdge';
export const BLOOM_NODE = 'FilterBloomGlow';

const TICKS_PER_S = 60;
/** Hạt giống quay vòng để đối số `sin` trong shader không quá lớn. */
const SEED_PERIOD = 4096;

/** Hệ số chuyển phân bố đều [-0,5; 0,5] thành độ lệch chuẩn 1: 2√3. */
const GRAIN = [
  '#pragma phaserTemplate(shaderName)',
  'precision highp float;',
  'uniform sampler2D uMainSampler;',
  'uniform float uAmplitude;',
  'uniform float uSeed;',
  'uniform vec2 uResolution;',
  'varying vec2 outTexCoord;',
  'void main ()',
  '{',
  '    vec4 c = texture2D(uMainSampler, outTexCoord);',
  '    vec2 p = floor(outTexCoord * uResolution) + vec2(uSeed * 17.0, uSeed * 31.0);',
  '    float h = fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);',
  '    float n = (h - 0.5) * 3.4641016;',
  '    gl_FragColor = vec4(clamp(c.rgb + uAmplitude * n, 0.0, 1.0), c.a);',
  '}',
].join('\n');

/** Khoảng cách tới tâm chuẩn hóa: 0 ở tâm, 1 ở góc. */
const VIGNETTE = [
  '#pragma phaserTemplate(shaderName)',
  'precision highp float;',
  'uniform sampler2D uMainSampler;',
  'uniform float uStrength;',
  'uniform float uRadius;',
  'varying vec2 outTexCoord;',
  'void main ()',
  '{',
  '    vec4 c = texture2D(uMainSampler, outTexCoord);',
  '    float d = length(outTexCoord - 0.5) / 0.70710678;',
  '    float k = smoothstep(uRadius, 1.0, d);',
  '    gl_FragColor = vec4(c.rgb * (1.0 - uStrength * k), c.a);',
  '}',
].join('\n');

/** Đỏ và lam lệch ngược nhau; chênh lệch giữa hai kênh đạt uPx ở mép, bằng 0 ở tâm. */
const CHROMATIC = [
  '#pragma phaserTemplate(shaderName)',
  'precision highp float;',
  'uniform sampler2D uMainSampler;',
  'uniform vec2 uPx;',
  'varying vec2 outTexCoord;',
  'void main ()',
  '{',
  '    vec2 off = (outTexCoord - 0.5) * 2.0 * uPx;',
  '    vec4 g = texture2D(uMainSampler, outTexCoord);',
  '    float r = texture2D(uMainSampler, outTexCoord + off * 0.5).r;',
  '    float b = texture2D(uMainSampler, outTexCoord - off * 0.5).b;',
  '    gl_FragColor = vec4(r, g.g, b, g.a);',
  '}',
].join('\n');

/**
 * Bloom một lượt (FR6): cộng phần sáng hơn ngưỡng của 25 mẫu quanh điểm ảnh, trọng số giảm theo
 * khoảng cách, trải tới uRadius ở mỗi hướng. Hệ số 6 bù việc chia trung bình cho tổng trọng số.
 */
const BLOOM = [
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

class BloomNode extends BaseFilterShader {
  constructor(manager: Manager) {
    super(BLOOM_NODE, manager, undefined, BLOOM);
  }
  override setupUniforms(c: BloomController): void {
    const pm = this.programManager;
    pm.setUniform('uThreshold', c.tuning.bloomThreshold);
    pm.setUniform('uStrength', c.tuning.bloomStrength);
    pm.setUniform('uRadius', [
      c.tuning.bloomRadiusPx / c.camera.width,
      c.tuning.bloomRadiusPx / c.camera.height,
    ]);
  }
}

class GrainNode extends BaseFilterShader {
  constructor(manager: Manager) {
    super(GRAIN_NODE, manager, undefined, GRAIN);
  }
  override setupUniforms(c: GrainController): void {
    const pm = this.programManager;
    pm.setUniform('uAmplitude', c.tuning.grainAmplitude);
    pm.setUniform('uSeed', c.seed);
    pm.setUniform('uResolution', [c.camera.width, c.camera.height]);
  }
}

class VignetteNode extends BaseFilterShader {
  constructor(manager: Manager) {
    super(VIGNETTE_NODE, manager, undefined, VIGNETTE);
  }
  override setupUniforms(c: VignetteController): void {
    const pm = this.programManager;
    pm.setUniform('uStrength', c.tuning.vignetteStrength);
    pm.setUniform('uRadius', c.tuning.vignetteRadius);
  }
}

class ChromaticNode extends BaseFilterShader {
  constructor(manager: Manager) {
    super(CHROMATIC_NODE, manager, undefined, CHROMATIC);
  }
  override setupUniforms(c: ChromaticController): void {
    const px = c.tuning.chromaticAberrationPx;
    this.programManager.setUniform('uPx', [px / c.camera.width, px / c.camera.height]);
  }
}

/** Grain tất định theo tick (BR5): hạt giống chỉ đổi khi `setTick` được gọi. */
export class GrainController extends Phaser.Filters.Controller {
  seed = 0;
  constructor(
    camera: Phaser.Cameras.Scene2D.Camera,
    readonly tuning: PostFxTuning,
  ) {
    super(camera, GRAIN_NODE);
  }
  setTick(tick: number): void {
    this.seed = Math.floor((tick * this.tuning.grainSpeedHz) / TICKS_PER_S) % SEED_PERIOD;
  }
}

export class VignetteController extends Phaser.Filters.Controller {
  constructor(
    camera: Phaser.Cameras.Scene2D.Camera,
    readonly tuning: PostFxTuning,
  ) {
    super(camera, VIGNETTE_NODE);
  }
}

export class ChromaticController extends Phaser.Filters.Controller {
  constructor(
    camera: Phaser.Cameras.Scene2D.Camera,
    readonly tuning: PostFxTuning,
  ) {
    super(camera, CHROMATIC_NODE);
  }
}

export class BloomController extends Phaser.Filters.Controller {
  constructor(
    camera: Phaser.Cameras.Scene2D.Camera,
    readonly tuning: PostFxTuning,
  ) {
    super(camera, BLOOM_NODE);
  }
}

export function registerBasicFilterNodes(game: Phaser.Game): void {
  const nodes = (game.renderer as Phaser.Renderer.WebGL.WebGLRenderer).renderNodes;
  const known = (nodes as unknown as { _nodeConstructors: Record<string, unknown> })
    ._nodeConstructors;
  // Scene dựng lại mỗi phòng nên phải đăng ký không lặp (Phaser ném lỗi nếu trùng tên).
  const add = (name: string, ctor: Parameters<typeof nodes.addNodeConstructor>[1]): void => {
    if (known[name] === undefined) nodes.addNodeConstructor(name, ctor);
  };
  add(BLOOM_NODE, BloomNode);
  add(GRAIN_NODE, GrainNode);
  add(VIGNETTE_NODE, VignetteNode);
  add(CHROMATIC_NODE, ChromaticNode);
}
