import Phaser from 'phaser';

const BaseFilterShader = Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader;

export const LUT_NODE_NAME = 'FilterLutBlend';
const LUT_A_UNIT = 1;
const LUT_B_UNIT = 2;

/** Dải LUT 256×16 (16 lát 16×16 theo chiều ngang, lát = kênh lam); trộn hai LUT theo uBlend. */
const FRAG_LUT = [
  '#pragma phaserTemplate(shaderName)',
  'precision highp float;',
  'uniform sampler2D uMainSampler;',
  'uniform sampler2D uLutA;',
  'uniform sampler2D uLutB;',
  'uniform float uBlend;',
  'varying vec2 outTexCoord;',
  'vec3 grade (sampler2D lut, vec3 c)',
  '{',
  '    float b = c.b * 15.0;',
  '    float s0 = floor(b);',
  '    float s1 = min(s0 + 1.0, 15.0);',
  '    float f = b - s0;',
  '    float u = c.r * 15.0 + 0.5;',
  '    float v = 1.0 - (c.g * 15.0 + 0.5) / 16.0;', // texture nạp từ PNG cũng bị lật dọc trong filter
  '    vec3 a0 = texture2D(lut, vec2((s0 * 16.0 + u) / 256.0, v)).rgb;',
  '    vec3 a1 = texture2D(lut, vec2((s1 * 16.0 + u) / 256.0, v)).rgb;',
  '    return mix(a0, a1, f);',
  '}',
  'void main ()',
  '{',
  '    vec4 c = texture2D(uMainSampler, outTexCoord);',
  '    vec3 rgb = clamp(c.rgb, 0.0, 1.0);',
  '    gl_FragColor = vec4(mix(grade(uLutA, rgb), grade(uLutB, rgb), uBlend), c.a);',
  '}',
].join('\n');

export class LutNode extends BaseFilterShader {
  constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) {
    super(LUT_NODE_NAME, manager, undefined, FRAG_LUT);
  }

  override setupTextures(controller: LutController, textures: unknown[]): void {
    textures[LUT_A_UNIT] = controller.glTextureA;
    textures[LUT_B_UNIT] = controller.glTextureB;
  }

  override setupUniforms(controller: LutController): void {
    const pm = this.programManager;
    pm.setUniform('uLutA', LUT_A_UNIT);
    pm.setUniform('uLutB', LUT_B_UNIT);
    pm.setUniform('uBlend', controller.blend);
  }
}

export class LutController extends Phaser.Filters.Controller {
  blend = 0;
  readonly glTextureA: unknown;
  readonly glTextureB: unknown;

  constructor(camera: Phaser.Cameras.Scene2D.Camera, lutKeyA: string, lutKeyB: string) {
    super(camera, LUT_NODE_NAME);
    const frame = (key: string): unknown => {
      const f = camera.scene.sys.textures.getFrame(key);
      if (f === null) throw new Error(`thiếu texture LUT "${key}"`);
      return f.glTexture;
    };
    this.glTextureA = frame(lutKeyA);
    this.glTextureB = frame(lutKeyB);
  }
}

/** Đăng ký render node LUT (gọi một lần mỗi game; idempotent). */
export function registerLutNode(game: Phaser.Game): void {
  const renderer = game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
  const nodes = renderer.renderNodes as unknown as { _nodeConstructors: Record<string, unknown> };
  if (nodes._nodeConstructors[LUT_NODE_NAME] !== undefined) return; // scene dựng lại mỗi phòng
  renderer.renderNodes.addNodeConstructor(LUT_NODE_NAME, LutNode);
}
