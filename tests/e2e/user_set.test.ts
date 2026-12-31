import { expect, test, type Page } from '@playwright/test';

interface Mesh {
  type: string;
  texture: { key: string };
  vertices: number[];
}
type G = {
  __game: { sprites?: { effects: { scene: { children: { list: Mesh[] } } } } };
};
const WAIT = { timeout: 90000 };

/** Tổng tọa độ các nút lưới: đổi theo thời gian nghĩa là hình đang uốn. */
const shapeOf = (page: Page, key: string): Promise<number | null> =>
  page.evaluate((k) => {
    const art = (window as unknown as G).__game.sprites!;
    const mesh = art.effects.scene.children.list.find(
      (o) => o.type === 'Mesh2D' && o.texture.key === k,
    );
    return mesh ? mesh.vertices.reduce((sum, v) => sum + v, 0) : null;
  }, key);

for (const [room, key] of [
  ['l5_root_heart', 'mr_tree'],
  ['k5_ledger_deep', 'dw_back'],
] as const)
  test(`F40-TC-04 ${room}: trùm là một hình liền, uốn liên tục, không lỗi tải ảnh`, async ({
    page,
  }) => {
    test.setTimeout(180000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
    });
    await page.goto(`/?intro=0&newgame=1&audio=0&autofx=0&fx=-bloom,-lighting&room=${room}`);
    await page.locator('#start-overlay').click();
    await page.waitForFunction(
      () => (window as unknown as G).__game?.sprites !== undefined,
      undefined,
      WAIT,
    );
    const first = await shapeOf(page, key);
    expect(first).not.toBeNull();
    await expect.poll(() => shapeOf(page, key), WAIT).not.toBe(first);
    expect(errors).toEqual([]);
  });
