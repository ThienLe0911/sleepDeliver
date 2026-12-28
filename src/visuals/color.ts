const HEX_BASE = 16;
const HASH_LENGTH = 1;

/** `#rrggbb` → 0xRRGGBB. */
export const hexColor = (c: string): number => parseInt(c.slice(HASH_LENGTH), HEX_BASE);
