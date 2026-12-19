import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FakeBackend } from '../../../src/audio/audio_backend';
import { wireSfxToEventBus } from '../../../src/audio/sfx_wiring';
import { SfxPlayer } from '../../../src/audio/sfx_player';
import { EventBus } from '../../../src/autoload/event_bus';
import { CombatWorld } from '../../../src/combat/combat_world';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import { TrainingDummy } from '../../../src/combat/training_dummy';
import {
  SFX_CUE_IDS,
  loadSfxBank,
  validateSfxBank,
  type SfxBankData,
} from '../../../src/data_types/sfx_bank';
import bankJson from '../../../data/audio/sfx_bank.json';
import { createEnemy } from '../../../src/enemies/enemy_registry';
import { Flock } from '../../../src/enemies/flock';
import { COMBAT, DT, rig } from '../player/fixtures';

const bank = (): SfxBankData => structuredClone(loadSfxBank(bankJson));

describe('SfxBank (F12 FR1)', () => {
  it('F12-TC-01 bank thật hợp lệ, đủ 12 cue; validate() bắt từng lỗi', () => {
    const b = bank();
    expect(b.cues).toHaveLength(SFX_CUE_IDS.length);
    expect(validateSfxBank(b)).toEqual([]);
    const bad = (f: (d: SfxBankData) => void): string => {
      const d = bank();
      f(d);
      return validateSfxBank(d).join(';');
    };
    expect(bad((d) => (d.maxVoices = 0))).toContain('maxVoices');
    expect(bad((d) => (d.cues[0]!.freqStartHz = 0))).toContain('cues[0].freqStartHz');
    expect(bad((d) => (d.cues[1]!.gain = 2))).toContain('cues[1].gain');
    expect(bad((d) => (d.cues[2]!.durationS = 0))).toContain('cues[2].durationS');
    expect(bad((d) => (d.cues[3]!.id = d.cues[0]!.id))).toContain('trùng');
    expect(bad((d) => d.cues.pop())).toContain('thiếu cue');
  });

  it('F12-TC-02 mọi cue id dùng trong src/ có trong bank', () => {
    const files: string[] = [];
    const walk = (dir: string): void => {
      for (const n of readdirSync(dir)) {
        const p = join(dir, n);
        if (statSync(p).isDirectory()) walk(p);
        else if (p.endsWith('.ts')) files.push(p);
      }
    };
    walk('src');
    const ids = new Set(bank().cues.map((c) => c.id as string));
    const used = new Set<string>();
    for (const f of files) {
      const text = readFileSync(f, 'utf8');
      for (const m of text.matchAll(/(?:sfx\??\.play|onCue)\(\s*'(\w+)'/g)) used.add(m[1]!);
    }
    expect(used.size).toBeGreaterThan(0);
    for (const id of used) expect(ids.has(id), id).toBe(true);
  });
});

describe('SfxPlayer (F12 FR3)', () => {
  const make = (): { be: FakeBackend; p: SfxPlayer } => {
    const be = new FakeBackend();
    return { be, p: new SfxPlayer(be, bank()) };
  };

  it('F12-TC-03 gain = cue × sfxVolume', () => {
    const { be, p } = make();
    p.setUserSfxVolume(0.5);
    expect(p.play('parry')).toBe(true);
    const cue = bank().cues.find((c) => c.id === 'parry')!;
    expect(be.calls).toEqual([{ kind: 'sfx', id: 'parry', gain: cue.gain * 0.5, atS: 0 }]);
  });

  it('F12-TC-04 chặn theo minIntervalS và maxVoices', () => {
    const { be, p } = make();
    const cue = bank().cues.find((c) => c.id === 'swing')!;
    expect(p.play('swing')).toBe(true);
    be.nowS = cue.minIntervalS / 2;
    expect(p.play('swing')).toBe(false);
    be.nowS = cue.minIntervalS + 0.001;
    expect(p.play('swing')).toBe(true);
    const b = bank();
    b.maxVoices = 2;
    const be2 = new FakeBackend();
    const p2 = new SfxPlayer(be2, b);
    expect(p2.play('swing')).toBe(true);
    expect(p2.play('hitLanded')).toBe(true);
    expect(p2.play('parry')).toBe(false);
    be2.nowS = 10;
    expect(p2.play('parry')).toBe(true);
  });

  it('F12-TC-05 sfxVolume 0 không phát; đổi âm lượng có hiệu lực ngay', () => {
    const { be, p } = make();
    p.setUserSfxVolume(0);
    expect(p.play('parry')).toBe(false);
    expect(be.calls).toEqual([]);
    p.setUserSfxVolume(1);
    expect(p.play('parry')).toBe(true);
    expect(be.calls).toHaveLength(1);
  });

  it('F12-TC-08 backend giả: tiếng hiệu ứng không đụng master nhạc', () => {
    const { be, p } = make();
    p.play('benchSit');
    p.play('parry');
    expect(be.calls.every((c) => c.kind === 'sfx')).toBe(true);
  });
});

describe('Điểm phát tiếng (F12 FR5)', () => {
  it('F12-TC-06 đòn ô giấy, trúng đòn, Lam đau, quái ngủ: đúng một cue mỗi sự kiện', () => {
    const r = rig({ combat: true, x: 500 });
    const cues: string[] = [];
    r.p.onCue = (id) => cues.push(id);
    const dummy = new TrainingDummy('d1', 600, 1000, COMBAT.dummy, false);
    const world = new CombatWorld(r.p, [dummy], COMBAT, new FeedbackDirector(new EventBus()));
    let hits = 0;
    world.onTargetHit = () => (hits += 1);
    for (let i = 0; i < 3; i++) world.step(DT);
    r.input.setKey('KeyJ', true);
    world.step(DT);
    r.input.setKey('KeyJ', false);
    for (let i = 0; i < 40; i++) world.step(DT);
    expect(cues.filter((c) => c === 'swing')).toHaveLength(1);
    expect(hits).toBe(1);
    cues.length = 0;
    const info = r.p.makeAttackInfo(0, 99);
    r.p.takeHit({ ...info, damage: 1 }, 1);
    expect(cues).toEqual(['lamHurt']);
  });

  it('F12-TC-06b quái ngủ thiếp phát đúng một lần', () => {
    const r = rig({ combat: true, x: 500 });
    const e = createEnemy('c1', 'crow', 1000, 600, new Flock());
    let slept = 0;
    e.onSlept = () => (slept += 1);
    e.takeHit({ ...r.p.makeAttackInfo(0, 1), damage: 999 }, 1);
    e.takeHit({ ...r.p.makeAttackInfo(0, 2), damage: 999 }, 1);
    expect(slept).toBe(1);
  });
});

describe('Nối EventBus (F12 FR5)', () => {
  it('F12-TC-07 parry, thư, ghế, boss, chết → đúng cue, một lần mỗi sự kiện', () => {
    const be = new FakeBackend();
    const bus = new EventBus();
    wireSfxToEventBus(bus, new SfxPlayer(be, bank()));
    bus.emit('parrySucceeded', null);
    bus.emit('letterCollected', 'l1');
    bus.emit('benchSat', 'b1');
    bus.emit('bossDefeated', 'x');
    bus.emit('playerDied');
    const ids = be.calls.map((c) => (c.kind === 'sfx' ? c.id : 'khác'));
    expect(ids).toEqual(['parry', 'letterPickup', 'benchSit', 'bossDefeated', 'lamDied']);
  });
});
