import Phaser from 'phaser';
import inputJson from '../../data/input_map.json';
import tuningJson from '../../data/player/player_tuning.json';
import roomJson from '../../data/rooms/f01a_test_room.json';
import { t } from '../core/i18n/text';
import { ActionInput } from '../core/input/actions';
import { attachBrowserInput, pollGamepad } from '../core/input/browser_input';
import { attachTouchControls, wantsTouchControls } from '../core/input/touch_controls';
import { SolidWorld } from '../core/physics/solid_world';
import { validateInputMap } from '../data_types/input_map';
import { loadPlayerTuning } from '../data_types/player_tuning';
import { loadRoom } from '../data_types/room';
import { Player } from '../player/player';

const CENTER_X = 960;
const CENTER_Y = 540;
const TICK_S = 1 / 60;
const MAX_STEPS_PER_FRAME = 5;
const MS_PER_S = 1000;
const COLOR_BG = 0x4d4d4d;
const COLOR_SOLID = 0x4d5470;
const COLOR_PLAYER = 0xf2c230;
const COLOR_FACING = 0x2a2a2a;
const FACING_MARK_W = 12;
const FACING_MARK_H = 24;
const FACING_MARK_Y = 40;

declare global {
  interface Window {
    __boot?: string;
    __player?: Player;
  }
}

/** Phòng bắt đầu (F1a): nạp phòng thử, tick vật lý cố định 60 Hz, chỉ vẽ trạng thái. */
export class MainScene extends Phaser.Scene {
  private player!: Player;
  private input$!: ActionInput;
  private accumulatorS = 0;
  private body!: Phaser.GameObjects.Rectangle;
  private mark!: Phaser.GameObjects.Rectangle;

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
    const detach = attachBrowserInput(this.input$);
    const detachTouch = wantsTouchControls() ? attachTouchControls(this.input$) : (): void => {};
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      detach();
      detachTouch();
    });

    this.add.rectangle(CENTER_X, CENTER_Y, room.widthPx, room.heightPx, COLOR_BG);
    for (const s of room.solids) {
      this.add.rectangle(s.x, s.y, s.w, s.h, COLOR_SOLID).setOrigin(0, 0);
    }
    this.body = this.add
      .rectangle(0, 0, tuning.bodyWidthPx, tuning.bodyHeightPx, COLOR_PLAYER)
      .setOrigin(0.5, 1);
    this.mark = this.add
      .rectangle(0, 0, FACING_MARK_W, FACING_MARK_H, COLOR_FACING)
      .setOrigin(0.5, 1);
    this.syncView();
  }

  override update(_time: number, deltaMs: number): void {
    this.accumulatorS += Math.min(deltaMs / MS_PER_S, MAX_STEPS_PER_FRAME * TICK_S);
    while (this.accumulatorS >= TICK_S) {
      pollGamepad(this.input$);
      this.player.step(TICK_S);
      this.accumulatorS -= TICK_S;
    }
    this.syncView();
  }

  private syncView(): void {
    const b = this.player.body;
    this.body.setPosition(b.x, b.y);
    this.mark.setPosition(b.x + this.player.facing * FACING_MARK_W, b.y - b.h + FACING_MARK_Y);
  }
}
