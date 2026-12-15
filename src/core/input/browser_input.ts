import type { ActionInput } from "./actions";

/** Nối bàn phím và tay cầm của trình duyệt vào ActionInput. Chỗ duy nhất được đọc phím thật. */
export function attachBrowserInput(
  input: ActionInput,
  target: Window = window,
): () => void {
  const onDown = (e: KeyboardEvent): void => {
    input.setKey(e.code, true);
    if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
  };
  const onUp = (e: KeyboardEvent): void => input.setKey(e.code, false);
  const onBlur = (): void => {
    for (const code of ["Space", "KeyA", "KeyD", "KeyW", "KeyS"])
      input.setKey(code, false);
  };
  target.addEventListener("keydown", onDown);
  target.addEventListener("keyup", onUp);
  target.addEventListener("blur", onBlur);
  return () => {
    target.removeEventListener("keydown", onDown);
    target.removeEventListener("keyup", onUp);
    target.removeEventListener("blur", onBlur);
  };
}

/** Gọi mỗi tick trước ActionInput.tick(): chép trạng thái tay cầm đầu tiên đang cắm. */
export function pollGamepad(
  input: ActionInput,
  nav: Navigator = navigator,
): void {
  const pad = Array.from(nav.getGamepads()).find((p) => p !== null);
  if (!pad) return;
  pad.buttons.forEach((b, i) => input.setPadButton(i, b.pressed));
  pad.axes.forEach((v, i) => input.setPadAxis(i, v));
}
