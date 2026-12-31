import { describe, expect, it } from 'vitest';
import actorsJson from '../../../data/visuals/sprite_actors.json';
import atmosphereJson from '../../../data/visuals/atmosphere.json';
import captionsJson from '../../../data/story/captions.json';
import worldJson from '../../../data/world/world_map.json';
import csv from '../../../localization/text.csv?raw';
import { hasKey, parseCsv } from '../../../src/core/i18n/text';
import { loadAtmosphere } from '../../../src/data_types/atmosphere_data';
import { loadCaptions } from '../../../src/data_types/caption_data';
import { loadSpriteActors } from '../../../src/data_types/sprite_actor_data';
import {
  bossClip,
  dozingAlpha,
  ENEMY_ACTOR,
  enemyClip,
  frameAtPhase,
  slamPhase,
} from '../../../src/visuals/actor_clips';
import { critterPose } from '../../../src/visuals/critter';
import { Squash } from '../../../src/visuals/squash';
import { StoryDirector } from '../../../src/world/story_director';

const actors = loadSpriteActors(actorsJson, 'sprite_actors.json').actors;
const roomIds = worldJson.rooms.map((r) => r.id);
const TICK = 1 / 60;

describe('F22 clip theo trạng thái', () => {
  const pose = { state: 'restless', phase: '', flashing: false, dozingProgress: 0 };
  const phases: Record<string, string[]> = {
    crow: ['hover', 'telegraph', 'dive', 'retreat'],
    ticket_swarm: ['seek', 'warn', 'pulse'],
    passenger: ['still', 'creep', 'warn', 'strike', 'recover'],
  };

  it('F22-TC-01 mọi trạng thái của ba loại quái trỏ tới clip có thật', () => {
    for (const [kind, list] of Object.entries(phases)) {
      const actor = ENEMY_ACTOR[kind]!;
      for (const phase of list) {
        for (const state of ['restless', 'asleep', 'dozing', 'gone']) {
          for (const flashing of [false, true]) {
            const pick = enemyClip(actor, { state, phase, flashing, dozingProgress: 0.4 });
            expect(actors[actor]!.clips[pick.clip], `${actor}.${pick.clip}`).toBeDefined();
          }
        }
      }
    }
  });

  it('F22-TC-01 Yêu Tinh hóa đá khi bị nhìn, giơ chùy khi báo, vung khi đánh', () => {
    const goblin = (phase: string) => enemyClip('goblin', { ...pose, phase }).clip;
    expect(['still', 'creep', 'warn', 'strike', 'recover'].map(goblin)).toEqual([
      'stone',
      'walk',
      'warn',
      'strike',
      'recover',
    ]);
    expect(actors['goblin']!.clips['stone']!.count).toBe(1);
    expect(enemyClip('wisp', { ...pose, phase: 'telegraph' }).clip).toBe('warn');
    expect(enemyClip('wisp', { ...pose, phase: 'dive' }).clip).toBe('dive');
    expect(enemyClip('wisp', { ...pose, state: 'asleep', phase: 'dive' }).clip).toBe('sleep');
    expect(enemyClip('mushroom', { ...pose, phase: 'pulse' }).clip).toBe('pulse');
  });

  it('F22-TC-01 ngủ thiếp: clip chạy theo tiến độ, chỉ mờ ở đoạn cuối', () => {
    const p = enemyClip('goblin', { ...pose, state: 'dozing', dozingProgress: 0.5 });
    expect(p).toEqual({ clip: 'death', phase: 0.5 });
    expect(dozingAlpha(0.3, 0.6)).toBe(1);
    expect(dozingAlpha(0.8, 0.6)).toBeCloseTo(0.5);
    expect(dozingAlpha(1, 0.6)).toBe(0);
    const death = actors['goblin']!.clips['death']!;
    expect(frameAtPhase(death, 0)).toBe(death.from);
    expect(frameAtPhase(death, 1)).toBe(death.from + death.count - 1);
  });

  it('F22-TC-02 trùm: khung nện rơi đúng nhịp đồng hồ; thua thì ngã; nghỉ thì đứng yên', () => {
    for (const tick of [1, 2, 7]) expect(slamPhase(tick * 1.5, 1.5, 0.55)).toBeCloseTo(0.55);
    expect(slamPhase(1.5 * 1.45, 1.5, 0.55)).toBeCloseTo(0);
    const base = { fighting: true, attacking: true, elapsedS: 3, secondS: 1.5, impact: 0.55 };
    expect(bossClip({ ...base, defeated: false }).clip).toBe('slam');
    expect(bossClip({ ...base, defeated: false, attacking: false }).clip).toBe('idle');
    expect(bossClip({ ...base, defeated: true }).clip).toBe('death');
    for (const c of ['slam', 'idle', 'death']) expect(actors['golem']!.clips[c], c).toBeDefined();
  });
});

describe('F22 dữ liệu', () => {
  it('F22-TC-03 phòng nào cũng có sắc thái riêng; dữ liệu sai nêu tên trường', () => {
    const set = loadAtmosphere(atmosphereJson);
    for (const id of roomIds) {
      const m = set.rooms[id];
      expect(m, id).toBeDefined();
      expect(hasKey(m!.titleKey), m!.titleKey).toBe(true);
      for (const n of m!.npcs) expect(actors[n.actor]!.clips[n.clip], n.actor).toBeDefined();
    }
    expect(new Set(roomIds.map((id) => set.rooms[id]!.skyTint)).size).toBe(roomIds.length);
    for (const [k, v] of [
      ['fogAlpha', 3],
      ['skyTint', 'xanh'],
      ['fireflies', -1],
    ] as const) {
      const bad = structuredClone(atmosphereJson) as unknown as {
        fallback: Record<string, unknown>;
      };
      bad.fallback[k] = v;
      expect(() => loadAtmosphere(bad), k).toThrow(new RegExp(`fallback.*${k}`));
    }
  });

  it('F22-TC-04 phòng nào cũng có lời dẫn; khóa thiếu hoặc x không tăng thì báo lỗi', () => {
    const set = loadCaptions(captionsJson, hasKey);
    for (const id of roomIds) expect(set.rooms[id]?.length ?? 0, id).toBeGreaterThan(0);
    const one = (list: unknown): unknown => ({ ...captionsJson, rooms: { a: list } });
    expect(() => loadCaptions(one([{ x: 1, key: 'khong.co' }]), hasKey)).toThrow(/khong\.co/);
    const key = 'room.r1';
    expect(() =>
      loadCaptions(
        one([
          { x: 5, key },
          { x: 5, key },
        ]),
        hasKey,
      ),
    ).toThrow(/\[1\]\.x/);
  });

  it('F22-TC-07 văn bản: không còn chữ giữ chỗ, không ô trống, không lặp khóa', () => {
    const rows = csv
      .split('\n')
      .slice(1)
      .filter((l) => l !== '');
    expect(csv).not.toMatch(/PLACEHOLDER/i);
    const table = parseCsv(csv);
    expect(table.size).toBe(rows.length);
    for (const [k, v] of table) expect(v, k).not.toBe('');
  });
});

describe('F22 lời dẫn', () => {
  const data = {
    rooms: {
      a: [
        { x: 100, key: 'k1' },
        { x: 200, key: 'k2' },
        { x: 5000, key: 'k3' },
      ],
    },
    showS: 1,
    gapS: 0.2,
    fadeS: 0.2,
    windowPx: 300,
    leavePx: 50,
  };
  const run = (d: StoryDirector, s: number, x: number, quiet = false): void => {
    for (let i = 0; i < Math.round(s / TICK); i++) d.step(TICK, x, quiet);
  };

  it('F22-TC-05 đúng vị trí, xếp hàng, bấm E thì cả phiên không nói lại', () => {
    const seen = new Set<string>();
    const d = new StoryDirector(data, 'a', seen);
    run(d, 0.5, 50);
    expect(d.current).toBeNull();
    run(d, 0.1, 210);
    expect(d.current?.key).toBe('k1');
    expect(d.opacity()).toBeGreaterThan(0);
    run(d, 1.3, 210);
    expect(d.current?.key).toBe('k2');
    run(d, 0.5, 210);
    d.step(TICK, 210, false, undefined, true);
    run(d, 0.5, 210);
    expect(d.current).toBeNull();
    d.step(TICK, 150, false);
    run(d, 0.5, 150);
    d.step(TICK, 150, false, undefined, true);
    run(d, 0.5, 150);
    const again = new StoryDirector(data, 'a', seen);
    run(again, 0.5, 210);
    expect(again.current).toBeNull();
  });

  it('F22-TC-05 vào từ đầu kia không dội cả loạt; đang im lặng thì câu chờ lại', () => {
    const d = new StoryDirector(data, 'a', new Set());
    run(d, 0.5, 4000);
    expect(d.current).toBeNull();
    run(d, 0.5, 5100, true);
    expect(d.current).toBeNull();
    run(d, 0.1, 5100);
    expect(d.current?.key).toBe('k3');
  });
});

describe('F22 chuyển động', () => {
  it('F22-TC-06 nén/giãn luôn trong giới hạn và trở về 1', () => {
    const s = new Squash({ stiffness: 420, damping: 22, limit: 0.25 });
    s.kick(-9);
    expect(s.scaleY).toBeCloseTo(0.75);
    for (let i = 0; i < 120; i++) {
      s.step(TICK);
      expect(Math.abs(s.scaleY - 1)).toBeLessThanOrEqual(0.2501);
    }
    expect(s.scaleY).toBeCloseTo(1, 2);
    expect(s.scaleX).toBeCloseTo(1, 2);
  });

  it('F22-TC-06 slime trang trí luôn ở trong tầm của nó, không nhảy cóc', () => {
    let prev = critterPose(500, 100, 60, 0).x;
    for (let t = 0; t < 40; t += TICK) {
      const p = critterPose(500, 100, 60, t);
      expect(Math.abs(p.x - 500)).toBeLessThanOrEqual(100.001);
      expect(Math.abs(p.x - prev)).toBeLessThan(3);
      prev = p.x;
    }
  });
});
