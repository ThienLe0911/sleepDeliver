/** Đường dẫn trong `public/` → byte PNG của LUT. */
export function generateLuts(): Map<string, Uint8Array>;
/** Dữ liệu RGBA thô (256×16×4) của LUT: `identity`, `restless` hoặc `asleep`. */
export function lutData(name: 'identity' | 'restless' | 'asleep'): Uint8Array;
