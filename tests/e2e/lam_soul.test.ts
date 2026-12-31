import { expect, test, type Page } from '@playwright/test';

interface Probe {
  __player: { body: { x: number; y: number }; vy: number };
  __game: {
    save: { state: { abilities: Set<string> } };
    sprites: {
      lam: { clipName: string };
      effects: { scene: { children: { list: { visible: boolean; text?: string }[] } } };
    };
  };
}

const FX = 'fx=-lut,-grain,-vignette,-chromaticAberration,-bloom';
const WAIT = { timeout: 60000, polling: 'raf' as const };

async function boot(page: Page, query: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`/?intro=0&newgame=1&audio=0&autofx=0&${FX}&${query}`);
  await page.locator('#start-overlay').click();
  await page.waitForFunction(
    () => (window as unknown as Partial<Probe>).__game?.sprites !== undefined,
    undefined,
    { timeout: 90000 },
  );
  return errors;
}

/** Giữ Lam lơ lửng cạnh nụ hoa đầu tiên của Lối Mòn Rêu tới khi chữ `text` hiện. */
const hintNearBud = (page: Page, text: string): Promise<unknown> =>
  page.waitForFunction(
    (want) => {
      const w = window as unknown as Probe;
      Object.assign(w.__player.body, { x: 1400, y: 850 });
      w.__player.vy = 0;
      return w.__game.sprites.effects.scene.children.list.some((o) => o.visible && o.text === want);
    },
    text,
    WAIT,
  );

const learnVine = (page: Page): Promise<unknown> =>
  page.evaluate(() =>
    (window as unknown as Probe).__game.save.state.abilities.add('ability_firefly_vine'),
  );

test('F36-TC-15 Lam xoay người khi đổi hướng', async ({ page }) => {
  const errors = await boot(page, 'room=r1_sanh_ve');
  const clip = (name: string): Promise<unknown> =>
    page.waitForFunction(
      (n) => (window as unknown as Probe).__game.sprites.lam.clipName === n,
      name,
      WAIT,
    );
  await page.keyboard.down('KeyD');
  await clip('run');
  const turned = clip('turn');
  await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyA');
  await turned;
  await page.keyboard.up('KeyA');
  expect(errors).toEqual([]);
});

test('F36-TC-15 chữ nhắc ở nụ hoa đu dây: thiếu kỹ năng, rồi bàn phím', async ({ page }) => {
  const errors = await boot(page, 'room=l1_moss_path');
  await hintNearBud(page, 'Cần Dây Leo Đom Đóm');
  await learnVine(page);
  await hintNearBud(page, 'E: đu dây');
  expect(errors).toEqual([]);
});

test('F36-TC-15 chữ nhắc ở nụ hoa đu dây trên màn cảm ứng', async ({ page }) => {
  const errors = await boot(page, 'room=l1_moss_path&touch=1');
  await learnVine(page);
  await hintNearBud(page, '✋ Đu dây');
  expect(errors).toEqual([]);
});
