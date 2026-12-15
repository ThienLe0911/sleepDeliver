export function encodePng(w: number, h: number, rgba: Uint8Array): Uint8Array;
export function sphereSprite(size: number): { albedo: Uint8Array; normal: Uint8Array };
/** Đường dẫn trong `public/` → byte PNG. */
export function generateAll(): Map<string, Uint8Array>;
