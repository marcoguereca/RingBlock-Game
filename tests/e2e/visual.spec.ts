import { expect, test, type Page } from '@playwright/test';
import { PNG } from 'pngjs';

// Robot probador (etapas 1 a 6): abre el juego, revisa que se dibuje y juega una ronda con el teclado.

async function canvasIsDrawn(page: Page): Promise<boolean> {
  const png = PNG.sync.read(await page.locator('#game-canvas').screenshot());
  const buckets = new Set<string>();
  const stride = Math.max(1, Math.floor((png.width * png.height) / 4096));
  for (let px = 0; px < png.width * png.height; px += stride) {
    const o = px * 4;
    buckets.add(`${png.data[o] >> 4},${png.data[o + 1] >> 4},${png.data[o + 2] >> 4}`);
  }
  return buckets.size > 8;
}

const diag = (page: Page) => page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__!);

test('se dibuja el ring y dos jugadores pueden pelear con el teclado', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');
  await page.waitForFunction(() => (window.__THREE_GAME_DIAGNOSTICS__?.frame ?? 0) > 10);
  expect(await canvasIsDrawn(page)).toBe(true);

  // Al abrir se ve el menú.
  await expect(page.locator('#menu')).toBeVisible();

  if (info.project.name.includes('mobile')) {
    // Celular (etapa 5): solo contra la computadora, con cruceta y botón de embestida.
    const frames = (n: number) => page.evaluate((f) => window.__THREE_GAME_TEST_HOOKS__!.advanceFrames(f), n);
    await page.locator('[data-mode="pro"]').tap();
    await expect(page.locator('[data-local]')).toBeHidden();
    await page.locator('[data-solo]').tap();
    await page.locator('[data-level="facil"]').tap();
    await page.locator('#pick-0 .ready').tap();
    await expect(page.locator('#touch-controls')).toBeVisible();
    await page.evaluate(() => {
      const hooks = window.__THREE_GAME_TEST_HOOKS__!;
      hooks.setPausedForScreenshot(true);
      hooks.setState('fixed-start-pro');
      hooks.advanceFrames(5 * 60 + 5); // cuenta regresiva de Pro
    });
    const start = (await diag(page)).robots[0];
    // Dedo en la flecha de arriba de la cruceta: el robot sube una casilla.
    const pad = (await page.locator('.dpad').boundingBox())!;
    await page.mouse.move(pad.x + pad.width / 2, pad.y + 14);
    await page.mouse.down();
    await frames(8);
    await page.mouse.up();
    await frames(20);
    expect((await diag(page)).robots[0]).toMatchObject({ x: start.x, y: start.y - 1 });
    await info.attach('mobile', { body: await page.screenshot({ path: `artifacts/etapa5-${info.project.name}-pelea.png` }), contentType: 'image/png' });
    expect(errors).toEqual([]);
    return;
  }

  // El juego se avanza cuadro por cuadro (60/s) para no depender de la velocidad de la máquina.
  const frames = (n: number) => page.evaluate((f) => window.__THREE_GAME_TEST_HOOKS__!.advanceFrames(f), n);
  // Contra la computadora (Difícil): elegir robot con F y dejar que juegue sola hasta ganar.
  await page.locator('[data-mode="arcade"]').click();
  await page.locator('[data-solo]').click();
  await page.locator('[data-level="dificil"]').click();
  await expect(page.locator('#pick-1 .who')).toHaveText('Computadora · Difícil');
  await page.keyboard.press('KeyF');
  await frames(2);
  expect((await diag(page)).screen).toBe('playing');
  for (let i = 0; i < 60 && (await diag(page)).bout.phase !== 'matchOver'; i++) await frames(60);
  await expect(page.locator('#match-title')).toHaveText('¡Gana la computadora!');
  await info.attach('cpu', { body: await page.screenshot({ path: `artifacts/etapa4-${info.project.name}-cpu.png` }), contentType: 'image/png' });
  await page.locator('#menu-button').click();

  // Elegir robot (2 jugadores): Jugar abre la pantalla, cada jugador cambia y confirma, y empieza la pelea.
  await page.locator('[data-mode="arcade"]').click();
  await page.locator('[data-local]').click();
  await expect(page.locator('#select')).toBeVisible();
  await page.keyboard.press('KeyD');
  await expect(page.locator('#pick-0 .name')).toHaveText('Speedy');
  await page.keyboard.press('KeyF');
  await page.keyboard.press('KeyL');
  await frames(2);
  expect((await diag(page)).screen).toBe('playing');
  await info.attach('elegir', { body: await page.screenshot({ path: `artifacts/etapa3-${info.project.name}-pelea.png` }), contentType: 'image/png' });

  const tap = async (key: string) => {
    await page.keyboard.down(key);
    await frames(2);
    await page.keyboard.up(key);
    await frames(20);
  };
  await page.evaluate(() => {
    const hooks = window.__THREE_GAME_TEST_HOOKS__!;
    hooks.setPausedForScreenshot(true);
    hooks.setState('fixed-start'); // salidas fijas para poder predecir la jugada
  });

  // Jugador 2 sube y baja con las flechas.
  await tap('ArrowUp');
  expect((await diag(page)).robots[1]).toMatchObject({ x: 6, y: 3 });
  await tap('ArrowDown');
  expect((await diag(page)).robots[1]).toMatchObject({ x: 6, y: 4, mode: 'idle' });

  // Jugador 1 carga la embestida completa y la suelta: saca al Jugador 2 del ring.
  await page.keyboard.down('KeyF');
  await frames(60);
  expect((await diag(page)).robots[0].mode).toBe('charging');
  await info.attach('cargando', { body: await page.screenshot({ path: `artifacts/etapa1-${info.project.name}-cargando.png` }), contentType: 'image/png' });
  await page.keyboard.up('KeyF');
  await frames(40);
  expect((await diag(page)).bout.wins).toEqual([1, 0]);
  await expect(page.locator('#callout-title')).toHaveText('Asalto para el Jugador 1');
  await info.attach('asalto', { body: await page.screenshot({ path: `artifacts/etapa2-${info.project.name}-asalto.png` }), contentType: 'image/png' });

  // Tras la pausa empieza el asalto 2 y se gana la partida 2–0.
  await frames(160);
  expect((await diag(page)).bout.round).toBe(2);
  await page.keyboard.down('KeyF');
  await frames(60);
  await page.keyboard.up('KeyF');
  await frames(200);
  await expect(page.locator('#match-over')).toBeVisible();
  await expect(page.locator('#match-score')).toHaveText('2 – 0');

  // R = revancha con el marcador en cero.
  await page.keyboard.press('KeyR');
  await frames(2);
  expect((await diag(page)).bout.wins).toEqual([0, 0]);
  await expect(page.locator('#match-over')).toBeHidden();

  // Pausa: Esc detiene el juego y "Reiniciar partida" empieza de cero.
  await frames(30);
  await page.keyboard.press('Escape');
  await frames(1);
  await expect(page.locator('#pause')).toBeVisible();
  const pausedTick = (await diag(page)).tick;
  await frames(30);
  expect((await diag(page)).tick).toBe(pausedTick);
  await page.locator('#restart-button').click();
  await frames(1);
  expect((await diag(page)).paused).toBe(false);
  await expect(page.locator('#pause')).toBeHidden();
  await page.keyboard.press('Escape');
  await page.locator('#quit-button').click();
  await frames(1);
  await expect(page.locator('#menu')).toBeVisible();

  // El botón con forma de control abre y cierra el panel de controles.
  await page.locator('#controls-button').click();
  await expect(page.locator('#controls-panel')).toBeVisible();
  await expect(page.locator('#controls-panel')).toContainText('Jugador 2');
  await page.keyboard.press('Escape');
  await expect(page.locator('#controls-panel')).toBeHidden();

  expect(errors).toEqual([]);
});

test('torneo: perder no avanza, el progreso se guarda y un guardado dañado no rompe el juego', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('vibrate') && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  // Solo en la primera carga (al recargar debe quedar lo que guardó el juego).
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('roto')) {
      sessionStorage.setItem('roto', '1');
      localStorage.setItem('ringblock.progress', '{guardado roto');
    }
  });
  await page.goto('/');
  await page.waitForFunction(() => (window.__THREE_GAME_DIAGNOSTICS__?.frame ?? 0) > 10);
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.setPausedForScreenshot(true));
  const frames = (n: number) => page.evaluate((k) => window.__THREE_GAME_TEST_HOOKS__!.advanceFrames(k), n);

  await page.locator('[data-mode="arcade"]').click();
  await expect(page.locator('#menu-tour-sub')).toContainText('Rivet');
  await page.locator('[data-tournament]').click();
  await expect(page.locator('#tournament')).toBeVisible();
  await expect(page.locator('.rival-row.current')).toContainText('Rivet');
  await expect(page.locator('.rival-row.locked')).toHaveCount(4);

  // Contra Rivet sin moverse: gana el rival y el torneo no avanza.
  await page.locator('.rival-row.current').click();
  await expect(page.locator('#pick-1 .who')).toContainText('Rivet');
  await page.keyboard.press('KeyF');
  for (let i = 0; i < 400 && (await diag(page)).bout.phase !== 'matchOver'; i++) await frames(60);
  await expect(page.locator('#match-title')).toHaveText('¡Gana Rivet!');
  await expect(page.locator('#rematch-button')).toContainText('Revancha');
  await expect(page.locator('#menu-button')).toHaveText('Torneo');
  await expect(page.locator('#match-reward')).toBeHidden();

  // Con dos rivales vencidos, el progreso sobrevive a recargar.
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.setProgress(2));
  await page.reload();
  await page.waitForFunction(() => (window.__THREE_GAME_DIAGNOSTICS__?.frame ?? 0) > 10);
  await page.locator('[data-mode="pro"]').click();
  await expect(page.locator('#menu-tour-sub')).toContainText('Skid');
  await page.locator('[data-tournament]').click();
  await expect(page.locator('.rival-row.beaten')).toHaveCount(2);
  expect(errors).toEqual([]);
});
