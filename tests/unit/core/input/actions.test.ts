import { describe, expect, it } from 'vitest';
import map from '../../../../data/input_map.json';
import { ActionInput } from '../../../../src/core/input/actions';
import { ACTIONS, validateInputMap, type Action } from '../../../../src/data_types/input_map';

const data = validateInputMap(map);
const make = (): ActionInput => new ActionInput(data);

describe('F0W-TC-04 mọi action có phím và nút tay cầm', () => {
  for (const a of ACTIONS) {
    it(`${a}: phím`, () => {
      const i = make();
      const key = data.actions[a].keys[0];
      expect(key).toBeDefined();
      i.setKey(key!, true);
      i.tick();
      expect(i.isDown(a)).toBe(true);
    });
    it(`${a}: nút hoặc trục tay cầm`, () => {
      const i = make();
      const b = data.actions[a];
      if (b.buttons[0] !== undefined) i.setPadButton(b.buttons[0], true);
      else throw new Error('thiếu nút');
      i.tick();
      expect(i.isDown(a)).toBe(true);
    });
  }
  it('phím phụ cùng hoạt động (A và ←)', () => {
    for (const code of ['KeyA', 'ArrowLeft']) {
      const i = make();
      i.setKey(code, true);
      i.tick();
      expect(i.isDown('move_left')).toBe(true);
    }
  });
});

describe('F0W-TC-05 justPressed và deadzone', () => {
  it('justPressed đúng một tick, justReleased đúng một tick', () => {
    const i = make();
    i.setKey('Space', true);
    i.tick();
    expect(i.justPressed('jump')).toBe(true);
    i.tick();
    expect(i.justPressed('jump')).toBe(false);
    expect(i.isDown('jump')).toBe(true);
    i.setKey('Space', false);
    i.tick();
    expect(i.justReleased('jump')).toBe(true);
    i.tick();
    expect(i.justReleased('jump')).toBe(false);
  });
  it('trục nhỏ hơn deadzone 0,2 bị lọc, lớn hơn thì nhận', () => {
    const i = make();
    i.setPadAxis(0, 0.19);
    i.tick();
    expect(i.isDown('move_right')).toBe(false);
    expect(i.axis('move_left', 'move_right')).toBe(0);
    i.setPadAxis(0, 0.5);
    i.tick();
    expect(i.isDown('move_right')).toBe(true);
    expect(i.axis('move_left', 'move_right')).toBe(0.5);
    i.setPadAxis(0, -0.8);
    i.tick();
    expect(i.isDown('move_left')).toBe(true);
    expect(i.axis('move_left', 'move_right')).toBe(-0.8);
  });
  it('phím cho trục ±1', () => {
    const i = make();
    i.setKey('KeyD', true);
    i.tick();
    expect(i.axis('move_left', 'move_right')).toBe(1);
  });
});

describe('validateInputMap', () => {
  it('thiếu action thì lỗi nêu tên file và trường', () => {
    const bad = JSON.parse(JSON.stringify(map)) as {
      actions: Record<string, unknown>;
    };
    delete bad.actions['jump' satisfies Action];
    expect(() => validateInputMap(bad, 'input_map.json')).toThrow(
      /input_map\.json: \$\.actions\.jump/,
    );
  });
});

describe('nút cảm ứng', () => {
  it('setTouch bấm action như phím và nhả được', () => {
    const i = make();
    i.setTouch('jump', true);
    i.tick();
    expect(i.justPressed('jump')).toBe(true);
    i.setTouch('move_right', true);
    i.tick();
    expect(i.axis('move_left', 'move_right')).toBe(1);
    i.setTouch('jump', false);
    i.setTouch('move_right', false);
    i.tick();
    expect(i.isDown('jump')).toBe(false);
    expect(i.axis('move_left', 'move_right')).toBe(0);
  });
});

describe('Cú chạm ngắn hơn một khung (F9)', () => {
  it('F9-TC-12 bấm và nhả trước tick vẫn tính là bấm đúng một tick', () => {
    const i = make();
    i.setKey('Escape', true);
    i.setKey('Escape', false);
    i.tick();
    expect(i.justPressed('pause')).toBe(true);
    i.tick();
    expect(i.isDown('pause')).toBe(false);
    expect(i.justPressed('pause')).toBe(false);
    i.setTouch('jump', true);
    i.setTouch('jump', false);
    i.tick();
    expect(i.justPressed('jump')).toBe(true);
  });

  it('F9-TC-12 giữ phím nhiều tick không bấm lại; khóa input thì bỏ cú chạm', () => {
    const i = make();
    i.setKey('Escape', true);
    i.tick();
    i.tick();
    expect(i.justPressed('pause')).toBe(false);
    i.setKey('Escape', false);
    i.setLocked(true);
    i.setKey('Escape', true);
    i.setKey('Escape', false);
    i.tick();
    i.setLocked(false);
    i.tick();
    expect(i.isDown('pause')).toBe(false);
  });
});
