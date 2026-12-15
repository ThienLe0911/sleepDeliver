import { DataError, asObject, asString, field } from '../core/data/validate';

export interface SpriteEntry {
  albedo: string;
  /** Có khi `lit` là true (BR4); không có khi sprite không nhận ánh sáng. */
  normal?: string;
  lit: boolean;
}

export interface SpriteManifest {
  sprites: Record<string, SpriteEntry>;
}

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
    out[id] = entry;
  }
  return { sprites: out };
}

/** Kiểm file trên đĩa (BR4): thiếu file hoặc cặp khác kích thước thì báo id và đường dẫn. */
export function validateSpriteManifestFiles(m: SpriteManifest, probe: ImageProbe): string[] {
  const errors: string[] = [];
  for (const [id, s] of Object.entries(m.sprites)) {
    const albedo = probe(s.albedo);
    if (albedo === null) errors.push(`${id}: thiếu file albedo ${s.albedo}`);
    if (s.normal === undefined) continue;
    const normal = probe(s.normal);
    if (normal === null) errors.push(`${id}: thiếu file normal ${s.normal}`);
    else if (albedo !== null && (albedo.w !== normal.w || albedo.h !== normal.h)) {
      errors.push(`${id}: albedo và normal khác kích thước (${s.albedo}, ${s.normal})`);
    }
  }
  return errors;
}
