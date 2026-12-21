import { describe, expect, it } from 'vitest';
import { POST_FX_ORDER, PostFx, type FilterHost } from '../../../src/visuals/post_fx';
import type { EffectFlags } from '../../../src/visuals/effect_flags';

const ALL: EffectFlags = {
  parallaxBlur: true,
  lighting: true,
  rain: true,
  lut: true,
  grain: true,
  vignette: true,
  chromaticAberration: true,
  bloom: true,
};

class FakeHost implements FilterHost {
  list: string[] = [];
  add(filter: unknown): void {
    this.list.push((filter as { name: string }).name);
  }
  clear(): void {
    this.list = [];
  }
}

const factories = Object.fromEntries(
  POST_FX_ORDER.map((n) => [
    n,
    () => ({ filter: { name: n }, setBlend: undefined, setTick: undefined }),
  ]),
);

describe('F2B-TC-01/02 PostFx: cờ và thứ tự chuỗi', () => {
  it('F2B-TC-01 tắt cả năm cờ thì camera không còn filter', () => {
    const host = new FakeHost();
    const fx = new PostFx(
      host,
      {
        ...ALL,
        lut: false,
        grain: false,
        vignette: false,
        chromaticAberration: false,
        bloom: false,
      },
      factories,
      0,
    );
    expect(host.list).toEqual([]);
    expect(fx.active()).toEqual([]);
  });

  it('F2B-TC-02 bật hết: đúng thứ tự FR7 bloom → LUT → CA → vignette → grain', () => {
    const host = new FakeHost();
    new PostFx(host, ALL, factories, 0);
    expect(host.list).toEqual(['bloom', 'lut', 'chromaticAberration', 'vignette', 'grain']);
  });

  it('F2B-TC-02 tắt từng cờ một: chỉ filter đó biến mất, bốn cái kia còn', () => {
    for (const name of POST_FX_ORDER) {
      const host = new FakeHost();
      new PostFx(host, { ...ALL, [name]: false }, factories, 0);
      expect(host.list).toEqual(POST_FX_ORDER.filter((n) => n !== name));
    }
  });

  it('F2B-TC-02 đổi cờ lúc chạy: bật lại giữ đúng thứ tự', () => {
    const host = new FakeHost();
    const fx = new PostFx(host, ALL, factories, 0);
    fx.setEnabled('lut', false);
    expect(host.list).toEqual(['bloom', 'chromaticAberration', 'vignette', 'grain']);
    fx.setEnabled('lut', true);
    expect(host.list).toEqual(['bloom', 'lut', 'chromaticAberration', 'vignette', 'grain']);
  });

  it('cờ bật nhưng chưa có bản cài đặt thì bỏ qua, không lỗi', () => {
    const host = new FakeHost();
    new PostFx(host, ALL, { lut: factories['lut']! }, 0);
    expect(host.list).toEqual(['lut']);
  });
});

describe('F2B-TC-14 PostFx.setLutBlend kẹp [0,1] (BR4)', () => {
  it('kẹp và chuyển xuống filter', () => {
    const seen: number[] = [];
    const host = new FakeHost();
    const fx = new PostFx(
      host,
      ALL,
      {
        lut: () => ({
          filter: { name: 'lut' },
          setBlend: (t: number) => seen.push(t),
          setTick: undefined,
        }),
      },
      0.25,
    );
    fx.setLutBlend(-3);
    fx.setLutBlend(0.5);
    fx.setLutBlend(7);
    fx.setLutBlend(Number.NaN);
    expect(seen).toEqual([0.25, 0, 0.5, 1, 0]);
    expect(fx.lutBlend).toBe(0);
  });
});

describe('F14 bật tắt hậu kỳ lúc chạy', () => {
  it('F14-TC-03 setEnabled từng tên: filter đúng, đúng thứ tự chuỗi, bật lại về chỗ cũ', () => {
    const host = new FakeHost();
    const fx = new PostFx(host, ALL, factories, 0);
    expect(fx.active()).toEqual([...POST_FX_ORDER]);
    for (const n of POST_FX_ORDER) {
      fx.setEnabled(n, false);
      expect(fx.active()).toEqual(POST_FX_ORDER.filter((x) => x !== n));
      expect(host.list).toEqual(POST_FX_ORDER.filter((x) => x !== n));
      fx.setEnabled(n, true);
      expect(fx.active()).toEqual([...POST_FX_ORDER]);
    }
    for (const n of POST_FX_ORDER) fx.setEnabled(n, false);
    expect(fx.active()).toEqual([]);
    expect(host.list).toEqual([]);
  });
});
