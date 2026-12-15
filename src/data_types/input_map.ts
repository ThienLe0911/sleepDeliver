import {
  asArray,
  asNumber,
  asObject,
  asString,
  field,
} from "../core/data/validate";

export const ACTIONS = [
  "move_left",
  "move_right",
  "move_up",
  "move_down",
  "jump",
  "attack",
  "guard",
  "lantern",
  "interact",
  "hint",
  "pause",
] as const;
export type Action = (typeof ACTIONS)[number];

export interface AxisBinding {
  axis: number;
  dir: 1 | -1;
}
export interface ActionBinding {
  keys: string[];
  buttons: number[];
  axes: AxisBinding[];
}
export interface InputMapData {
  deadzone: number;
  actions: Record<Action, ActionBinding>;
}

export function validateInputMap(
  raw: unknown,
  file = "input_map.json",
): InputMapData {
  const root = asObject(raw, file, "$");
  const deadzone = asNumber(
    field(root, "deadzone", file, "$"),
    file,
    "$.deadzone",
  );
  const actionsRaw = asObject(
    field(root, "actions", file, "$"),
    file,
    "$.actions",
  );
  const actions = {} as Record<Action, ActionBinding>;
  for (const name of ACTIONS) {
    const p = `$.actions.${name}`;
    const a = asObject(field(actionsRaw, name, file, "$.actions"), file, p);
    actions[name] = {
      keys: asArray(field(a, "keys", file, p), file, `${p}.keys`).map((k, i) =>
        asString(k, file, `${p}.keys[${i}]`),
      ),
      buttons: asArray(field(a, "buttons", file, p), file, `${p}.buttons`).map(
        (b, i) => asNumber(b, file, `${p}.buttons[${i}]`),
      ),
      axes: asArray(field(a, "axes", file, p), file, `${p}.axes`).map(
        (x, i) => {
          const q = `${p}.axes[${i}]`;
          const o = asObject(x, file, q);
          const dir = asNumber(field(o, "dir", file, q), file, `${q}.dir`);
          if (dir !== 1 && dir !== -1)
            throw new Error(`${file}: ${q}.dir phải là 1 hoặc -1`);
          return {
            axis: asNumber(field(o, "axis", file, q), file, `${q}.axis`),
            dir,
          };
        },
      ),
    };
  }
  return { deadzone, actions };
}
