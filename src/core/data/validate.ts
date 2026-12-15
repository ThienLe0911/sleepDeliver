/** Lỗi dữ liệu luôn nêu tên file và đường dẫn trường sai (F0W AC5). */
export class DataError extends Error {
  constructor(file: string, path: string, problem: string) {
    super(`${file}: ${path} ${problem}`);
    this.name = "DataError";
  }
}

export type Json = unknown;

export function asObject(
  v: Json,
  file: string,
  path: string,
): Record<string, unknown> {
  if (typeof v !== "object" || v === null || Array.isArray(v)) {
    throw new DataError(file, path, "phải là object");
  }
  return v as Record<string, unknown>;
}

export function asArray(v: Json, file: string, path: string): unknown[] {
  if (!Array.isArray(v)) throw new DataError(file, path, "phải là mảng");
  return v;
}

export function asNumber(v: Json, file: string, path: string): number {
  if (typeof v !== "number" || Number.isNaN(v))
    throw new DataError(file, path, "phải là số");
  return v;
}

export function asString(v: Json, file: string, path: string): string {
  if (typeof v !== "string") throw new DataError(file, path, "phải là chuỗi");
  return v;
}

export function field(
  obj: Record<string, unknown>,
  key: string,
  file: string,
  parent: string,
): unknown {
  if (!(key in obj)) throw new DataError(file, `${parent}.${key}`, "thiếu");
  return obj[key];
}
