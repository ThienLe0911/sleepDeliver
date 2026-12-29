import { DataError, asObject, asString, field } from '../core/data/validate';

export interface SpriteEntry {
  albedo: string;
  /** Có khi `lit` là true (BR4); không có khi sprite không nhận ánh sáng. */
  normal?: string;
  lit: boolean;
  /** Chỉ nạp khi vào khu này (F30); vắng là dùng chung. */
  zone?: string;
}

export interface SpriteManifest {
  sprites: Record<string, SpriteEntry>;
  /** LUT màu (F2b): id → đường dẫn ảnh dải 256×16. */
  luts: Record<string, string>;
}

const LUT_WIDTH = 256;
const LUT_HEIGHT = 16;

export type ImageProbe = (path: string) => { w: number; h: number } | null;

export function loadSpriteManifest(raw: unknown, file = 'sprite_manifest.json'): SpriteManifest {
  const root = asObject(raw, file, '$');
  const sprites = asObject(field(root, 'sprites', file, '$'), file, '$.sprites');
  const out: Record<string, SpriteEntry> = {};
  for (const [id, v] of Object.entries(sprites)) {
    const path = `$.sprites.${id}`;
    const o = asObject(v, file, path);
    const lit = o['lit'] === true;
    const entry: SpriteEntry = {
      albedo: asString(field(o, 'albedo', file, path), file, path),
      lit,
    };
    if (lit) entry.normal = asString(field(o, 'normal', file, path), file, `${path}.normal`);
    else if ('normal' in o) throw new DataError(file, `${path}.normal`, 'chỉ dùng khi lit = true');
    if ('zone' in o) entry.zone = asString(o['zone'], file, `${path}.zone`);
    out[id] = entry;
  }
  const luts: Record<string, string> = {};
  if ('luts' in root) {
    for (const [id, v] of Object.entries(asObject(root['luts'], file, '$.luts'))) {
      luts[id] = asString(v, file, `$.luts.${id}`);
    }
  }
  return { sprites: out, luts };
}

/** Kiểm file trên đĩa (BR4): thiếu file hoặc cặp khác tỉ lệ khung thì báo id và đường dẫn. */
export function validateSpriteManifestFiles(m: SpriteManifest, probe: ImageProbe): string[] {
  const errors: string[] = [];
  for (const [id, s] of Object.entries(m.sprites)) {
    const albedo = probe(s.albedo);
    if (albedo === null) errors.push(`${id}: thiếu file albedo ${s.albedo}`);
    if (s.normal === undefined) continue;
    const normal = probe(s.normal);
    if (normal === null) errors.push(`${id}: thiếu file normal ${s.normal}`);
    else if (albedo !== null && albedo.w * normal.h !== albedo.h * normal.w) {
      errors.push(`${id}: albedo và normal khác tỉ lệ khung (${s.albedo}, ${s.normal})`);
    }
  }
  for (const [id, path] of Object.entries(m.luts)) {
    const lut = probe(path);
    if (lut === null) errors.push(`${id}: thiếu file LUT ${path}`);
    else if (lut.w !== LUT_WIDTH || lut.h !== LUT_HEIGHT) {
      errors.push(`${id}: LUT phải là ${LUT_WIDTH}×${LUT_HEIGHT} (${path})`);
    }
  }
  return errors;
}
