import { describe, expect, it } from "vitest";
import { validateInputMap } from "../../../../src/data_types/input_map";
import { ContentDB } from "../../../../src/autoload/content_db";
import { Settings, SETTINGS_KEY } from "../../../../src/autoload/settings";
import { GameState } from "../../../../src/autoload/game_state";

describe("F0W-TC-07 validate()", () => {
  it("không phải object bị từ chối kèm tên file", () => {
    expect(() => validateInputMap(42, "x.json")).toThrow(
      /x\.json: \$ phải là object/,
    );
  });
  it("sai kiểu bị từ chối kèm trường", () => {
    expect(() =>
      validateInputMap({ deadzone: "a", actions: {} }, "x.json"),
    ).toThrow(/x\.json: \$\.deadzone phải là số/);
  });
  it("thiếu trường bị từ chối", () => {
    expect(() => validateInputMap({ actions: {} }, "x.json")).toThrow(
      /x\.json: \$\.deadzone thiếu/,
    );
  });
});

describe("khung autoload", () => {
  it("ContentDB báo id trùng và id thiếu", () => {
    const db = new ContentDB();
    db.register("enemy", "a", 1);
    expect(() => db.register("enemy", "a", 2)).toThrow(/trùng/);
    expect(db.get<number>("enemy", "a")).toBe(1);
    expect(() => db.get("enemy", "b")).toThrow(/không có/);
  });
  it("Settings lưu và nạp qua storage", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    };
    const a = new Settings(storage);
    a.data.musicVolume = 0.3;
    a.save();
    expect(store.has(SETTINGS_KEY)).toBe(true);
    const b = new Settings(storage);
    b.load();
    expect(b.data.musicVolume).toBe(0.3);
  });
  it("GameState xuất và nhập thư đã nhặt", () => {
    const a = new GameState();
    a.lettersCollected.add("l1");
    const b = new GameState();
    b.import(a.export());
    expect([...b.lettersCollected]).toEqual(["l1"]);
  });
});
