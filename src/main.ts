import Phaser from 'phaser';
import lightJson from '../data/visuals/light_tuning.json';
import manifestJson from '../data/visuals/sprite_manifest.json';
import { DEFAULT_ZONE_ID } from './data_types/room';
import { loadSpriteManifest } from './data_types/sprite_manifest';
import { hideTitle, initTitleScreen, prefetch, showTitleLoading } from './hud/title_screen';
import { playPrologue, preloadPrologue } from './hud/prologue';
import {
  markPrologueSeen,
  prologueAllowed,
  prologueSeen,
  shouldAutoPlay,
} from './hud/prologue_model';
import { spriteActors } from './scenes/sprite_actor_view';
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

initTitleScreen();
const query = new URLSearchParams(window.location.search);
if (sceneParam === null && query.get('plain') !== '1' && query.get('room') !== 'plain') {
  const sprites = Object.values(loadSpriteManifest(manifestJson).sprites);
  const sheets = Object.values(spriteActors().sheets);
  // Khu sau tự nạp khi bước vào (F30), màn tiêu đề chỉ tải trước khu mở đầu.
  const first = [...sprites, ...sheets].filter(
    (s) => (s.zone ?? DEFAULT_ZONE_ID) === DEFAULT_ZONE_ID,
  );
  prefetch(first.flatMap((s) => (s.normal === undefined ? [s.albedo] : [s.albedo, s.normal])));
}

const overlay = document.getElementById('start-overlay');
if (overlay === null) throw new Error('thiếu #start-overlay');
const replay = document.getElementById('replay-prologue');

const store = (): Storage => window.localStorage;
const autoPlay = shouldAutoPlay(query, prologueSeen(store));
if (autoPlay) preloadPrologue();
if (replay) replay.hidden = autoPlay || !prologueAllowed(query);

let started = false;
function start(withPrologue: boolean): void {
  if (started) return;
  started = true;
  if (overlay) overlay.style.display = 'none';
  replay?.remove();
  showTitleLoading();
  if (withPrologue) playPrologue(() => markPrologueSeen(store));
  if (sceneParam !== null) hideTitle();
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
}
overlay.addEventListener('pointerdown', () => start(autoPlay));
replay?.addEventListener('click', () => start(true));
