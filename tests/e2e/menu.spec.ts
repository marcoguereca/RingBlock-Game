import { expect, test, type Page } from '@playwright/test';

// El menú: la calle del gran estadio, sus ocho opciones, sus áreas y sus carteles.

const street = (page: Page) => page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__!.street);
const state = (page: Page, name: string) => page.evaluate((s) => window.__THREE_GAME_TEST_HOOKS__!.setState(s), name);
const frames = (page: Page, n: number) => page.evaluate((k) => window.__THREE_GAME_TEST_HOOKS__!.advanceFrames(k), n);

async function open(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('vibrate') && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('ringblock.progress', JSON.stringify({ version: 1, progress: { tutorial: 1 } })));
  await page.goto('/');
  await page.locator('#intro-play').click();
  await expect(page.locator('#island-ui')).toBeVisible();
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.setPausedForScreenshot(true));
  return errors;
}

test('se maneja con las teclas y al soltarlas se detiene', async ({ page }) => {
  await open(page);
  expect(await street(page)).toMatchObject({ area: 'estadio', station: 'torneo' });
  await page.keyboard.down('ArrowRight');
  await frames(page, 30);
  await expect(page.locator('#station-name')).toHaveText('Rueda por aquí');
  await expect(page.locator('#station-enter')).toBeHidden();
  // Se pierde la ventana con la tecla apretada: no se queda rodando.
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await frames(page, 200);
  expect((await street(page)).area).toBe('estadio');
  await page.keyboard.up('ArrowRight');
});

test('los botones de área llevan al robot y luego Enter entra a la opción', async ({ page }) => {
  const errors = await open(page);
  for (const area of ['taller', 'online', 'festival', 'yokozuna', 'estadio']) {
    const button = page.locator(`[data-area="${area}"]`);
    await button.click();
    await frames(page, 96); // 1.6 segundos
    expect(await street(page)).toMatchObject({ area, moving: false });
    await expect(button).toHaveAttribute('aria-current', 'true');
  }
  await state(page, 'station:solo');
  await page.locator('[data-area="taller"]').click();
  await state(page, 'station:solo');
  await page.keyboard.press('Enter');
  await expect(page.locator('#menu')).toBeVisible();
  expect(errors).toEqual([]);
});

test('se entra a las ocho opciones, y al volver el robot sigue ahí', async ({ page }) => {
  const errors = await open(page);
  const opens: Record<string, string> = { config: '#settings', garaje: '#garage', solo: '#menu', royale: '#royale', torneo: '#tournament', dos: '#online', retos: '#shop', referee: '#challenge' };
  for (const [id, panel] of Object.entries(opens)) {
    await state(page, `station:${id}`);
    await page.keyboard.press('Enter');
    await expect(page.locator(panel), id).toBeVisible();
    await state(page, 'island');
    if (id === 'config') await page.keyboard.press('Escape');
    await frames(page, 2);
    expect((await street(page)).station).toBe(id);
  }
  expect(errors).toEqual([]);
});

test('arrastrar maneja al robot y soltar sobre un letrero no entra', async ({ page }) => {
  await open(page);
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width / 2, height * 0.6);
  await page.mouse.down();
  await page.mouse.move(width / 2 - 80, height * 0.6, { steps: 4 });
  await frames(page, 60);
  await page.mouse.up();
  await frames(page, 60);
  expect(await street(page)).toMatchObject({ area: 'estadio', moving: false });
  expect((await street(page)).station).not.toBe('torneo');
  expect(await page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__!.screen)).toBe('island');
});

test('torneo en celular: la tarjeta del rival no tapa el mapa y se puede tocar', async ({ page }, info) => {
  test.skip(!info.project.name.includes('mobile'), 'solo celular');
  await page.addInitScript(() => localStorage.setItem('ringblock.progress', JSON.stringify({ version: 1, progress: { tutorial: 1 } })));
  await page.goto('/');
  await page.locator('#intro-play').click();
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.setState('station:torneo'));
  await page.locator('#station-enter').click();
  const card = page.locator('.tour-card');
  await expect(card).toBeVisible();
  const box = (await card.boundingBox())!;
  const { width, height } = page.viewportSize()!;
  expect(box.x).toBeGreaterThan(width * 0.6);
  expect(box.y).toBeGreaterThan(40);
  expect(box.y + box.height).toBeLessThanOrEqual(height);
  // «Pelear» cabe dentro de la tarjeta.
  const fight = (await page.locator('#tour-fight').boundingBox())!;
  expect(fight.x + fight.width).toBeLessThan(box.x + box.width - 6);
});
