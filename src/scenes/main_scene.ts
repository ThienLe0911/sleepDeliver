import Phaser from 'phaser';
import inputJson from '../../data/input_map.json';
import tuningJson from '../../data/player/player_tuning.json';
import cameraJson from '../../data/camera/camera_tuning.json';
import boJson from '../../data/companion/companion_bo.json';
import plainRoomJson from '../../data/rooms/f01b_test_room.json';
import bossRoomJson from '../../data/rooms/f07_boss_arena.json';
import shotsJson from '../../data/camera/cinematic_shots.json';
import { Boss } from '../bosses/boss';
import { BossFight } from '../bosses/boss_fight';
import { CinematicDirector } from '../camera/cinematic_director';
import { loadBossData } from '../data_types/boss_data';
import { loadShots } from '../data_types/cinematic_shots';
import { BossView } from './boss_view';
import mistJson from '../../data/player/mist_step_tuning.json';
import { attachBossAftermath } from '../bosses/boss_aftermath';
import { loadMistStepTuning, MIST_STEP_ABILITY } from '../data_types/mist_step_tuning';
import type { TouchHandle } from '../core/input/touch_controls';
import doubleJumpJson from '../../data/player/double_jump_tuning.json';
import { loadDoubleJumpTuning } from '../data_types/double_jump_tuning';
import trailJson from '../../data/world/trail_tuning.json';
import { loadTrailTuning } from '../data_types/trail_tuning';
import { DreamSeeds } from '../world/dream_seeds';
import { floorBelow, groundAt, openBox } from '../world/ground';
import { TrailWorld } from '../world/trail_world';
import { TrailArt } from './trail_art';
import trainJson from '../../data/bosses/train_set.json';
import { TrainSet } from '../bosses/train_set';
import { loadTrainSetData } from '../data_types/train_set_data';
import { newSwingId } from '../combat/attack_info';
import combatJson from '../../data/combat/combat_tuning.json';
import roomJson from '../../data/rooms/f02a_test_room.json';
import lightJson from '../../data/visuals/light_tuning.json';
import rainJson from '../../data/visuals/rain_tuning.json';
import manifestJson from '../../data/visuals/sprite_manifest.json';
import { GameState } from '../autoload/game_state';
import { SaveSystem } from '../autoload/save_system';
import { Settings } from '../autoload/settings';
import { loadLightTuning } from '../data_types/light_tuning';
import { loadParallaxTuning } from '../data_types/parallax_tuning';
import { loadRainTuning } from '../data_types/rain_tuning';
import { loadSpriteManifest } from '../data_types/sprite_manifest';
import {
  resolveEffectFlags,
  urlForcedEffects,
  withoutEffects,
  type EffectFlags,
} from '../visuals/effect_flags';
import type { EffectName } from '../data_types/effect_names';
import { FrameMonitor } from '../visuals/frame_monitor';
import { loadAutoQuality } from '../data_types/auto_quality';
import autoQualityJson from '../../data/visuals/auto_quality.json';
import figuresJson from '../../data/visuals/figures.json';
import { loadFigureSet, type FigureSet } from '../data_types/figure_data';
import { FigureView } from './figure_view';
import { loadSpriteActorAssets, spriteActors } from './sprite_actor_view';
import { AdventureArt } from './adventure_art';
import growthJson from '../../data/player/growth.json';
import { loadGrowth } from '../data_types/growth_data';
import { cloneTunings } from '../growth/apply_growth';
import { CharmEffects } from '../growth/charm_effects';
import { Growth } from '../growth/growth';
import { createJournal, type JournalHandle } from '../hud/journal_panel';
import { journalModel } from '../hud/journal_model';
import { GrowthArt } from './growth_art';
import atmosphereJson from '../../data/visuals/atmosphere.json';
import captionsJson from '../../data/story/captions.json';
import { loadAtmosphere, type RoomMood } from '../data_types/atmosphere_data';
import { loadCaptions } from '../data_types/caption_data';
import { StoryDirector } from '../world/story_director';
import { hideTitle, setTitleProgress } from '../hud/title_screen';
import { prologueOpen } from '../hud/prologue';
import { loadLutAssets, loadVisualAssets, RoomVisuals } from './room_visuals';
import postFxJson from '../../data/visuals/postfx_tuning.json';
import { loadPostFxTuning } from '../data_types/postfx_tuning';
import { createPostFxFactories } from '../visuals/post_fx_factories';
import { snapshotAvg, snapshotPixels } from '../visuals/snapshot';
import { POST_FX_ORDER, PostFx, type PostFxName } from '../visuals/post_fx';
import { eventBus, type EventBus } from '../autoload/event_bus';
import { CameraRig } from '../camera/camera_rig';
import { CameraZones } from '../camera/camera_zones';
import { Letterbox, LetterboxZoneWatcher } from '../camera/letterbox';
import { CompanionBo } from '../companion/companion_bo';
import { BenchSystem } from '../world/bench_system';
import type { ZoneData } from '../data_types/zone_data';
import { ZoneState, ZoneStateMachine, type ZoneStateValue } from '../zones/zone_state_machine';
import { AudioDirector } from '../audio/audio_director';
import { SfxPlayer } from '../audio/sfx_player';
import { FootstepTracker } from '../world/footsteps';
import { loadFootstepTuning } from '../data_types/footstep_tuning';
import footstepJson from '../../data/audio/footstep_tuning.json';
import { wireSfxToEventBus } from '../audio/sfx_wiring';
import { loadSfxBank } from '../data_types/sfx_bank';
import sfxJson from '../../data/audio/sfx_bank.json';
import { WebAudioBackend } from '../audio/web_audio_backend';
import { loadMusicSet, type MusicSetData } from '../data_types/music_set';
import { ALL_ZONES, zoneBundle } from '../zones/zone_catalog';
import vineJson from '../../data/player/vine_tuning.json';
import { FIREFLY_VINE_ABILITY, loadVineTuning } from '../data_types/vine_tuning';
import lanternJson from '../../data/world/lantern_tuning.json';
import { loadLanternTuning, type LanternTuning } from '../data_types/lantern_tuning';
import { Lantern } from '../world/lantern';
import { nearestHook } from '../world/hooks';
import { vineHintKey } from '../visuals/vine_hint';
import { LanternTrial } from '../bosses/lantern_trial';
import { Ailments } from '../enemies/ailments';
import { RotStagBehavior } from '../enemies/behaviors/rot_stag';
import { YawnCapBehavior } from '../enemies/behaviors/yawn_cap';
import { NookArt } from './nook_art';
import { MossArt } from './moss_art';
import { DuskArt } from './dusk_art';
import { zoneSkin } from '../visuals/zone_skin';
import { LeafHatBehavior } from '../enemies/behaviors/leaf_hat';
import { loadBenchTuning, type BenchTuning } from '../data_types/bench_tuning';
import benchJson from '../../data/bench/bench_tuning.json';
import { loadCameraTuning } from '../data_types/camera_tuning';
import { loadCompanionTuning } from '../data_types/companion_tuning';
import { t } from '../core/i18n/text';
import { ActionInput } from '../core/input/actions';
import { attachBrowserInput, pollGamepad } from '../core/input/browser_input';
import { attachTouchControls, wantsTouchControls } from '../core/input/touch_controls';
import { SolidWorld } from '../core/physics/solid_world';
import { validateInputMap, type Action, type InputMapData } from '../data_types/input_map';
import { loadRemapTuning, type RemapTuning } from '../data_types/remap_tuning';
import remapJson from '../../data/input/remap_tuning.json';
import { applyKeyBindings, rebind } from '../core/input/key_bindings';
import { KeyCapture } from '../core/input/key_capture';
import { keyLabel } from '../core/input/key_label';
import { loadPlayerTuning } from '../data_types/player_tuning';
import { loadRoom, type RoomData } from '../data_types/room';
import { Player } from '../player/player';
import { CameraShake } from '../camera/camera_shake';
import { CombatWorld } from '../combat/combat_world';
import { FeedbackDirector } from '../combat/feedback_director';
import { TrainingDummy } from '../combat/training_dummy';
import { createEnemy } from '../enemies/enemy_registry';
import type { Enemy } from '../enemies/enemy';
import { Flock } from '../enemies/flock';
import { PassengerBehavior } from '../enemies/behaviors/passenger';
import { SwarmBehavior, ticketOffsets } from '../enemies/behaviors/ticket_swarm';
import { loadCombatTuning } from '../data_types/combat_tuning';
import { PauseController } from '../hud/pause_controller';
import worldMapJson from '../../data/world/world_map.json';
import roomTravelJson from '../../data/world/room_travel_tuning.json';
import { loadRoomTravelTuning, type RoomTravelTuning } from '../data_types/room_travel_tuning';
import { loadWorldMap } from '../data_types/world_map';
import { RoomRegistry } from '../world/room_registry';
import { RoomTravel } from '../world/room_travel';
import { roomHint, roomHintText } from '../world/room_hint';
import {
  AUDIO_BACKEND_KEY,
  SESSION_KEY,
  SessionState,
  type RoomArrival,
} from '../world/session_state';
import { createPauseMenu, type PauseMenuHandle } from '../hud/pause_menu';
import { keyActionLabelKey, pauseMenuModel, type PauseMenuModel } from '../hud/pause_menu_model';
import settingsTuningJson from '../../data/settings/settings_tuning.json';
import { loadSettingsTuning, type SettingsTuning } from '../data_types/settings_tuning';
import {
  BANNER_KEY,
  type EndingHud,
  ENDING_KEY,
  HUD_FONT,
  HUD_KEY,
  HUD_SITTING_KEY,
  LETTER_READING_KEY,
  STORY_KEY,
} from './hud_scene';
import lettersJson from '../../data/letters/letters.json';
import letterTuningJson from '../../data/letters/letter_tuning.json';
import { hasKey } from '../core/i18n/text';
import { loadLetters } from '../data_types/letter_data';
import { loadLetterTuning } from '../data_types/letter_tuning';
import { HeldNote } from '../world/held_note';
import { LetterSystem } from '../world/letter_system';
import { LETTERBOX_BAR_KEY } from './letterbox_scene';

const PHYSICS_HZ = 60;
const TICK_S = 1 / PHYSICS_HZ;
const MAX_STEPS_PER_FRAME = 5;
const MS_PER_S = 1000;
const DEPTH_PLAYER = 5;
const COLOR_PLAIN_BG = 0x4d4d4d;
const COLOR_PLAIN_SOLID = 0x4d5470;
const COLOR_ZONE_WIDE = 0x6688aa;
const COLOR_ZONE_CAVE = 0x222233;
const COLOR_ZONE_CINEMA = 0x884444;
const ZONE_ALPHA = 0.18;
const COLOR_PLAYER = 0xf2c230;
const COLOR_BO = 0xffe9a0;
const BO_ALPHA = 0.9;
const BO_GLOW_SCALE = 0.8;
const COLOR_LETTER = 0xf4ecd8;
const LETTER_W = 34;
const LETTER_H = 22;
const LETTER_BOB_PX = 6;
const LETTER_BOB_RATE = 3;
const COLOR_FACING = 0x2a2a2a;
const FACING_MARK_W = 12;
const FACING_MARK_H = 24;
const FACING_MARK_Y = 40;
const DEPTH_FX = 6;
const COLOR_BENCH = 0x6b5a45;
const BENCH_W = 140;
const BENCH_H = 50;
const DEPTH_BENCH = 4;
const HINT_FONT_PX = 40;
const HINT_GAP = 20;
const COLOR_HINT = '#fff0cf';
const COLOR_HINT_STROKE = '#06100f';
const HINT_STROKE_PX = 6;
const HINT_LIFT_PX = 210;
const VINE_HINT_LIFT_PX = 104;
const COLOR_ENEMY = 0xb04a4a;
const COLOR_ENEMY_ASLEEP = 0x8aa6c8;
/** Loại quái → hình dáng (F20); loại lạ (quái thử) dùng hình Hành Khách. */
const WATER_CUES: Record<string, 'fishSnap' | 'hatSpin' | 'boatBump' | 'splash'> = {
  'haggle_fish.bubble': 'fishSnap',
  'haggle_fish.leap': 'splash',
  'leaf_hat.fly': 'hatSpin',
  'ghost_boat.paw': 'boatBump',
};
const ENEMY_FIGURE: Record<string, 'crow' | 'ticket_swarm' | 'passenger'> = {
  crow: 'crow',
  ticket_swarm: 'ticket_swarm',
  passenger: 'passenger',
};
const FIGURE_TINT_AMOUNT = 0.7;
/** Chân hình Bơ nằm dưới tâm vòng sáng nửa chiều cao của nó (hình có gốc ở chân). */
const BO_FIGURE_FEET = 0.5;
const COLOR_SPARK = 0xfff2b0;
const SPARK_RADIUS = 6;
const COLOR_TICKET = 0xf0e6c8;
const TICKET_W = 22;
const TICKET_H = 12;
const SWARM_BODY_ALPHA = 0.25;
const TICKET_HALF_TURN = 0.5;
const SPARK_SPREAD_PX = 24;
const SPARK_OFFSETS_X = [-SPARK_SPREAD_PX, 0, SPARK_SPREAD_PX];
const SPARK_RISE_PX = 160;
const SPARK_BODY_FRACTION = 0.5;
const ENEMY_ASLEEP_ALPHA = 0.85;
const COLOR_SHIELD = 0x7fb8ff;
const COLOR_SHIELD_PARRY = 0xffffff;
const SHIELD_ALPHA = 0.35;
const SHIELD_PARRY_ALPHA = 0.8;
const SHIELD_W = 26;
const SHIELD_H = 130;
const SHIELD_GAP = 4;
const COLOR_DUMMY_STAGGER = 0x5a4a6a;
const COLOR_DUMMY = 0x8a6f9e;
const COLOR_DUMMY_FLASH = 0xffffff;
const COLOR_DUMMY_TELEGRAPH = 0xff9a3c;
const COLOR_SLASH = 0xfff2b0;
const COLOR_LANTERN_BEAM = 0xffb347;
const COLOR_HURT_ZONE = 0xff4040;
const SLASH_ALPHA = 0.55;
const HURT_ZONE_ALPHA = 0.16;
const DUMMY_DOWN_ALPHA = 0.25;
const INVULN_BLINK_TICKS = 4;
const INVULN_BLINK_ALPHA = 0.35;

/** `?postfx=1` bật hậu kỳ cả ở phòng không hình ảnh (cho test hậu kỳ trên nền phẳng). */
function wantsPostFxInPlain(): boolean {
  return new URLSearchParams(window.location.search).get('postfx') === '1';
}

/** `?lut=0..1` đặt `lutBlend` khi khởi động (FR8); vắng hoặc không phải số thì lấy từ dữ liệu. */
function lutBlendFromUrl(fallback: number): number {
  const raw = new URLSearchParams(window.location.search).get('lut');
  const n = raw === null || raw === '' ? Number.NaN : Number(raw);
  return Number.isNaN(n) ? fallback : n;
}

const ROOM_FILES = import.meta.glob('../../data/rooms/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, unknown>;

const musicCache = new Map<string, MusicSetData>();

/** Nhạc của khu, nạp một lần để `setMusic` nhận ra bản đang chơi. */
function zoneMusic(zoneId: string): MusicSetData {
  const { zone, music } = zoneBundle(zoneId);
  const set = musicCache.get(zone.music) ?? loadMusicSet(music, `${zone.music}.json`);
  musicCache.set(zone.music, set);
  return set;
}

let registryCache: RoomRegistry | null = null;

/** Các phòng của bản đồ Khu 1, dựng một lần cho cả phiên trang (F10a FR2). */
function worldRegistry(): RoomRegistry {
  if (registryCache) return registryCache;
  const byFile: Record<string, unknown> = {};
  for (const [path, raw] of Object.entries(ROOM_FILES)) byFile[path.split('/').pop() ?? path] = raw;
  registryCache = new RoomRegistry(loadWorldMap(worldMapJson), byFile);
  return registryCache;
}

const FIGHT_ACTIVE_STATES = ['intro', 'transition', 'fighting'];
const MS_PER_SECOND = 1000;

/** `?room=plain` chọn phòng thử không hình ảnh (F1b) cho test di chuyển và camera. */
function wantsPlainRoom(): boolean {
  const r = new URLSearchParams(window.location.search).get('room');
  return r === 'plain' || r === 'boss' || forcesPlain();
}

/** `?plain=1` ép mọi phòng của bản đồ vẽ hình khối (không parallax, đèn, mưa) để test chạy nhanh. */
function forcesPlain(): boolean {
  return new URLSearchParams(window.location.search).get('plain') === '1';
}

const SEEN_CAPTIONS_KEY = 'seenCaptions';
const LAST_ROOM_KEY = 'lastRoomBanner';
/** Nhịp hiện lời dẫn, tên phòng và đoạn kết (F22 FR7, FR8). */
const STORY = {
  bannerDelayS: 0.5,
  bannerS: 3.6,
  bannerFadeS: 0.9,
  ending: { delayS: 1.5, minShowS: 17, fadeS: 1.8, leavePx: 700 },
};

/** Độ hiện 0..1 của một đoạn dài `totalS` giây, mờ vào và mờ ra `fadeS`. */
function fadeWindow(elapsedS: number, totalS: number, fadeS: number): number {
  return Math.max(0, Math.min(1, Math.min(elapsedS, totalS - elapsedS) / fadeS));
}

declare global {
  interface Window {
    __boot?: string;
    __player?: Player;
    __game?: {
      rig: CameraRig;
      letterbox: Letterbox;
      bo: CompanionBo;
      visuals?: {
        debug(): unknown;
        toCanvas(x: number, y: number): { x: number; y: number };
        avg(x: number, y: number, w: number, h: number): Promise<[number, number, number]>;
      };
      combat?: {
        dummies: TrainingDummy[];
        enemies: Enemy[];
        feedback: FeedbackDirector;
        world: CombatWorld;
        shake: CameraShake;
      };
      save?: { state: GameState; system: SaveSystem };
      bench?: BenchSystem;
      letters?: LetterSystem;
      growth?: {
        growth: Growth;
        effects: CharmEffects;
        journal: JournalHandle | null;
        litNooks(): string[];
      };
      trail?: { world: TrailWorld; seeds: DreamSeeds };
      moss?: { lanterns: Lantern[]; ailments: Ailments };
      world?: { roomId: string; session: SessionState; traveling(): boolean };
      pause?: { controller: PauseController; settings: Settings; ticks(): number };
      zone?: { machine: ZoneStateMachine; zoneId: string };
      boss?: { fight: BossFight; boss: Boss };
      sprites?: AdventureArt | null;
      story?: StoryDirector | null;
      figures?: { lam: FigureView; bo: FigureView; enemies: FigureView[]; legacyHidden(): boolean };
      audio?: WebAudioBackend;
      postfx?: {
        setLutBlend(t: number): void;
        setEnabled(name: PostFxName, on: boolean): void;
        active(): PostFxName[];
        lutBlend(): number;
        avg(x: number, y: number, w: number, h: number): Promise<[number, number, number]>;
        pixels(x: number, y: number, w: number, h: number): Promise<number[]>;
      };
    };
  }
}

/** Phòng bắt đầu (F1a): nạp phòng thử, tick vật lý cố định 60 Hz, chỉ vẽ trạng thái. */
export class MainScene extends Phaser.Scene {
  private player!: Player;
  private input$!: ActionInput;
  private pause = new PauseController(TICK_S, MAX_STEPS_PER_FRAME);
  private session!: SessionState;
  private registryOfRooms!: RoomRegistry;
  private roomTravel!: RoomTravel;
  private footsteps: FootstepTracker | null = null;
  private travelTuning!: RoomTravelTuning;
  private arrival: RoomArrival | null = null;
  private standalone = false;
  private traveling = false;
  private currentRoom!: RoomData;
  private settings!: Settings;
  private settingsTuning!: SettingsTuning;
  private gentleOn = false;
  private pauseMenu: PauseMenuHandle | null = null;
  private body!: Phaser.GameObjects.Rectangle;
  private mark!: Phaser.GameObjects.Rectangle;
  private rig!: CameraRig;
  private letterbox!: Letterbox;
  private watcher!: LetterboxZoneWatcher;
  private bo!: CompanionBo;
  private boView!: Phaser.GameObjects.Arc;
  private figures!: FigureSet;
  private lamFigure!: FigureView;
  private boFigure!: FigureView;
  private enemyFigures: FigureView[] = [];
  private art: AdventureArt | null = null;
  private trailArt: TrailArt | null = null;
  private trail!: TrailWorld;
  private dreams!: DreamSeeds;
  private relicRangePx = 0;
  private growth!: Growth;
  private charmEffects!: CharmEffects;
  private growthArt: GrowthArt | null = null;
  private nookArt: NookArt | null = null;
  private mossArt: MossArt | null = null;
  private duskArt: DuskArt | null = null;
  private whaleDepth = 'under';
  private readonly heardPhase = new WeakMap<Enemy, string>();
  private lanterns: Lantern[] = [];
  private lanternTuning!: LanternTuning;
  private ailments!: Ailments;
  private yawning = 0;
  private rising = 0;
  private journal: JournalHandle | null = null;
  /** Tin ngắn giữa màn hình (kỹ năng mới, thêm tim), dùng chỗ của tên phòng. */
  private toast: { text: string; hint: string; fromTick: number } | null = null;
  private mood!: RoomMood;
  private story: StoryDirector | null = null;
  private showBanner = false;
  private ending: HeldNote | null = null;
  /** Dòng "E: đã đọc", dựng lại sau khi có thể đã đổi phím. */
  private dismissLine: string | null = null;
  /** Đã kể đoạn kết trọn vẹn (hoặc vào phòng khi mọi thứ đã đủ sẵn). */
  private wholeEnding = false;
  private visuals: RoomVisuals | null = null;
  private postFx: PostFx | null = null;
  private frameMonitor: FrameMonitor | null = null;
  private lastFrameTimeMs: number | null = null;
  private tickCount = 0;
  private gameState = new GameState();
  private benchTuning!: BenchTuning;
  private benchSystem!: BenchSystem;
  private letterSystem!: LetterSystem;
  private letterViews: Phaser.GameObjects.Rectangle[] = [];
  private boGlowRangePx = 0;
  private zones!: ZoneStateMachine;
  private touch: TouchHandle | null = null;
  private fight: BossFight | null = null;
  private bossView: BossView | null = null;
  private audio: AudioDirector | null = null;
  private sfx: SfxPlayer | null = null;
  private inputBase!: InputMapData;
  private remapTuning!: RemapTuning;
  private keyCapture: KeyCapture | null = null;
  private capturingAction: Action | null = null;
  private keyMessageKey: string | null = null;
  private boWasGlowing = false;
  private audioBackend: WebAudioBackend | null = null;
  private zoneData!: ZoneData;
  private zoneId = '';
  private debugTransitionAtS: number | null = null;
  private applyZoneVisuals: () => void = () => {};
  private benches: { id: string; x: number; y: number }[] = [];
  private benchViews: Phaser.GameObjects.Rectangle[] = [];
  private benchHint: Phaser.GameObjects.Text | null = null;
  private vineHint: Phaser.GameObjects.Text | null = null;
  private saves!: SaveSystem;
  private combatWorld!: CombatWorld;
  private shake!: CameraShake;
  private dummies: TrainingDummy[] = [];
  private dummyViews: Phaser.GameObjects.Rectangle[] = [];
  private dummyZones: Phaser.GameObjects.Rectangle[] = [];
  private enemies: Enemy[] = [];
  private enemyViews: Phaser.GameObjects.Rectangle[] = [];
  private enemyZones: Phaser.GameObjects.Rectangle[] = [];
  private enemySparks: Phaser.GameObjects.Arc[][] = [];
  private enemyTickets: Phaser.GameObjects.Rectangle[][] = [];
  private slash!: Phaser.GameObjects.Rectangle;
  private shield!: Phaser.GameObjects.Rectangle;

  constructor() {
    super('Main');
  }

  preload(): void {
    const manifest = loadSpriteManifest(manifestJson, 'sprite_manifest.json');
    loadLutAssets(this, manifest);
    this.load.on('progress', (p: number) => setTitleProgress(p));
    if (wantsPlainRoom()) return;
    const { zoneId } = this.selection.room;
    loadVisualAssets(this, manifest, zoneId);
    loadSpriteActorAssets(this, spriteActors(), zoneId);
  }

  /** Phaser dùng lại một thể hiện scene khi `restart`: dọn mọi trạng thái của phòng cũ (F10a). */
  init(data?: Partial<RoomArrival>): void {
    this.arrival = data?.roomId ? { ...data, roomId: data.roomId } : null;
    this.pause = new PauseController(TICK_S, MAX_STEPS_PER_FRAME);
    this.traveling = false;
    this.letterViews = [];
    this.benchViews = [];
    this.benchHint = null;
    this.vineHint = null;
    this.dummyViews = [];
    this.dummyZones = [];
    this.enemyViews = [];
    this.enemyFigures = [];
    this.enemyZones = [];
    this.enemySparks = [];
    this.enemyTickets = [];
    this.visuals = null;
    this.art = null;
    this.story = null;
    this.trailArt = null;
    this.growthArt = null;
    this.nookArt = null;
    this.mossArt = null;
    this.yawning = 0;
    this.rising = 0;
    this.journal = null;
    this.toast = null;
    this.ending = null;
    this.dismissLine = null;
    this.wholeEnding = false;
    this.postFx = null;
    this.fight = null;
    this.bossView = null;
    this.audio = null;
    this.sfx = null;
    this.frameMonitor = null;
    this.lastFrameTimeMs = null;
    this.footsteps = null;
    this.boWasGlowing = false;
    this.audioBackend = null;
    this.touch = null;
    this.pauseMenu = null;
    this.tickCount = 0;
    this.debugTransitionAtS = null;
    this.applyZoneVisuals = () => {};
    this.openSession();
    this.selection = this.selectRoom();
  }

  /** Phiên và phòng sắp vào phải biết trước `preload` để chỉ nạp hình của khu đó (F30). */
  private openSession(): void {
    // Nạp tiến trình đã lưu (F5a FR4); `?newgame=1` xóa save trước (FR5).
    this.saves = new SaveSystem(window.localStorage);
    let session = this.registry.get(SESSION_KEY) as SessionState | undefined;
    if (!session) {
      if (new URLSearchParams(window.location.search).get('newgame') === '1') this.saves.clear();
      const state = new GameState();
      const saved = this.saves.load();
      if (saved) state.import(saved);
      session = new SessionState(state);
      this.registry.set(SESSION_KEY, session);
    }
    this.session = session;
    this.gameState = session.state;
    this.registryOfRooms = worldRegistry();
    this.travelTuning = loadRoomTravelTuning(roomTravelJson);
  }

  create(): void {
    window.__boot = t('ui.boot.title'); // móc kiểm tra cho e2e
    const sel = this.selection;
    const room = sel.room;
    const plain = sel.plain;
    this.standalone = sel.standalone;
    this.currentRoom = room;
    const moods = loadAtmosphere(atmosphereJson);
    this.mood = moods.rooms[room.id] ?? moods.fallback;
    this.startStory(room);
    // Bùa và cấp rèn ghi vào bản sao sống, không đụng dữ liệu gốc (ADR 014).
    const base = {
      player: loadPlayerTuning(tuningJson),
      combat: loadCombatTuning(combatJson),
      trail: loadTrailTuning(trailJson),
    };
    const { player: tuning, combat, trail: trailTuning } = cloneTunings(base);
    this.growth = new Growth(loadGrowth(growthJson), this.gameState, base, {
      player: tuning,
      combat,
      trail: trailTuning,
    });
    this.inputBase = validateInputMap(inputJson);
    this.remapTuning = loadRemapTuning(remapJson, 'remap_tuning.json');
    this.settingsTuning = loadSettingsTuning(settingsTuningJson);
    this.settings = new Settings(window.localStorage, this.settingsTuning, {
      map: this.inputBase,
      tuning: this.remapTuning,
    });
    this.settings.load();
    this.input$ = new ActionInput(
      applyKeyBindings(this.inputBase, this.settings.data.keyBindings, this.remapTuning),
    );
    this.keyCapture = new KeyCapture(new Set(this.remapTuning.reservedKeys));
    this.capturingAction = null;
    this.keyMessageKey = null;
    this.benchTuning = loadBenchTuning(benchJson, 'bench_tuning.json');
    const solids = new SolidWorld([...room.solids]);
    this.player = new Player(
      tuning,
      this.input$,
      solids,
      room.spawn,
      combat,
      this.benchTuning,
      loadMistStepTuning(mistJson, 'mist_step_tuning.json'),
      loadDoubleJumpTuning(doubleJumpJson),
      loadVineTuning(vineJson),
    );
    this.player.abilityProvider = (id) => this.gameState.abilities.has(id);
    this.player.onDied = () => eventBus.emit('playerDied');
    this.player.respawnRedirect = () => {
      const to = this.respawnRoomId();
      if (to === null) return false;
      this.startTravel({ roomId: to, respawn: true });
      return true;
    };
    this.footsteps = new FootstepTracker(
      loadFootstepTuning(footstepJson, 'footstep_tuning.json'),
      room.surfaces,
    );
    this.roomTravel = new RoomTravel(
      this.standalone ? [] : room.exits,
      this.travelTuning.graceS,
      () => this.asleep(),
    );
    this.dummies = room.dummies.map(
      (d) => new TrainingDummy(d.id, d.x, d.y, combat.dummy, d.attacks),
    );
    const feedback = new FeedbackDirector(eventBus);
    this.shake = new CameraShake(eventBus);
    const flocks = new Map<string, Flock>();
    this.enemies = room.enemies.map((en) => {
      let flock: Flock | undefined;
      if (en.flock !== undefined) {
        flock = flocks.get(en.flock) ?? new Flock();
        flocks.set(en.flock, flock);
      }
      const enemy = createEnemy(en.id, en.kind, en.x, en.y, flock);
      const ground = groundAt(room.solids, en.x, en.y);
      const walks =
        enemy.behavior instanceof PassengerBehavior || enemy.behavior instanceof RotStagBehavior;
      if (ground && walks) {
        const half = enemy.body.w * 0.5;
        enemy.ground = { min: ground.x + half, max: ground.x + ground.w - half };
      }
      this.placeOnWater(room, enemy);
      return enemy;
    });
    // Trạng thái khu (F6a): một nguồn sự thật; người nghe chỉ đọc qua sự kiện.
    const zoneData = zoneBundle(room.zoneId).zone;
    this.zoneData = zoneData;
    this.zoneId = room.zoneId;
    this.zones = new ZoneStateMachine(eventBus);
    for (const z of ALL_ZONES) this.zones.register(z.zoneId, z.transitionDurationS);
    if (zoneData.zoneId !== room.zoneId)
      this.zones.register(room.zoneId, zoneData.transitionDurationS);
    this.zones.import(this.gameState.zones);
    const zoneParam = new URLSearchParams(window.location.search).get('zone');
    if (zoneParam === 'asleep') this.zones.forceState(room.zoneId, ZoneState.ASLEEP);
    if (zoneParam === 'transition') this.debugTransitionAtS = zoneData.debugTransitionDelayS;
    const applyZone = (blend: number): void => {
      this.postFx?.setLutBlend(blend);
      this.visuals?.setZoneBlend(blend, zoneData);
    };
    eventBus.on('zoneBlendChanged', (id, blend) => {
      if (id === room.zoneId) applyZone(blend);
    });
    eventBus.on('zoneStateChanged', (id, _from, to) => {
      if (id === room.zoneId && to === ZoneState.ASLEEP) this.startEnding();
      if (id !== room.zoneId || to !== ZoneState.TRANSITIONING) return;
      for (const en of this.enemies) en.setMode('asleep');
    });
    if (this.zones.getState(room.zoneId) === ZoneState.ASLEEP) {
      for (const en of this.enemies) en.setMode('asleep');
    }
    // Khu Mất ngủ giữ nguyên mặc định (và `?lut=`); chỉ áp khi nạp vào khu đã ngủ.
    this.startAudio(eventBus, room.zoneId);
    this.applyZoneVisuals = () => {
      const blend = this.zones.getBlend(room.zoneId);
      if (blend > 0) applyZone(blend);
      else this.visuals?.setZoneBlend(blend, zoneData);
    };
    for (const en of this.enemies) {
      en.onAggroChanged = (who, aggro) => eventBus.emit('enemyAggroChanged', who, aggro);
    }
    for (const en of this.enemies) en.onSlept = () => this.onEnemySlept(en);
    this.combatWorld = new CombatWorld(
      this.player,
      [...this.dummies, ...this.enemies],
      combat,
      feedback,
    );
    this.charmEffects = new CharmEffects(this.growth.data.effects, this.player, (id) =>
      this.growth.wears(id),
    );
    this.combatWorld.extra = this.charmEffects;
    this.combatWorld.warded = () => this.charmEffects.sporeProof;
    this.setupMoss(room);
    this.setupBoss(room, eventBus, plain);
    attachBossAftermath(eventBus, this.zones, this.gameState, {
      zoneId: room.zoneId,
      ability: zoneData.ability,
    });
    this.benchSystem = new BenchSystem(
      room.benches,
      this.benchTuning,
      this.player,
      this.enemies,
      () => this.combatWorld.resetTargets(),
      this.gameState,
      this.saves,
      eventBus,
      this.zones,
    );
    this.benches = room.benches;
    this.letterSystem = new LetterSystem(
      room.letters,
      loadLetters(lettersJson, hasKey),
      loadLetterTuning(letterTuningJson),
      this.gameState,
      eventBus,
    );
    this.relicRangePx = trailTuning.relicRangePx;
    this.dreams = new DreamSeeds(
      room.trail.seeds,
      trailTuning,
      this.gameState,
      combat.maxHealth,
      this.player.health,
    );
    this.dreams.bonusHearts = () => this.growth.bonusHearts;
    this.dreams.refreshHearts();
    const start = this.placeLam(room, sel.entryId);
    this.trail = new TrailWorld(room.trail, solids, trailTuning, room.heightPx, this.player);
    window.__player = this.player;
    this.wholeEnding = this.allFound();

    const camTuning = loadCameraTuning(cameraJson);
    const boTuning = loadCompanionTuning(boJson);
    const bounds = { x: 0, y: 0, w: room.widthPx, h: room.heightPx };
    this.rig = new CameraRig(camTuning, bounds, new CameraZones(room.cameraZones), {
      x: start.x,
      y: start.y,
    });
    this.letterbox = new Letterbox(camTuning);
    this.watcher = new LetterboxZoneWatcher(eventBus);
    const detachLetterbox = this.letterbox.attach(eventBus);
    this.bo = new CompanionBo(boTuning, {
      x: start.x,
      y: start.y + boTuning.followOffsetY,
    });
    window.__game = { rig: this.rig, letterbox: this.letterbox, bo: this.bo };
    if (!this.scene.isActive('Letterbox')) this.scene.launch('Letterbox');
    if (!this.scene.isActive('Hud')) this.scene.launch('Hud');
    if (this.arrival && this.travelTuning.fadeInS > 0) {
      this.cameras.main.fadeIn(this.travelTuning.fadeInS * MS_PER_SECOND, 0, 0, 0);
    }
    const detach = attachBrowserInput(this.input$);
    const touch: TouchHandle | null = wantsTouchControls()
      ? attachTouchControls(this.input$, document, () => this.togglePauseFromButton())
      : null;
    this.touch = touch;
    const detachTouch = (): void => touch?.();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      detachLetterbox();
      eventBus.clear();
      this.shake.detach();
      detach();
      detachTouch();
    });

    if (plain) {
      this.drawPlainRoom(room);
      window.__game = { rig: this.rig, letterbox: this.letterbox, bo: this.bo };
    } else {
      const manifest = loadSpriteManifest(manifestJson, 'sprite_manifest.json');
      const flags = this.effectiveFlags();
      const visuals = new RoomVisuals(
        this,
        room,
        loadParallaxTuning(
          zoneBundle(room.zoneId).parallax,
          Object.keys(manifest.sprites),
          zoneBundle(room.zoneId).parallaxFile,
        ),
        loadLightTuning(lightJson, 'light_tuning.json'),
        loadRainTuning(rainJson, 'rain_tuning.json'),
        flags,
        manifest,
        { x: start.x, y: room.spawn.y },
        this.mood,
      );
      this.visuals = visuals;
      window.__game = {
        rig: this.rig,
        letterbox: this.letterbox,
        bo: this.bo,
        visuals: {
          debug: () => visuals.debug(),
          toCanvas: (x, y) => visuals.toCanvas(this.rig, x, y),
          avg: (x, y, w, h) => visuals.avg(x, y, w, h),
        },
      };
    }
    this.body = this.add
      .rectangle(0, 0, tuning.bodyWidthPx, tuning.bodyHeightPx, COLOR_PLAYER)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH_PLAYER)
      .setVisible(false);
    this.mark = this.add
      .rectangle(0, 0, FACING_MARK_W, FACING_MARK_H, COLOR_FACING)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH_PLAYER)
      .setVisible(false);
    this.boGlowRangePx = boTuning.glowRangePx;
    this.boView = this.add
      .circle(0, 0, boTuning.radiusPx, COLOR_BO)
      .setAlpha(BO_ALPHA)
      .setDepth(DEPTH_PLAYER)
      .setVisible(false);
    this.dummyViews = this.dummies.map((d) =>
      this.add
        .rectangle(d.body.x, d.body.y, d.body.w, d.body.h, COLOR_DUMMY)
        .setOrigin(0.5, 1)
        .setDepth(DEPTH_PLAYER),
    );
    this.enemyViews = this.enemies.map((en) =>
      this.add
        .rectangle(en.body.x, en.body.y, en.body.w, en.body.h, COLOR_ENEMY)
        .setOrigin(0.5, 1)
        .setDepth(DEPTH_PLAYER)
        .setVisible(false),
    );
    this.figures = loadFigureSet(figuresJson);
    this.lamFigure = new FigureView(this, this.figures, this.figures.figures.lam, DEPTH_PLAYER);
    this.boFigure = new FigureView(this, this.figures, this.figures.figures.bo, DEPTH_PLAYER);
    this.enemyFigures = this.enemies.map(
      (en) =>
        new FigureView(
          this,
          this.figures,
          this.figures.figures[ENEMY_FIGURE[en.data.id] ?? 'passenger'],
          DEPTH_PLAYER,
        ),
    );
    if (!plain) {
      this.art = new AdventureArt(
        this,
        spriteActors(),
        this.mood,
        this.enemies,
        room.benches,
        (x) => groundAt(room.solids, x, room.spawn.y)?.y ?? room.spawn.y,
      );
      const skin = zoneSkin(this.zoneId);
      this.trailArt = new TrailArt(
        this,
        room.trail,
        this.trail,
        this.dreams,
        this.art.effects,
        skin,
      );
      if (room.trail.waters.length > 0)
        this.duskArt = new DuskArt(this, room, this.trail, this.enemies, this.art.effects, {
          floorY: room.spawn.y,
          sleeper: this.fight === null && room.boss ? room.boss : null,
          tint: this.mood.skyTint,
        });
      this.growthArt = new GrowthArt(this, room.trail.charms, this.charmEffects, this.art.effects);
      this.nookArt = new NookArt(this, room.solids, room.trail.charms);
      if (this.lanterns.length + room.trail.hooks.length > 0)
        this.mossArt = new MossArt(
          this,
          this.lanterns,
          room.trail.hooks,
          this.enemies,
          room.solids,
          this.art.effects,
          skin,
        );
      this.mossArt?.setLighting(this.effectiveFlags().lighting);
      this.art.setLighting(this.effectiveFlags().lighting);
      this.trailArt.setLighting(this.effectiveFlags().lighting);
    }
    this.enemyZones = this.enemies.map(() =>
      this.add
        .rectangle(0, 0, 1, 1, COLOR_HURT_ZONE, HURT_ZONE_ALPHA)
        .setOrigin(0, 0)
        .setDepth(DEPTH_FX)
        .setVisible(false),
    );
    this.enemyTickets = this.enemies.map((en) => {
      if (!(en.behavior instanceof SwarmBehavior)) return [];
      const count = en.data.params['ticketCount'] ?? 0;
      return Array.from({ length: count }, () =>
        this.add.rectangle(0, 0, TICKET_W, TICKET_H, COLOR_TICKET).setDepth(DEPTH_FX),
      );
    });
    this.enemySparks = this.enemies.map(() =>
      SPARK_OFFSETS_X.map((dx) =>
        this.add
          .circle(0, 0, SPARK_RADIUS, COLOR_SPARK)
          .setDepth(DEPTH_FX)
          .setData('dx', dx)
          .setVisible(false),
      ),
    );
    this.dummyZones = this.dummies.map(() =>
      this.add
        .rectangle(0, 0, 1, 1, COLOR_HURT_ZONE, HURT_ZONE_ALPHA)
        .setOrigin(0, 0)
        .setDepth(DEPTH_FX)
        .setVisible(false),
    );
    this.slash = this.add
      .rectangle(0, 0, 1, 1, COLOR_SLASH, SLASH_ALPHA)
      .setOrigin(0, 0)
      .setDepth(DEPTH_FX)
      .setVisible(false);
    this.shield = this.add
      .rectangle(0, 0, SHIELD_W, SHIELD_H, COLOR_SHIELD, SHIELD_ALPHA)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH_FX)
      .setVisible(false);
    // `parrySucceeded` mang kẻ đánh (ADR 009); `CombatWorld` chỉ gọi callback, scene phát sự kiện.
    const gentleParam = new URLSearchParams(window.location.search).get('gentle');
    this.gentleOn =
      gentleParam === null ? this.settings.data.difficultyGentleNight : gentleParam === '1';
    this.combatWorld.setGentleNight(this.gentleOn);
    this.createPauseMenu();
    this.createJournal();
    this.combatWorld.onParried = (attacker) => {
      eventBus.emit('parrySucceeded', attacker);
      this.art?.onParry(this.player);
      this.charmEffects.onParried(attacker);
    };
    this.combatWorld.onTargetHit = () => {
      this.sfx?.play('hitLanded');
      this.art?.onHit(this.player, this.tickCount * TICK_S);
    };
    this.player.onCue = (id) => {
      this.sfx?.play(id);
      if (id === 'wingJump') this.art?.onWings(this.player);
    };
    this.wireTrail();
    this.wireGrowth(eventBus);
    const g = window.__game;
    if (g !== undefined) {
      g.sprites = this.art;
      g.story = this.story;
    }
    if (g !== undefined)
      g.figures = {
        lam: this.lamFigure,
        bo: this.boFigure,
        enemies: this.enemyFigures,
        legacyHidden: () =>
          !this.body.visible && !this.boView.visible && this.enemyViews.every((v) => !v.visible),
      };
    if (g !== undefined)
      g.combat = {
        dummies: this.dummies,
        enemies: this.enemies,
        feedback,
        world: this.combatWorld,
        shake: this.shake,
      };
    if (g !== undefined) {
      g.save = { state: this.gameState, system: this.saves };
      g.bench = this.benchSystem;
      g.letters = this.letterSystem;
      g.growth = {
        growth: this.growth,
        effects: this.charmEffects,
        journal: this.journal,
        litNooks: () => this.nookArt?.lit() ?? [],
      };
      g.trail = { world: this.trail, seeds: this.dreams };
      g.moss = { lanterns: this.lanterns, ailments: this.ailments };
      g.world = {
        roomId: this.currentRoom.id,
        session: this.session,
        traveling: () => this.traveling,
      };
      g.zone = { machine: this.zones, zoneId: this.zoneId };
      if (this.fight) g.boss = { fight: this.fight, boss: this.fight.boss };
      if (this.audioBackend) g.audio = this.audioBackend;
    }
    if (!plain || wantsPostFxInPlain()) this.attachPostFx();
    this.createFrameMonitor();
    this.applyZoneVisuals();
    this.syncView();
    hideTitle();
  }

  /** Tiếng và hình của vật cản, hạt mơ (F23 FR10). */
  private wireTrail(): void {
    this.trail.damageFactor = () => this.combatWorld.damageTakenFactor;
    this.trail.ward = (kind) => this.charmEffects.ward(kind);
    this.player.fishProof = () => this.charmEffects.fishProof;
    this.trail.onHazard = (kind, at) => {
      if (kind === 'water') this.sfx?.play('splash');
      this.trailArt?.onHazard(kind, at, this.player.body.h);
    };
    this.trail.onSpring = (s) => {
      this.sfx?.play('springBounce');
      this.trailArt?.onSpring(s.x, s.y);
    };
    this.trail.onCrumble = () => this.sfx?.play('crumbleShake');
    this.dreams.onCollected = (seed, heart) => {
      this.sfx?.play(heart ? 'heartGained' : 'seedPickup');
      this.trailArt?.onSeed(seed.id, heart);
      this.growth.gainDust(this.growth.data.dust.perSeed);
      if (heart) this.showToast('ui.toast.heart');
    };
  }

  /** Đèn lồng, nụ dây leo, bào tử và đom đóm của Khu 2 (F30, F32). */
  private setupMoss(room: RoomData): void {
    this.lanternTuning = loadLanternTuning(lanternJson, 'lantern_tuning.json');
    const { lanterns, hooks } = room.trail;
    this.lanterns = lanterns.map(
      (d) =>
        new Lantern(
          d,
          this.lanternTuning,
          d.phase === undefined ? this.gameState.lanternsLit.has(d.id) : this.asleep(),
        ),
    );
    for (const l of this.lanterns) {
      this.combatWorld.addTarget(l);
      l.onKindled = () => this.onLanternLit(l);
    }
    this.ailments = new Ailments(this.lanternTuning, this.player, this.enemies);
    this.ailments.proof = () => this.charmEffects.sporeProof;
    this.player.hookProvider = (p) =>
      this.benchSystem.nearBench() !== null || this.letterSystem.reading !== null
        ? null
        : nearestHook(
            hooks,
            { x: p.body.x, y: p.body.y, h: p.body.h },
            p.facing,
            p.vineTuning!,
            p.lastHookId,
          );
  }

  /** Một ngọn đèn dọc đường vừa cháy: thưởng bụi, đủ cả khu thì tặng bùa (F30 FR3). */
  private onLanternLit(l: Lantern): void {
    this.sfx?.play('lampLit');
    this.art?.motion.feel('wonder');
    this.gameState.lanternsLit.add(l.id);
    this.growth.gainDust(this.lanternTuning.dust);
    const all = this.registryOfRooms.lanternsIn(this.zoneId);
    if (this.standalone || !all.every((id) => this.gameState.lanternsLit.has(id))) return;
    if (this.zoneData.lanternCharm !== '') this.takeCharm(this.zoneData.lanternCharm);
  }

  /** Tiếng ngáp khi có thêm một Nấm Ngáp mở miệng. */
  private stepYawns(): void {
    const n = this.enemies.filter(
      (e) => e.behavior instanceof YawnCapBehavior && e.behavior.influence !== null,
    ).length;
    if (n > this.yawning) this.sfx?.play('yawn');
    this.yawning = n;
  }

  /** Tiếng rễ trồi, mỗi đợt một lần (F31 FR4). */
  private stepRoots(): void {
    if (this.fight?.boss.data.dives) this.stepWhale(this.fight);
    if (this.fight?.boss.data.defeat !== 'lanterns') return;
    const n = this.fight.hazards.filter((h) => h.active).length;
    if (n > this.rising) this.sfx?.play('rootRise');
    this.rising = n;
  }

  /** Tiếng của Kình Ngư: gọi khi sắp trồi, nước phụt, giấy rơi (F34 FR5). */
  private stepWhale(fight: BossFight): void {
    const { depth } = fight.boss;
    if (depth === 'warning' && this.whaleDepth !== 'warning') this.sfx?.play('whaleCall');
    if (depth === 'rising' && this.whaleDepth === 'warning') this.sfx?.play('splash');
    this.whaleDepth = depth;
    const hot = fight.hazards.filter((h) => h.active);
    if (hot.length > this.rising)
      this.sfx?.play(hot[hot.length - 1]!.id.includes('_page_') ? 'pageFall' : 'spout');
    this.rising = hot.length;
  }

  /** Tiếng cá sủi bọt, nón bay và ghe lùi: mỗi lần vào thế báo đòn một tiếng (F33 FR4). */
  private stepWaterFolk(): void {
    for (const en of this.enemies) {
      const phase = (en.behavior as { phaseName?: string }).phaseName ?? '';
      const cue = en.stateName === 'restless' ? WATER_CUES[`${en.data.id}.${phase}`] : undefined;
      if (cue && this.heardPhase.get(en) !== phase) this.sfx?.play(cue);
      this.heardPhase.set(en, phase);
    }
  }

  /** Bùa, bụi mơ và áo đổi số tim (F26). */
  private wireGrowth(bus: EventBus): void {
    const { dust, giftBench, giftCharm } = this.growth.data;
    const baseReach = loadCombatTuning(combatJson).attacks[0].reachPx;
    const apply = (): void => {
      this.dreams.refreshHearts();
      const reach = this.player.combat!.attacks[0].reachPx / baseReach;
      this.art?.setBlade(this.gameState.forge.blade, reach);
    };
    this.growth.onChanged = apply;
    apply();
    bus.on('letterCollected', () => {
      this.growth.gainDust(dust.perPage);
      this.art?.motion.feel('joy');
    });
    bus.on('bossDefeated', () => {
      this.growth.gainDust(dust.boss);
      this.takeCharm(this.zoneData.charm);
    });
    bus.on('benchSat', (id) => {
      if (id === giftBench && this.takeCharm(giftCharm)) this.saveAtCamp();
    });
    this.charmEffects.onHealed = () => {
      this.sfx?.play('seedPickup');
      this.growthArt?.onHealed(this.player);
    };
    this.charmEffects.onWarded = () => this.growthArt?.onWarded(this.player);
    this.charmEffects.onBlade = () => this.sfx?.play('lanternSkill');
  }

  /** Ghe và cá ở yên trong vũng nước của mình; nón bay trong khoảng trống quanh nó (F33 FR4). */
  private placeOnWater(room: RoomData, enemy: Enemy): void {
    const { x, y } = enemy.home;
    const p = enemy.data.params;
    if (enemy.behavior instanceof LeafHatBehavior)
      enemy.box = openBox(room.solids, x, y, p['rangeXPx']!, p['rangeYPx']!);
    const pool = room.trail.waters.find((w) => x > w.x && x < w.x + w.w && Math.abs(y - w.y) <= 1);
    if (!pool) return;
    const half = enemy.body.w * 0.5;
    enemy.ground = { min: pool.x + half, max: pool.x + pool.w - half };
  }

  private onEnemySlept(en: Enemy): void {
    this.charmEffects.onSlept();
    this.sfx?.play('enemySleep');
    this.growth.gainDust(en.data.maxHealth * this.growth.data.dust.perEnemyHealth);
    this.growthArt?.onDust(en.body.x, en.body.y - en.body.h * 0.5);
  }

  /** Nhận bùa và hiện tên cùng tác dụng; false nếu đã có. */
  private takeCharm(id: string): boolean {
    if (!this.growth.acquire(id)) return false;
    this.sfx?.play('relicPickup');
    this.art?.motion.feel('joy');
    const key = this.growth.wears(id) ? 'ui.toast.charm_worn' : 'ui.toast.charm_full';
    this.showToast(`${id}.name`, `${t(`${id}.text`)} ${t(key)}`);
    return true;
  }

  private stepCharms(foot: { x: number; y: number }): void {
    for (const c of this.currentRoom.trail.charms) {
      if (this.growth.has(c.id)) continue;
      if (Math.hypot(foot.x - c.x, foot.y - c.y) > this.relicRangePx) continue;
      if (this.takeCharm(c.id)) this.growthArt?.onCharm(c);
    }
  }

  /** Đang ngồi trại thì mọi thay đổi được ghi ngay (F26 BR4). */
  private saveAtCamp(): void {
    if (!this.player.isSitting) return;
    const p = this.player;
    if (p.health && p.oil)
      this.gameState.player = { health: p.health.current, lampOil: p.oil.current };
    this.saves.save(this.gameState.export());
  }

  private createJournal(): void {
    const changed = (ok: boolean, cue: 'uiConfirm' | 'heartGained'): void => {
      if (!ok) return;
      this.sfx?.play(cue);
      this.saveAtCamp();
      this.renderJournal();
    };
    const journal = createJournal({
      onClose: () => this.setPaused(false),
      onCharm: (id) => {
        const g = this.growth;
        changed(g.wears(id) ? g.unequip(id) : g.equip(id), 'uiConfirm');
      },
      onForge: (b) => {
        if (!this.player.isSitting || !this.growth.forge(b)) return;
        this.player.health?.restoreFull(0);
        changed(true, 'heartGained');
      },
    });
    this.journal = journal;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => journal.dispose());
  }

  private renderJournal(): void {
    this.journal?.open(journalModel(this.growth, this.gameState, this.player.isSitting));
  }

  /** Mở sổ tay: dừng game (nếu chưa) và thay chỗ menu tạm dừng. */
  private openJournal(): void {
    if (!this.pause.paused) this.setPaused(true);
    if (!this.pause.paused) return;
    this.pauseMenu?.close();
    this.renderJournal();
  }

  /** Phím và tay cầm trong sổ tay: đi qua từng ô, bấm chém hoặc tương tác để chọn. */
  private stepJournal(): void {
    const j = this.journal;
    if (!j?.isOpen) return;
    const i = this.input$;
    if (i.justPressed('move_left') || i.justPressed('move_up')) j.move(-1);
    if (i.justPressed('move_right') || i.justPressed('move_down')) j.move(1);
    if (i.justPressed('attack') || i.justPressed('interact')) j.press();
  }

  /** Kỹ năng đặt trong phòng (miếu đom đóm): tới gần là nhận (F23 FR6). */
  private stepRelics(foot: { x: number; y: number }): void {
    for (const r of this.currentRoom.trail.relics) {
      if (this.gameState.abilities.has(r.ability)) continue;
      if (Math.hypot(foot.x - r.x, foot.y - r.y) > this.relicRangePx) continue;
      this.gameState.abilities.add(r.ability);
      this.sfx?.play('relicPickup');
      this.trailArt?.onRelic(r.x, r.y);
      this.showToast(`ui.toast.${r.ability}`);
    }
  }

  private asleep(): boolean {
    return this.zones.getState(this.zoneId) === ZoneState.ASLEEP;
  }

  /** Rừng ngủ và không còn gì để tìm (F24 FR8). */
  private allFound(): boolean {
    return (
      this.asleep() &&
      this.zoneSeeds().n >= this.zoneSeeds().total &&
      this.zonePages().n >= this.zonePages().total
    );
  }

  /** Hạt mơ và trang nhật ký của khu đang đứng (F30 FR9). */
  private zoneSeeds(): { n: number; total: number } {
    const ids = this.registryOfRooms.seedsIn(this.zoneId);
    return { n: ids.filter((id) => this.gameState.dreamSeeds.has(id)).length, total: ids.length };
  }

  private zonePages(): { n: number; total: number } {
    const pages = lettersJson.letters.filter((l) => l.zoneId === this.zoneId);
    return {
      n: pages.filter((l) => this.gameState.lettersCollected.has(l.id)).length,
      total: pages.length,
    };
  }

  /** Tắt đoạn kết khi hết giờ (để lời dẫn chỉ đường được nói) và mở đoạn kết trọn vẹn. */
  private stepEnding(): void {
    if (this.ending) {
      this.ending.step(TICK_S, this.player.body, this.input$.justPressed('interact'));
      if (this.ending.done) this.ending = null;
    }
    if (this.wholeEnding || this.letterSystem.reading !== null || !this.allFound()) return;
    this.wholeEnding = true;
    this.startEnding();
  }

  /** Đoạn kết ở lại tới khi bấm E hoặc Lam đi xa (F39). */
  private startEnding(): void {
    this.ending = new HeldNote({ x: this.player.body.x, y: this.player.body.y }, STORY.ending);
  }

  private dismissHint(): string {
    this.dismissLine ??= this.touch
      ? t('ui.hint.dismiss_touch')
      : t('ui.hint.dismiss').replace('{key}', this.boundKey('interact'));
    return this.dismissLine;
  }

  private roomHintLine(): string {
    if (this.standalone) return '';
    const found = new Set(
      this.letterSystem.pickups.filter((p) => p.collected).map((p) => p.letter.pickupId),
    );
    return roomHintText(
      roomHint(
        this.currentRoom,
        this.gameState.dreamSeeds,
        (id) => found.has(id),
        this.gameState.lanternsLit,
      ),
      t,
    );
  }

  private showToast(key: string, hint = ''): void {
    this.toast = { text: t(key), hint, fromTick: this.tickCount };
  }

  /** Dựng boss và trận đấu nếu phòng có boss và khu chưa ngủ (F7a FR12). */
  private setupBoss(room: RoomData, bus: EventBus, plain: boolean): void {
    if (!room.boss) return;
    if (this.zones.getState(room.zoneId) === ZoneState.ASLEEP) return;
    const data = loadBossData(zoneBundle(room.zoneId).boss, `${this.zoneData.boss}.json`);
    const shot = loadShots(shotsJson)[data.introShot];
    if (!shot) throw new Error(`cinematic_shots.json: thiếu ${data.introShot}`);
    const train = data.phases.some((p) => p.arena === 'train')
      ? new TrainSet(loadTrainSetData(trainJson, 'train_set.json'))
      : null;
    const boss = new Boss(data, room.boss.x, room.boss.y);
    this.combatWorld.addTarget(boss);
    const trial = data.defeat === 'lanterns' ? new LanternTrial(this.lanterns, boss) : null;
    if (trial)
      trial.onKindled = () => {
        this.sfx?.play('lampLit');
        this.art?.motion.feel('wonder');
      };
    boss.onFlinched = () => this.showToast('ui.toast.boss_flinch', t('ui.toast.boss_flinch_hint'));
    const fight = new BossFight({
      data,
      boss,
      shot,
      director: new CinematicDirector(),
      bus,
      world: this.combatWorld,
      lockInput: (on) => this.input$.setLocked(on),
      trigger: room.boss.trigger,
      groundY: room.boss.y,
      ...(train ? { train } : {}),
      ...(trial
        ? {
            trial,
            floorUnderPlayer: () =>
              floorBelow(room.solids, this.player.body.x, this.player.body.y) ?? room.boss!.y,
          }
        : {}),
      placePlayer: (pt) => {
        this.player.body.x = pt.x;
        this.player.body.y = pt.y;
        this.player.vx = 0;
        this.player.vy = 0;
        // Cắt camera theo Lam để không lia qua cả phòng (letterbox che cú cắt).
        this.rig.x = pt.x;
        this.rig.y = pt.y - this.player.body.h;
      },
      fallPlayer: (damage) => {
        this.player.takeHit(
          {
            damage,
            knockbackPxS: 0,
            hitStopS: 0,
            shakeStrength: 0,
            parryable: false,
            grantsOil: false,
            ownerId: 'train',
            faction: 'enemy',
            swingId: newSwingId(),
          },
          1,
          this.combatWorld.damageTakenFactor,
        );
      },
    });
    fight.onFightingChanged = (on) => this.audio?.setBossFight(on);
    fight.onDefeated = () => bus.emit('bossDefeated', data.id);
    this.fight = fight;
    this.bossView = new BossView(
      this,
      boss,
      fight,
      train,
      plain ? null : { secondS: data.secondS, lit: this.effectiveFlags().lighting },
    );
  }

  /** Nhạc phân lớp (F6b FR7); `?audio=0` hoặc trình duyệt không có Web Audio thì bỏ qua. */
  private startAudio(bus: EventBus, zoneId: string): void {
    if (new URLSearchParams(window.location.search).get('audio') === '0') return;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor === undefined) return;
    const music = zoneMusic(zoneId);
    // Backend sống ở registry: đổi phòng không dựng lại AudioContext, nhạc không ngắt (F10a FR6).
    let backend = this.registry.get(AUDIO_BACKEND_KEY) as WebAudioBackend | undefined;
    if (!backend) {
      backend = new WebAudioBackend(new Ctor(), music);
      this.registry.set(AUDIO_BACKEND_KEY, backend);
    }
    backend.setMusic(music);
    const director = new AudioDirector(backend, music, this.zones.getState(zoneId));
    bus.on('zoneStateChanged', (id, _from, to) => {
      if (id === zoneId) director.setZoneState(to as ZoneStateValue);
    });
    bus.on('enemyAggroChanged', () => {
      director.setAggroCount(this.enemies.filter((e) => e.aggro).length);
    });
    this.audioBackend = backend;
    director.setUserMusicVolume(this.settings.data.musicVolume, 0);
    this.audio = director;
    // Bus SFX (F12): dùng lại sự kiện toàn cục sẵn có, không thêm sự kiện mới (ADR 009).
    const sfx = new SfxPlayer(backend, loadSfxBank(sfxJson, 'sfx_bank.json'));
    sfx.setUserSfxVolume(this.settings.data.sfxVolume);
    wireSfxToEventBus(bus, sfx);
    this.sfx = sfx;
  }

  /** Gắn chuỗi hậu kỳ lên camera thế giới (FR7); Letterbox và UI ở camera khác nên không bị ảnh hưởng. */
  private attachPostFx(): void {
    const manifest = loadSpriteManifest(manifestJson, 'sprite_manifest.json');
    const tuning = loadPostFxTuning(postFxJson, Object.keys(manifest.luts), 'postfx_tuning.json');
    const flags = this.effectiveFlags();
    const cam = this.cameras.main;
    const fx = new PostFx(
      cam.filters.external,
      flags,
      createPostFxFactories(this.game, cam, tuning),
      lutBlendFromUrl(tuning.lutBlend),
    );
    this.postFx = fx;
    const game = window.__game;
    if (game !== undefined) {
      game.postfx = {
        setLutBlend: (t) => fx.setLutBlend(t),
        setEnabled: (n, on) => fx.setEnabled(n, on),
        active: () => fx.active(),
        lutBlend: () => fx.lutBlend,
        avg: (x, y, w, h) => snapshotAvg(this.game, x, y, w, h),
        pixels: async (x, y, w, h) => Array.from(await snapshotPixels(this.game, x, y, w, h)),
      };
    }
  }

  override update(timeMs: number, deltaMs: number): void {
    if (prologueOpen()) {
      // Đang kể chuyện mở đầu (F38 FR5): mô phỏng đứng yên, chỉ nhạc chạy.
      this.lastFrameTimeMs = null;
      this.audio?.update();
      return;
    }
    if (this.pause.paused) {
      // Lam không bước nên `ActionInput.tick()` không chạy: tự chốt để bắt lần bấm `pause` kế tiếp.
      pollGamepad(this.input$);
      this.input$.tick();
      this.stepJournal();
      if (this.input$.justPressed('pause')) this.setPaused(false);
      this.syncView();
      return;
    }
    // `deltaMs` của Phaser bị làm mượt về ~1/60 s nên không phản ánh khung chậm: đo bằng hiệu `time`.
    if (this.lastFrameTimeMs !== null) this.monitorFrame(timeMs - this.lastFrameTimeMs);
    this.lastFrameTimeMs = timeMs;
    this.pause.feed(deltaMs / MS_PER_S);
    while (this.pause.takeTick()) {
      pollGamepad(this.input$);
      this.trail.before(TICK_S);
      this.combatWorld.step(TICK_S);
      this.trail.after();
      this.ailments.step(TICK_S);
      this.stepYawns();
      this.stepWaterFolk();
      const journalRequested = this.player.isSitting && this.input$.justPressed('attack');
      const pauseRequested = this.input$.justPressed('pause');
      this.shake.step(TICK_S);
      const b = this.player.body;
      this.rig.override = this.fight?.cameraPose() ?? null;
      this.rig.step(TICK_S, {
        x: b.x,
        y: b.y,
        facing: this.player.facing,
        bodyHeightPx: b.h,
      });
      this.rig.zoomOverride = this.player.isSitting ? this.benchTuning.sitZoom : null;
      this.bo.curl(
        this.player.stateName === 'dozing_bench'
          ? { dx: this.benchTuning.lapOffsetX, dy: this.benchTuning.lapOffsetY }
          : null,
      );
      this.dreams.step(b);
      this.stepRelics(b);
      this.stepCharms(b);
      const nearLetter = this.letterSystem.nearestUncollected(
        { x: b.x, y: b.y },
        this.boGlowRangePx,
      );
      this.bo.setGlowTarget(nearLetter ? 1 : 0);
      if (nearLetter && !this.boWasGlowing) this.sfx?.play('boGlow');
      this.boWasGlowing = nearLetter !== null;
      this.bo.step(TICK_S, { x: b.x, y: b.y, facing: this.player.facing });
      const travelReq = this.roomTravel.step(TICK_S, { x: b.x, y: b.y }, this.travelBlocked());
      if (travelReq) this.startTravel({ roomId: travelReq.toRoom, entryId: travelReq.toEntry });
      this.letterSystem.step(TICK_S, { x: b.x, y: b.y }, this.input$.justPressed('interact'));
      this.watcher.update(this.rig.activeZone);
      this.letterbox.step(TICK_S);
      this.zones.step(TICK_S);
      this.touch?.setDashVisible(this.gameState.abilities.has(MIST_STEP_ABILITY));
      this.fight?.step(TICK_S, {
        x: b.x,
        y: b.y,
        facing: this.player.facing,
        w: b.w,
        h: b.h,
        onFloor: this.player.onFloor,
      });
      this.stepRoots();
      this.story?.step(
        TICK_S,
        b.x,
        this.storyQuiet(),
        { y: b.y, asleep: this.asleep() },
        this.input$.justPressed('interact'),
      );
      this.stepEnding();
      this.audio?.setSitting(this.player.isSitting);
      this.audio?.update();
      if (this.debugTransitionAtS !== null && this.tickCount * TICK_S >= this.debugTransitionAtS) {
        this.debugTransitionAtS = null;
        this.zones.beginTransition(this.zoneId);
      }
      const stepCue = this.footsteps?.step({
        x: b.x,
        y: b.y,
        onFloor: this.player.onFloor,
        running: this.player.stateName === 'run',
      });
      if (stepCue) this.sfx?.play(stepCue);
      this.visuals?.tick(TICK_S);
      this.tickCount += 1;
      this.postFx?.setTick(this.tickCount);
      if (journalRequested) {
        this.openJournal();
        break;
      }
      if (pauseRequested) {
        this.setPaused(true);
        break;
      }
    }
    this.syncView();
  }

  /** Lời dẫn của phòng và tên phòng; phòng thử đứng riêng thì không có (F22 FR7). */
  private startStory(room: RoomData): void {
    this.showBanner = false;
    if (this.standalone) return;
    const seen =
      (this.registry.get(SEEN_CAPTIONS_KEY) as Set<string> | undefined) ?? new Set<string>();
    this.registry.set(SEEN_CAPTIONS_KEY, seen);
    this.story = new StoryDirector(loadCaptions(captionsJson, hasKey), room.id, seen);
    this.showBanner = this.registry.get(LAST_ROOM_KEY) !== room.id;
    this.registry.set(LAST_ROOM_KEY, room.id);
  }

  /** Lúc đọc thư, có cú máy, đánh trùm hoặc hiện đoạn kết thì lời dẫn nhường chỗ. */
  private storyQuiet(): boolean {
    return (
      this.letterSystem.reading !== null ||
      this.letterbox.barHeightPx() > 0 ||
      this.ending !== null ||
      (this.fight !== null && FIGHT_ACTIVE_STATES.includes(this.fight.state))
    );
  }

  private syncStory(): void {
    const c = this.story?.current ?? null;
    const key = c === null ? null : this.touch ? (c.touchKey ?? c.key) : c.key;
    this.registry.set(
      STORY_KEY,
      key === null
        ? null
        : {
            text: t(key),
            hint: this.dismissHint(),
            alpha: this.story!.opacity(),
            touch: this.touch !== null,
          },
    );
    const timeS = this.tickCount * TICK_S;
    const bannerAlpha = this.showBanner
      ? fadeWindow(timeS - STORY.bannerDelayS, STORY.bannerS, STORY.bannerFadeS)
      : 0;
    const toastAlpha = this.toast
      ? fadeWindow(timeS - this.toast.fromTick * TICK_S, STORY.bannerS, STORY.bannerFadeS)
      : 0;
    this.registry.set(
      BANNER_KEY,
      this.toast && toastAlpha > 0
        ? { text: this.toast.text, alpha: toastAlpha, hint: this.toast.hint }
        : { text: t(this.mood.titleKey), alpha: bannerAlpha, hint: this.roomHintLine() },
    );
    this.registry.set(ENDING_KEY, this.endingHud());
  }

  /** Đoạn kết sau khi rừng ngủ (F22 FR8): ở lại tới khi đọc xong (F39), không khóa điều khiển. */
  private endingHud(): EndingHud | null {
    if (!this.ending) return null;
    const count = (key: string, c: { n: number; total: number }): string =>
      t(key).replace('{n}', String(c.n)).replace('{total}', String(c.total));
    const whole = this.wholeEnding;
    const at = this.zoneData.endingKey;
    return {
      title: t(`${at}.${whole ? 'whole_title' : 'title'}`),
      lines: [
        t(`${at}.${whole ? 'whole_body' : 'body'}`),
        ...(whole ? [] : [t(`${at}.${this.touch ? 'skill_touch' : 'skill'}`)]),
        `${count('ui.ending.pages', this.zonePages())} · ${count('ui.ending.seeds', this.zoneSeeds())}`,
        this.dismissHint(),
      ],
      alpha: this.ending.alpha,
      touch: this.touch !== null,
    };
  }

  private selection!: ReturnType<MainScene['selectRoom']>;

  /** Chọn phòng cần dựng: đi qua cửa/hồi sinh, `?room=`, ghế cuối trong save, hoặc phòng đầu (F10a FR5, FR7). */
  private selectRoom(): {
    room: RoomData;
    plain: boolean;
    standalone: boolean;
    entryId: string | undefined;
  } {
    const reg = this.registryOfRooms;
    if (this.arrival) {
      return {
        room: reg.get(this.arrival.roomId),
        plain: forcesPlain(),
        standalone: false,
        entryId: this.arrival.entryId,
      };
    }
    const q = new URLSearchParams(window.location.search);
    const alias = q.get('room');
    if (alias === 'plain') {
      return {
        room: loadRoom(plainRoomJson, 'f01b_test_room.json'),
        plain: true,
        standalone: true,
        entryId: undefined,
      };
    }
    if (alias === 'boss') {
      return {
        room: loadRoom(bossRoomJson, 'f07_boss_arena.json'),
        plain: true,
        standalone: true,
        entryId: undefined,
      };
    }
    if (alias === 'f02a') {
      return {
        room: loadRoom(roomJson, 'f02a_test_room.json'),
        plain: false,
        standalone: true,
        entryId: undefined,
      };
    }
    if (alias !== null && alias !== '') {
      if (!reg.has(alias)) throw new Error(`?room=${alias}: không có phòng này trong bản đồ`);
      return {
        room: reg.get(alias),
        plain: forcesPlain(),
        standalone: false,
        entryId: q.get('entry') ?? undefined,
      };
    }
    const benchRoom =
      this.gameState.lastBenchId !== null ? reg.roomOfBench(this.gameState.lastBenchId) : null;
    return {
      room: benchRoom ?? reg.get(reg.map.startRoom),
      plain: forcesPlain(),
      standalone: false,
      entryId: undefined,
    };
  }

  /**
   * Đặt Lam khi vào phòng. Đi qua cửa: điểm vào, máu/dầu của phiên. Hồi sinh: ghế cuối (nếu ở phòng
   * này), đầy máu. Vào game có save: ghế cuối (F5b FR8). Trả điểm bắt đầu.
   */
  private placeLam(room: RoomData, entryId: string | undefined): { x: number; y: number } {
    const p = this.player;
    const bench = room.benches.find((b) => b.id === this.gameState.lastBenchId);
    if (bench) p.setRespawn(bench.x, bench.y);
    const place = (x: number, y: number): { x: number; y: number } => {
      p.body.x = x;
      p.body.y = y;
      return { x, y };
    };
    if (this.arrival?.respawn) {
      p.health?.restoreFull(0);
      p.oil?.restoreFull();
      return bench ? place(bench.x, bench.y) : place(room.spawn.x, room.spawn.y);
    }
    const entry = entryId === undefined ? undefined : room.entries.find((e) => e.id === entryId);
    if (entryId !== undefined && !entry)
      throw new Error(`${room.id}: không có điểm vào "${entryId}"`);
    if (entry) {
      p.facing = entry.facing;
      const v = this.session.vitals;
      if (this.arrival && v && p.health && p.oil) {
        p.health.current = Math.min(p.health.max, v.health);
        p.oil.current = Math.min(p.oil.max, v.lampOil);
      }
      return place(entry.x, entry.y);
    }
    if (this.arrival) return place(room.spawn.x, room.spawn.y);
    return this.applySavedStart(room);
  }

  /** Vào game có save: bắt đầu ở ghế cuối nếu phòng có ghế đó (F5b FR8). Trả điểm bắt đầu. */
  private applySavedStart(room: RoomData): { x: number; y: number } {
    const bench = room.benches.find((b) => b.id === this.gameState.lastBenchId);
    if (!bench) return { x: room.spawn.x, y: room.spawn.y };
    const p = this.player;
    p.body.x = bench.x;
    p.body.y = bench.y;
    p.setRespawn(bench.x, bench.y);
    const saved = this.gameState.player;
    if (saved && p.health && p.oil) {
      p.health.current = Math.min(p.health.max, saved.health);
      p.oil.current = Math.min(p.oil.max, saved.lampOil);
    }
    return { x: bench.x, y: bench.y };
  }

  /** Không đổi phòng khi đang đánh boss, khi input khóa hoặc đang đổi phòng (F10a FR3, F10b FR4). */
  private travelBlocked(): boolean {
    return (
      this.traveling ||
      this.input$.isLocked ||
      (this.fight !== null && FIGHT_ACTIVE_STATES.includes(this.fight.state))
    );
  }

  /** Phòng cần tới để hồi sinh khi ghế cuối (hoặc phòng đầu) không ở phòng này; null nếu hồi sinh tại chỗ. */
  private respawnRoomId(): string | null {
    if (this.standalone) return null;
    const reg = this.registryOfRooms;
    const benchRoom =
      this.gameState.lastBenchId !== null ? reg.roomOfBench(this.gameState.lastBenchId) : null;
    const target = benchRoom?.id ?? reg.map.startRoom;
    return target === this.currentRoom.id ? null : target;
  }

  /** Mờ dần, lưu trạng thái phiên (không ghi đĩa) rồi khởi động lại scene ở phòng đích. */
  private startTravel(arrival: RoomArrival): void {
    if (this.traveling) return;
    this.traveling = true;
    this.input$.setLocked(true);
    const go = (): void => {
      const p = this.player;
      this.gameState.zones = this.zones.export();
      this.session.vitals = { health: p.health?.current ?? 0, lampOil: p.oil?.current ?? 0 };
      this.scene.restart(arrival);
    };
    const ms = this.travelTuning.fadeOutS * MS_PER_SECOND;
    if (ms <= 0) go();
    else
      this.cameras.main.fadeOut(ms, 0, 0, 0, (_cam: unknown, progress: number) => {
        if (progress >= 1) go();
      });
  }

  /** Bật/tắt tạm dừng. Bật bị chặn khi input đang khóa (cú máy, chuyển pha). */
  private setPaused(on: boolean): void {
    if (on === this.pause.paused) return;
    const paused = this.pause.toggle(this.input$.isLocked);
    if (paused) this.pauseMenu?.open(this.currentMenuModel());
    else {
      this.dismissLine = null;
      this.keyCapture?.cancel();
      this.capturingAction = null;
      this.keyMessageKey = null;
      this.pauseMenu?.close();
      this.journal?.close();
      this.frameMonitor?.reset();
      this.lastFrameTimeMs = null;
    }
  }

  /** Nút ☰ cảm ứng: bật/tắt tạm dừng (bật bị chặn khi input khóa). */
  private togglePauseFromButton(): void {
    this.setPaused(!this.pause.paused);
  }

  /** Cờ hiệu lực: Settings + `?fx=`, trừ hiệu ứng đã tự tắt vì máy chậm (F16 Q4). */
  private effectiveFlags(): EffectFlags {
    const search = window.location.search;
    const forced = urlForcedEffects(search);
    const off = this.settings.data.autoOff.filter((n) => !(forced as Set<string>).has(n));
    return withoutEffects(resolveEffectFlags(this.settings.data.effects, search), off);
  }

  /** Bộ đo độ mượt (F16); chỉ có ở phòng nghệ thuật và khi không `?autofx=0`. */
  private createFrameMonitor(): void {
    if (this.visuals === null && this.postFx === null) return;
    if (new URLSearchParams(window.location.search).get('autofx') === '0') return;
    this.frameMonitor = new FrameMonitor(
      loadAutoQuality(autoQualityJson, 'auto_quality.json'),
      urlForcedEffects(window.location.search),
      this.settings.data.autoOff as EffectName[],
    );
  }

  /** Đẩy thời gian khung vào bộ đo; có hiệu ứng bị tắt thì lưu và áp dụng ngay (F16 FR5). */
  private monitorFrame(deltaMs: number): void {
    if (this.frameMonitor === null || !this.settings.data.autoEffects) return;
    const name = this.frameMonitor.push(deltaMs);
    if (name === null) return;
    if (!this.settings.data.autoOff.includes(name)) this.settings.data.autoOff.push(name);
    this.settings.save();
    this.applyEffectFlags();
  }

  /** Áp dụng ngay cờ hiệu ứng hiệu lực (Settings + `?fx=`), kể cả khi đang tạm dừng (F14 FR3). */
  private applyEffectFlags(): void {
    const flags = this.effectiveFlags();
    this.visuals?.setFlags(flags);
    this.art?.setLighting(flags.lighting);
    this.trailArt?.setLighting(flags.lighting);
    this.mossArt?.setLighting(flags.lighting);
    for (const name of POST_FX_ORDER) this.postFx?.setEnabled(name, flags[name]);
  }

  /** Lưu và áp dụng ngay bộ phím mới (F13 Q6), rồi vẽ lại menu. */
  private applyKeyBindings(bindings: Settings['data']['keyBindings']): void {
    this.settings.data.keyBindings = bindings;
    this.settings.save();
    this.input$.setMap(applyKeyBindings(this.inputBase, bindings, this.remapTuning));
    this.sfx?.play('uiConfirm');
    if (this.pause.paused) this.pauseMenu?.open(this.currentMenuModel());
  }

  /** Chờ một phím để gán cho `action` (F13 FR6, FR8). */
  private beginRebind(action: Action): void {
    this.keyMessageKey = null;
    this.capturingAction = action;
    this.keyCapture?.begin((r) => {
      this.capturingAction = null;
      if (r.kind === 'key') {
        const next = rebind(
          this.settings.data.keyBindings,
          action,
          r.code,
          this.inputBase,
          this.remapTuning,
        );
        if (next === null) this.keyMessageKey = 'ui.pause.keys_rejected';
        else {
          this.applyKeyBindings(next);
          return;
        }
      } else if (r.kind === 'rejected') this.keyMessageKey = 'ui.pause.keys_rejected';
      this.pauseMenu?.open(this.currentMenuModel());
    });
    this.pauseMenu?.open(this.currentMenuModel());
  }

  private currentMenuModel(): PauseMenuModel {
    const map = applyKeyBindings(this.inputBase, this.settings.data.keyBindings, this.remapTuning);
    const rows = this.remapTuning.remappable.map((action) => ({
      action,
      labelKey: keyActionLabelKey(action),
      keyText: keyLabel(map.actions[action].keys[0] ?? ''),
      capturing: this.capturingAction === action,
    }));
    return pauseMenuModel(this.settings.data, this.gentleOn, this.settingsTuning.volumeStep, {
      rows,
      messageKey: this.keyMessageKey,
    });
  }

  /** Menu tạm dừng (F9): đổi giá trị thì lưu ngay; Đêm Nhẹ và âm lượng nhạc áp dụng tức thì. */
  private createPauseMenu(): void {
    const menu = createPauseMenu({
      onResume: () => this.setPaused(false),
      onJournal: () => this.openJournal(),
      onVolume: (id, value) => {
        this.settings.data[id] = value;
        this.settings.save();
        if (id === 'sfxVolume') this.sfx?.setUserSfxVolume(value);
        this.sfx?.play('uiConfirm');
        if (id === 'musicVolume') {
          this.audio?.setUserMusicVolume(value, this.settingsTuning.volumeFadeS);
        }
      },
      onGentle: (on) => {
        this.gentleOn = on;
        this.settings.data.difficultyGentleNight = on;
        this.settings.save();
        this.combatWorld.setGentleNight(on);
      },
      onEffect: (name, on) => {
        this.settings.data.effects[name] = on;
        // Người chơi tự chọn: hiệu ứng thoát khỏi danh sách tự tắt và được ghim (F16 Q6).
        this.settings.data.autoOff = this.settings.data.autoOff.filter((n) => n !== name);
        this.frameMonitor?.pin(name);
        this.settings.save();
        this.applyEffectFlags();
        this.pauseMenu?.open(this.currentMenuModel());
      },
      onAutoEffects: (on) => {
        this.settings.data.autoEffects = on;
        if (!on) {
          this.settings.data.autoOff = [];
          this.frameMonitor?.clearAll();
        }
        this.frameMonitor?.reset();
        this.settings.save();
        this.applyEffectFlags();
        this.pauseMenu?.open(this.currentMenuModel());
      },
      onRebind: (action) => this.beginRebind(action),
      onKeysReset: () => {
        this.keyCapture?.cancel();
        this.capturingAction = null;
        this.keyMessageKey = null;
        this.applyKeyBindings({});
      },
    });
    this.pauseMenu = menu;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.keyCapture?.cancel();
      menu.dispose();
    });
    const g = window.__game;
    if (g !== undefined)
      g.pause = { controller: this.pause, settings: this.settings, ticks: () => this.tickCount };
  }

  /** Phong bì nhấp nhô ở chỗ thư chưa nhặt; đặt nội dung đang đọc vào registry cho HUD (F8 FR8). */
  private syncLetters(): void {
    const pickups = this.letterSystem.pickups;
    while (this.art === null && this.letterViews.length < pickups.length) {
      const p = pickups[this.letterViews.length]!;
      this.letterViews.push(
        this.add
          .rectangle(p.x, p.y, LETTER_W, LETTER_H, COLOR_LETTER)
          .setOrigin(0.5, 1)
          .setDepth(DEPTH_BENCH),
      );
    }
    const timeS = this.tickCount * TICK_S;
    this.letterViews.forEach((v, i) => {
      const p = pickups[i]!;
      v.setVisible(!p.collected);
      v.setPosition(p.x, p.y + LETTER_BOB_PX * Math.sin(timeS * LETTER_BOB_RATE));
    });
    const r = this.letterSystem.reading;
    this.registry.set(
      LETTER_READING_KEY,
      r && !this.player.isSitting
        ? {
            title: t(r.titleKey),
            body: t(r.bodyKey),
            touch: this.touch !== null,
            hint: this.dismissHint(),
          }
        : null,
    );
  }

  /** Vẽ ghế đá và gợi ý bấm `interact` khi lại gần (F5b FR9). */
  private syncBenches(): void {
    while (this.art === null && this.benchViews.length < this.benches.length) {
      const b = this.benches[this.benchViews.length]!;
      this.benchViews.push(
        this.add
          .rectangle(b.x, b.y, BENCH_W, BENCH_H, COLOR_BENCH)
          .setOrigin(0.5, 1)
          .setDepth(DEPTH_BENCH),
      );
    }
    this.benchHint ??= this.makeHint();
    const near = this.benchSystem.nearBench();
    this.benchHint.setText(this.player.isSitting ? this.journalHint() : t('ui.hint.sit'));
    this.benchHint.setVisible(near !== null);
    if (near)
      this.benchHint.setPosition(near.x, near.y - (this.art ? HINT_LIFT_PX : BENCH_H + HINT_GAP));
  }

  private makeHint(): Phaser.GameObjects.Text {
    return this.add
      .text(0, 0, '', {
        fontFamily: HUD_FONT,
        fontSize: `${HINT_FONT_PX}px`,
        color: COLOR_HINT,
        stroke: COLOR_HINT_STROKE,
        strokeThickness: HINT_STROKE_PX,
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH_BENCH);
  }

  /** Nụ hoa gần Lam: mở được thì nhắc nút, chưa có kỹ năng thì nói đang thiếu gì (F36 FR6). */
  private syncVineHint(ready: { x: number; y: number } | null, owned: boolean): void {
    const p = this.player;
    const spot =
      ready ??
      (owned || !p.vineTuning || p.isSitting
        ? null
        : nearestHook(
            this.currentRoom.trail.hooks,
            { x: p.body.x, y: p.body.y, h: p.body.h },
            p.facing,
            p.vineTuning,
          ));
    this.vineHint ??= this.makeHint();
    this.vineHint.setVisible(spot !== null);
    if (!spot) return;
    this.vineHint
      .setText(
        t(vineHintKey(owned, this.touch !== null)).replace('{key}', this.boundKey('interact')),
      )
      .setPosition(spot.x, spot.y - VINE_HINT_LIFT_PX);
  }

  private boundKey(action: 'attack' | 'interact'): string {
    const map = applyKeyBindings(this.inputBase, this.settings.data.keyBindings, this.remapTuning);
    return keyLabel(map.actions[action].keys[0] ?? '');
  }

  private journalHint(): string {
    if (this.touch) return t('ui.hint.journal_touch');
    return t('ui.hint.journal').replace('{key}', this.boundKey('attack'));
  }

  /** Phòng không hình ảnh (`?room=plain`): hình khối tạm như F1, cho test di chuyển và camera. */
  private drawPlainRoom(room: RoomData): void {
    const half = 0.5;
    this.add.rectangle(
      room.widthPx * half,
      room.heightPx * half,
      room.widthPx,
      room.heightPx,
      COLOR_PLAIN_BG,
    );
    for (const z of room.cameraZones) {
      const tint = z.letterbox ? COLOR_ZONE_CINEMA : z.bounds ? COLOR_ZONE_CAVE : COLOR_ZONE_WIDE;
      this.add.rectangle(z.rect.x, z.rect.y, z.rect.w, z.rect.h, tint, ZONE_ALPHA).setOrigin(0, 0);
    }
    for (const sd of room.solids) {
      this.add.rectangle(sd.x, sd.y, sd.w, sd.h, COLOR_PLAIN_SOLID).setOrigin(0, 0);
    }
  }

  /** Hình nộm, vệt chém, vùng báo hiệu và nhấp nháy bất khả xâm phạm (hình tạm, F3a). */
  private syncCombatView(): void {
    const hp = this.player.health;
    const blink =
      hp?.isInvulnerable === true && Math.floor(this.tickCount / INVULN_BLINK_TICKS) % 2 === 0;
    const alpha = blink ? INVULN_BLINK_ALPHA : 1;
    this.body.setAlpha(alpha);
    this.mark.setAlpha(alpha);
    const guarding = this.player.stateName === 'guard' || this.player.stateName === 'parry_success';
    this.shield.setVisible(guarding && this.art === null);
    if (guarding) {
      const open = this.player.parryWindowOpen || this.player.stateName === 'parry_success';
      const fb = this.player.body;
      this.shield
        .setPosition(fb.x + this.player.facing * (fb.w / 2 + SHIELD_GAP + SHIELD_W / 2), fb.y)
        .setFillStyle(
          open ? COLOR_SHIELD_PARRY : COLOR_SHIELD,
          open ? SHIELD_PARRY_ALPHA : SHIELD_ALPHA,
        );
    }
    const hb = this.player.activeHitbox;
    this.slash.setVisible(hb !== null && this.art === null);
    if (hb) {
      const lantern = this.player.stateName === 'lantern_cast';
      this.slash
        .setPosition(hb.rect.x, hb.rect.y)
        .setSize(hb.rect.w, hb.rect.h)
        .setFillStyle(lantern ? COLOR_LANTERN_BEAM : COLOR_SLASH, SLASH_ALPHA);
    }
    this.dummies.forEach((d, i) => {
      const view = this.dummyViews[i];
      const zone = this.dummyZones[i];
      if (!view || !zone) return;
      view.setPosition(d.body.x, d.body.y);
      const color =
        d.flashLeftS > 0
          ? COLOR_DUMMY_FLASH
          : d.staggered
            ? COLOR_DUMMY_STAGGER
            : d.attackPhase === 'telegraph'
              ? COLOR_DUMMY_TELEGRAPH
              : COLOR_DUMMY;
      view.setFillStyle(color, d.state === 'down' ? DUMMY_DOWN_ALPHA : 1);
      const box = d.hitbox;
      zone.setVisible(box !== null);
      if (box) zone.setPosition(box.rect.x, box.rect.y).setSize(box.rect.w, box.rect.h);
    });
  }

  /** Quái: hình khối, mờ dần khi ngủ thiếp, đốm sáng bay lên (hình tạm, F4a). */
  private syncEnemies(): void {
    this.enemies.forEach((en, i) => {
      const view = this.enemyViews[i];
      const zone = this.enemyZones[i];
      const sparks = this.enemySparks[i];
      if (!view || !zone || !sparks) return;
      const st = en.stateName;
      view.setPosition(en.body.x, en.body.y);
      const warning = en.behavior instanceof PassengerBehavior && en.behavior.phaseName === 'warn';
      const color =
        en.flashLeftS > 0
          ? COLOR_DUMMY_FLASH
          : st === 'asleep'
            ? COLOR_ENEMY_ASLEEP
            : warning
              ? COLOR_DUMMY_TELEGRAPH
              : COLOR_ENEMY;
      const alpha =
        st === 'dozing' ? 1 - en.dozingProgress : st === 'asleep' ? ENEMY_ASLEEP_ALPHA : 1;
      const swarm = en.behavior instanceof SwarmBehavior ? en.behavior : null;
      view.setFillStyle(color, swarm ? alpha * SWARM_BODY_ALPHA : alpha);
      this.enemyFigures[i]?.draw({
        x: en.body.x,
        y: en.body.y,
        box: { w: en.body.w, h: en.body.h },
        facing: en.facing,
        timeS: this.tickCount * TICK_S,
        motion: { moving: false, action: 'none', hurt: false },
        tint: color === COLOR_ENEMY ? null : { color, amount: FIGURE_TINT_AMOUNT },
        alpha,
        visible: st !== 'gone' && this.art === null,
      });
      const tickets = this.enemyTickets[i];
      if (swarm && tickets) {
        const offs = ticketOffsets(
          tickets.length,
          en.data.params['ticketRadiusPx'] ?? 0,
          swarm.swirlAngle,
        );
        tickets.forEach((t, k) => {
          const o = offs[k]!;
          t.setVisible(st !== 'gone' && this.art === null)
            .setPosition(en.body.x + o.x, en.body.y - en.body.h * TICKET_HALF_TURN + o.y)
            .setRotation(swarm.swirlAngle + k)
            .setAlpha(alpha);
        });
      }
      const box = en.hitbox;
      zone.setVisible(box !== null && this.art === null);
      if (box) zone.setPosition(box.rect.x, box.rect.y).setSize(box.rect.w, box.rect.h);
      const dozing = st === 'dozing' && this.art === null;
      for (const sp of sparks) {
        sp.setVisible(dozing);
        if (dozing) {
          sp.setPosition(
            en.body.x + (sp.getData('dx') as number),
            en.body.y - en.body.h * SPARK_BODY_FRACTION - en.dozingProgress * SPARK_RISE_PX,
          ).setAlpha(1 - en.dozingProgress);
        }
      }
    });
  }

  private syncView(): void {
    const b = this.player.body;
    this.body.setPosition(b.x, b.y);
    this.mark.setPosition(b.x + this.player.facing * FACING_MARK_W, b.y - b.h + FACING_MARK_Y);
    const ps = this.player.stateName;
    this.lamFigure.draw({
      x: b.x,
      y: b.y,
      box: { w: b.w, h: b.h },
      facing: this.player.facing,
      timeS: this.tickCount * TICK_S,
      motion: {
        moving: ps === 'run',
        action: ps.startsWith('attack')
          ? 'attack'
          : ps === 'guard' || ps === 'parry_success'
            ? 'guard'
            : ps === 'lantern_cast'
              ? 'cast'
              : 'none',
        hurt: ps === 'hurt',
      },
      tint: null,
      alpha: this.body.alpha,
      visible: !this.art,
    });
    this.boView.setPosition(this.bo.x, this.bo.y);
    const boBox = this.boView.displayWidth;
    this.boFigure.draw({
      x: this.bo.x,
      y: this.bo.y + boBox * BO_FIGURE_FEET,
      box: { w: boBox, h: boBox },
      facing: this.player.facing,
      timeS: this.tickCount * TICK_S,
      motion: { moving: false, action: 'none', hurt: false },
      tint: null,
      alpha: BO_ALPHA + (1 - BO_ALPHA) * this.bo.glow,
      visible: this.art === null,
    });
    this.boView
      .setScale(1 + this.bo.glow * BO_GLOW_SCALE)
      .setAlpha(BO_ALPHA + (1 - BO_ALPHA) * this.bo.glow);
    this.syncLetters();
    this.syncCombatView();
    this.syncEnemies();
    this.art?.sync({
      player: this.player,
      bo: this.bo,
      letters: this.letterSystem.pickups,
      timeS: this.tickCount * TICK_S,
      alpha: this.body.alpha,
      drowsy: this.ailments.drowsyLeftS > 0,
      surfing: this.trail.surfing !== null,
      uneasy: this.fight?.state === 'waiting',
    });
    this.duskArt?.sync(this.tickCount * TICK_S, this.player);
    const hook = this.player.reachableHook();
    const vineOwned = this.gameState.abilities.has(FIREFLY_VINE_ABILITY);
    this.mossArt?.sync(this.tickCount * TICK_S, this.player, hook, vineOwned);
    this.syncVineHint(hook, vineOwned);
    this.trailArt?.sync(this.tickCount * TICK_S, (id) => this.gameState.abilities.has(id));
    this.growthArt?.sync(
      this.tickCount * TICK_S,
      (id) => this.growth.has(id),
      this.growth.data.effects.moonRangePx,
    );
    this.nookArt?.sync(this.tickCount * TICK_S, (id) => this.growth.has(id));
    this.syncStory();
    this.bossView?.update(this.tickCount * TICK_S);
    const cam = this.cameras.main;
    cam.setZoom(this.rig.zoom);
    cam.centerOn(this.rig.x + this.shake.offsetX, this.rig.y + this.shake.offsetY);
    this.visuals?.render(this.rig, { x: b.x, y: b.y, facing: this.player.facing });
    this.registry.set(LETTERBOX_BAR_KEY, this.letterbox.barHeightPx());
    this.registry.set(HUD_SITTING_KEY, this.player.isSitting);
    this.syncBenches();
    const hp = this.player.health;
    const oil = this.player.oil;
    if (hp && oil) {
      const seeds = this.zoneSeeds();
      this.registry.set(HUD_KEY, {
        health: hp.current,
        maxHealth: hp.max,
        oil: oil.current,
        maxOil: oil.max,
        seeds: this.standalone ? null : seeds.n,
        seedTotal: seeds.total,
        dust: this.gameState.dreamDust,
      });
    }
  }
}
