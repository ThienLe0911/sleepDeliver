import Phaser from 'phaser';
import inputJson from '../../data/input_map.json';
import tuningJson from '../../data/player/player_tuning.json';
import cameraJson from '../../data/camera/camera_tuning.json';
import boJson from '../../data/companion/companion_bo.json';
import roomJson from '../../data/rooms/f01b_test_room.json';
import { eventBus } from '../autoload/event_bus';
import { CameraRig } from '../camera/camera_rig';
import { CameraZones } from '../camera/camera_zones';
import { Letterbox, LetterboxZoneWatcher } from '../camera/letterbox';
import { CompanionBo } from '../companion/companion_bo';
import { loadCameraTuning } from '../data_types/camera_tuning';
import { loadCompanionTuning } from '../data_types/companion_tuning';
import { t } from '../core/i18n/text';
import { ActionInput } from '../core/input/actions';
import { attachBrowserInput, pollGamepad } from '../core/input/browser_input';
import { attachTouchControls, wantsTouchControls } from '../core/input/touch_controls';
import { SolidWorld } from '../core/physics/solid_world';
import { validateInputMap } from '../data_types/input_map';
import { loadPlayerTuning } from '../data_types/player_tuning';
import { loadRoom } from '../data_types/room';
import { Player } from '../player/player';
import { LETTERBOX_BAR_KEY } from './letterbox_scene';

const TICK_S = 1 / 60;
const MAX_STEPS_PER_FRAME = 5;
const MS_PER_S = 1000;
const COLOR_BG = 0x4d4d4d;
const COLOR_SOLID = 0x4d5470;
const COLOR_PLAYER = 0xf2c230;
const HALF = 0.5;
const COLOR_ZONE_WIDE = 0x6688aa;
const COLOR_ZONE_CAVE = 0x222233;
const COLOR_ZONE_CINEMA = 0x884444;
const ZONE_ALPHA = 0.18;
const COLOR_BO = 0xffe9a0;
const BO_ALPHA = 0.9;
const COLOR_FACING = 0x2a2a2a;
const FACING_MARK_W = 12;
const FACING_MARK_H = 24;
const FACING_MARK_Y = 40;

declare global {
  interface Window {
    __boot?: string;
    __player?: Player;
    __game?: { rig: CameraRig; letterbox: Letterbox; bo: CompanionBo };
  }
}

/** Phòng bắt đầu (F1a): nạp phòng thử, tick vật lý cố định 60 Hz, chỉ vẽ trạng thái. */
export class MainScene extends Phaser.Scene {
  private player!: Player;
  private input$!: ActionInput;
  private accumulatorS = 0;
  private body!: Phaser.GameObjects.Rectangle;
  private mark!: Phaser.GameObjects.Rectangle;
  private rig!: CameraRig;
  private letterbox!: Letterbox;
  private watcher!: LetterboxZoneWatcher;
  private bo!: CompanionBo;
  private boView!: Phaser.GameObjects.Arc;

  constructor() {
    super('Main');
  }

  create(): void {
    const title = t('ui.boot.title');
    window.__boot = title; // móc kiểm tra cho e2e; nhãn chỉ hiện khi không có phòng

    const room = loadRoom(roomJson, 'f01a_test_room.json');
    const tuning = loadPlayerTuning(tuningJson);
    this.input$ = new ActionInput(validateInputMap(inputJson));
    this.player = new Player(tuning, this.input$, new SolidWorld(room.solids), room.spawn);
    window.__player = this.player;

    const camTuning = loadCameraTuning(cameraJson);
    const boTuning = loadCompanionTuning(boJson);
    const bounds = { x: 0, y: 0, w: room.widthPx, h: room.heightPx };
    this.rig = new CameraRig(camTuning, bounds, new CameraZones(room.cameraZones), {
      x: room.spawn.x,
      y: room.spawn.y,
    });
    this.letterbox = new Letterbox(camTuning);
    this.watcher = new LetterboxZoneWatcher(eventBus);
    const detachLetterbox = this.letterbox.attach(eventBus);
    this.bo = new CompanionBo(boTuning, {
      x: room.spawn.x,
      y: room.spawn.y + boTuning.followOffsetY,
    });
    window.__game = { rig: this.rig, letterbox: this.letterbox, bo: this.bo };
    this.scene.launch('Letterbox');
    const detach = attachBrowserInput(this.input$);
    const detachTouch = wantsTouchControls() ? attachTouchControls(this.input$) : (): void => {};
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      detachLetterbox();
      detach();
      detachTouch();
    });

    this.add.rectangle(
      room.widthPx * HALF,
      room.heightPx * HALF,
      room.widthPx,
      room.heightPx,
      COLOR_BG,
    );
    for (const z of room.cameraZones) {
      const tint = z.letterbox ? COLOR_ZONE_CINEMA : z.bounds ? COLOR_ZONE_CAVE : COLOR_ZONE_WIDE;
      this.add.rectangle(z.rect.x, z.rect.y, z.rect.w, z.rect.h, tint, ZONE_ALPHA).setOrigin(0, 0);
    }
    for (const s of room.solids) {
      this.add.rectangle(s.x, s.y, s.w, s.h, COLOR_SOLID).setOrigin(0, 0);
    }
    this.body = this.add
      .rectangle(0, 0, tuning.bodyWidthPx, tuning.bodyHeightPx, COLOR_PLAYER)
      .setOrigin(0.5, 1);
    this.mark = this.add
      .rectangle(0, 0, FACING_MARK_W, FACING_MARK_H, COLOR_FACING)
      .setOrigin(0.5, 1);
    this.boView = this.add.circle(0, 0, boTuning.radiusPx, COLOR_BO).setAlpha(BO_ALPHA);
    this.syncView();
  }

  override update(_time: number, deltaMs: number): void {
    this.accumulatorS += Math.min(deltaMs / MS_PER_S, MAX_STEPS_PER_FRAME * TICK_S);
    while (this.accumulatorS >= TICK_S) {
      pollGamepad(this.input$);
      this.player.step(TICK_S);
      const b = this.player.body;
      this.rig.step(TICK_S, {
        x: b.x,
        y: b.y,
        facing: this.player.facing,
        bodyHeightPx: b.h,
      });
      this.bo.step(TICK_S, { x: b.x, y: b.y, facing: this.player.facing });
      this.watcher.update(this.rig.activeZone);
      this.letterbox.step(TICK_S);
      this.accumulatorS -= TICK_S;
    }
    this.syncView();
  }

  private syncView(): void {
    const b = this.player.body;
    this.body.setPosition(b.x, b.y);
    this.mark.setPosition(b.x + this.player.facing * FACING_MARK_W, b.y - b.h + FACING_MARK_Y);
    this.boView.setPosition(this.bo.x, this.bo.y);
    const cam = this.cameras.main;
    cam.setZoom(this.rig.zoom);
    cam.centerOn(this.rig.x, this.rig.y);
    this.registry.set(LETTERBOX_BAR_KEY, this.letterbox.barHeightPx());
  }
}
