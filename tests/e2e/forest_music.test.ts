import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { build, type Rollup } from 'vite';
import type { MusicSynth } from '../../src/audio/music_synth';
import type { MusicSetData, MusicSetId } from '../../src/data_types/music_set';

const RATE = 22050;
const SECONDS = 50;
const WINDOW_S = 0.25;
const SILENCE = 0.001;

/** Gói riêng bộ phát nhạc thành một script để chạy ngoài game. */
async function bundle(): Promise<string> {
  const out = (await build({
    configFile: false,
    logLevel: 'silent',
    publicDir: false,
    build: {
      write: false,
      lib: { entry: 'src/audio/music_synth.ts', formats: ['iife'], name: 'Music', fileName: 'm' },
    },
  })) as Rollup.RollupOutput[];
  return out[0]!.output[0].code;
}

const songs = ['rain_station', 'lantern_moss'].flatMap((song) => {
  const file = `data/audio/music_${song}.json`;
  const music = JSON.parse(readFileSync(file, 'utf8')) as MusicSetData;
  return (['restless', 'asleep'] as const).map((set) => ({ song, set, music }));
});

for (const { song, set, music } of songs) {
  test(`F29-TC-04 F30-TC-05 kết xuất ${song} bộ ${set}: không vỡ tiếng, không đứt quãng`, async ({
    page,
  }) => {
    test.setTimeout(90000);
    await page.goto('about:blank');
    await page.addScriptTag({ content: await bundle() });
    const got = await page.evaluate(
      async ([data, id, rate, seconds, windowS, floor]) => {
        const lib = (window as unknown as { Music: { MusicSynth: typeof MusicSynth } }).Music;
        const ctx = new OfflineAudioContext(2, rate * seconds, rate);
        const synth = new lib.MusicSynth(ctx, data, 0);
        for (const [k, g] of synth.setGains) g.gain.value = k === id ? 1 : 0;
        for (const g of synth.layerGains.values()) g.gain.value = 1;
        synth.scheduleUntil(seconds, 0);
        const pcm = (await ctx.startRendering()).getChannelData(0);
        const size = Math.floor(rate * windowS);
        let [peak, silent, longest, energy] = [0, 0, 0, 0];
        for (let i = 0; i < pcm.length; i += size) {
          let top = 0;
          for (let k = i; k < Math.min(pcm.length, i + size); k++) {
            top = Math.max(top, Math.abs(pcm[k]!));
            energy += pcm[k]! ** 2;
          }
          peak = Math.max(peak, top);
          silent = top < floor ? silent + windowS : 0;
          longest = Math.max(longest, silent);
        }
        return { peak, longest, rms: Math.sqrt(energy / pcm.length), notes: synth.notesScheduled };
      },
      [music, set as MusicSetId, RATE, SECONDS, WINDOW_S, SILENCE] as const,
    );
    test.info().annotations.push({ type: 'mix', description: JSON.stringify(got) });
    console.log(set, JSON.stringify(got));
    expect(got.notes).toBeGreaterThan(50);
    expect(got.peak).toBeLessThan(1);
    expect(got.peak).toBeGreaterThan(0.05);
    expect(got.longest).toBeLessThanOrEqual(1);
  });
}
