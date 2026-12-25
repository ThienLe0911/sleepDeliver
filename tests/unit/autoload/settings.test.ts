import { describe, expect, it } from 'vitest';
import tuningJson from '../../../data/settings/settings_tuning.json';
import { MemoryStore } from '../../../src/autoload/save_system';
import { Settings, SETTINGS_KEY } from '../../../src/autoload/settings';
import { loadSettingsTuning } from '../../../src/data_types/settings_tuning';

const tuning = loadSettingsTuning(tuningJson);

describe('Settings (F9 T1)', () => {
  it('F9-TC-01 mặc định khớp settings_tuning.json; lưu rồi nạp lại giữ nguyên', () => {
    const store = new MemoryStore();
    const a = new Settings(store, tuning);
    a.load();
    expect(a.data).toEqual({
      musicVolume: tuning.defaultMusicVolume,
      sfxVolume: tuning.defaultSfxVolume,
      difficultyGentleNight: false,
      effects: {},
      autoEffects: true,
      autoOff: [],
      keyBindings: {},
    });
    a.data.musicVolume = 0.3;
    a.data.sfxVolume = 0.6;
    a.data.difficultyGentleNight = true;
    a.data.effects['rain'] = false;
    a.save();
    const b = new Settings(store, tuning);
    b.load();
    expect(b.data).toEqual(a.data);
  });

  it('F9-TC-02 JSON hỏng, sai kiểu, ngoài khoảng, tên lạ: không lỗi', () => {
    const store = new MemoryStore();
    const s = new Settings(store, tuning);
    store.setItem(SETTINGS_KEY, '{không phải json');
    expect(() => s.load()).not.toThrow();
    expect(s.data.musicVolume).toBe(tuning.defaultMusicVolume);
    store.setItem(SETTINGS_KEY, '[1,2]');
    s.load();
    expect(s.data.sfxVolume).toBe(tuning.defaultSfxVolume);
    store.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        musicVolume: -1,
        sfxVolume: 3,
        difficultyGentleNight: 'có',
        effects: { rain: false, bloom: 'x', laLam: false },
      }),
    );
    s.load();
    expect(s.data.musicVolume).toBe(0);
    expect(s.data.sfxVolume).toBe(1);
    expect(s.data.difficultyGentleNight).toBe(false);
    expect(s.data.effects).toEqual({ rain: false });
  });

  it('F9-TC-02 settings_tuning.json sai bị từ chối kèm tên trường', () => {
    expect(() => loadSettingsTuning({ ...tuningJson, volumeStep: 0 })).toThrow(/volumeStep/);
    expect(() => loadSettingsTuning({ ...tuningJson, defaultSfxVolume: 2 })).toThrow(
      /defaultSfxVolume/,
    );
    const { volumeFadeS: _drop, ...missing } = tuningJson;
    expect(() => loadSettingsTuning(missing)).toThrow(/volumeFadeS/);
  });
});
