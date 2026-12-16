import Phaser from 'phaser';
import type { PostFxTuning } from '../data_types/postfx_tuning';
import {
  BloomController,
  ChromaticController,
  GrainController,
  registerBasicFilterNodes,
  VignetteController,
} from './basic_filters';
import { LutController, registerLutNode } from './lut_filter';
import type { FilterFactory, PostFxName } from './post_fx';

/**
 * Bản cài đặt thật của các filter hậu kỳ trên một camera. `tuning` được giữ theo tham chiếu:
 * đổi số trong đó thì khung hình sau đổi theo (dùng cho cảnh thử và chỉnh tay).
 */
export function createPostFxFactories(
  game: Phaser.Game,
  cam: Phaser.Cameras.Scene2D.Camera,
  tuning: PostFxTuning,
): Partial<Record<PostFxName, FilterFactory>> {
  registerLutNode(game);
  registerBasicFilterNodes(game);
  return {
    bloom: () => ({
      filter: new BloomController(cam, tuning),
      setBlend: undefined,
      setTick: undefined,
    }),
    lut: () => {
      const c = new LutController(cam, tuning.lutA, tuning.lutB);
      return {
        filter: c,
        setBlend: (t: number): void => {
          c.blend = t;
        },
        setTick: undefined,
      };
    },
    chromaticAberration: () => ({
      filter: new ChromaticController(cam, tuning),
      setBlend: undefined,
      setTick: undefined,
    }),
    vignette: () => ({
      filter: new VignetteController(cam, tuning),
      setBlend: undefined,
      setTick: undefined,
    }),
    grain: () => {
      const g = new GrainController(cam, tuning);
      return {
        filter: g,
        setBlend: undefined,
        setTick: (tick: number): void => g.setTick(tick),
      };
    },
  };
}
