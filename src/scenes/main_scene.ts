import Phaser from "phaser";
import { t } from "../core/i18n/text";

const CENTER_X = 960;
const CENTER_Y = 540;
const TITLE_SIZE = "64px";

export class MainScene extends Phaser.Scene {
  constructor() {
    super("Main");
  }

  create(): void {
    const title = t("ui.boot.title");
    this.add
      .text(CENTER_X, CENTER_Y, title, {
        fontSize: TITLE_SIZE,
        color: "#e8e4d8",
      })
      .setOrigin(0.5);
    (window as unknown as { __boot?: string }).__boot = title;
  }
}
