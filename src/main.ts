import Phaser from 'phaser';
import lightJson from '../data/visuals/light_tuning.json';
import { loadLightTuning } from './data_types/light_tuning';
import { HudScene } from './scenes/hud_scene';
import { LetterboxScene } from './scenes/letterbox_scene';
import { LightingSpikeScene } from './scenes/lighting_spike_scene';
import { MainScene } from './scenes/main_scene';
import { PostFxTestScene } from './scenes/postfx_test_scene';
import { PostFxSpikeScene } from './scenes/postfx_spike_scene';

const WORLD_WIDTH = 1920;
const WORLD_HEIGHT = 1080;
const PHYSICS_FPS = 60;

const sceneParam = new URLSearchParams(window.location.search).get('scene');
function pickScenes(param: string | null): Phaser.Types.Scenes.SceneType[] {
  if (param === 'lighting_spike') return [LightingSpikeScene];
  if (param === 'postfx_spike') return [PostFxSpikeScene];
  if (param === 'postfx_test') return [PostFxTestScene];
  return [MainScene, LetterboxScene, HudScene];
}

const overlay = document.getElementById('start-overlay');
if (overlay === null) throw new Error('thiếu #start-overlay');

overlay.addEventListener(
  'pointerdown',
  () => {
    overlay.style.display = 'none';
    new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game',
      width: WORLD_WIDTH,
      height: WORLD_HEIGHT,
      backgroundColor: '#000000',
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      render: { maxLights: loadLightTuning(lightJson, 'light_tuning.json').maxLights },
      fps: { target: PHYSICS_FPS, forceSetTimeOut: false },
      scene: pickScenes(sceneParam),
    });
  },
  { once: true },
);
