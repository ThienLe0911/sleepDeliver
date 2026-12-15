import Phaser from 'phaser';
import lightJson from '../data/visuals/light_tuning.json';
import { loadLightTuning } from './data_types/light_tuning';
import { LetterboxScene } from './scenes/letterbox_scene';
import { LightingSpikeScene } from './scenes/lighting_spike_scene';
import { MainScene } from './scenes/main_scene';

const WORLD_WIDTH = 1920;
const WORLD_HEIGHT = 1080;
const PHYSICS_FPS = 60;

const sceneParam = new URLSearchParams(window.location.search).get('scene');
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
      scene: sceneParam === 'lighting_spike' ? [LightingSpikeScene] : [MainScene, LetterboxScene],
    });
  },
  { once: true },
);
