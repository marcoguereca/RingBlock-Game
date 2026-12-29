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

/** Abre el juego y pasa la pantalla de bienvenida. */
async function open(page: Page): Promise<void> {
  // El tutorial tiene su propia prueba: aquí ya está visto.
  await page.addInitScript(() => {
    if (!localStorage.getItem('ringblock.progress')) localStorage.setItem('ringblock.progress', JSON.stringify({ version: 1, progress: { tutorial: 1 } }));
  });
  await page.goto('/');
  await page.locator('#intro-play').click();
}

test('se dibuja el ring y dos jugadores pueden pelear con el teclado', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await open(page);
  await page.waitForFunction(() => (window.__THREE_GAME_DIAGNOSTICS__?.frame ?? 0) > 10);
  expect(await canvasIsDrawn(page)).toBe(true);

  // Al abrir se ve el taller-isla (etapa 8), con el robot en la estación del Torneo.
  await expect(page.locator('#island-ui')).toBeVisible();
  await expect(page.locator('#station-name')).toHaveText('Torneo');

  if (info.project.name.includes('mobile')) {
    // Celular (etapa 5): solo contra la computadora, con cruceta y botón de embestida.
    const frames = (n: number) => page.evaluate((f) => window.__THREE_GAME_TEST_HOOKS__!.advanceFrames(f), n);
    await page.locator('#island-ui [data-rules="pro"]').tap();
    // En celular, 2 jugadores es solo en línea: no hay teclado que compartir.
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown'); // pasa por la tienda
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#station-name')).toHaveText('2 jugadores');
    await page.locator('#station-enter').tap();
    await expect(page.locator('#online-invite')).toBeVisible();
    await expect(page.locator('#online-local')).toBeHidden();
    await page.locator('#online .back').tap();
    await page.keyboard.press('ArrowUp');
    await expect(page.locator('#station-name')).toHaveText('1 jugador');
    await page.locator('#station-enter').tap();
    await page.locator('[data-level="facil"]').tap();
    await page.locator('#pick-0 .ready').tap();
    await expect(page.locator('#touch-controls')).toBeVisible();
    await page.evaluate(() => {
      const hooks = window.__THREE_GAME_TEST_HOOKS__!;
      hooks.setPausedForScreenshot(true);
      hooks.setState('fixed-start-pro');
      hooks.advanceFrames(5 * 60 + 5); // cuenta regresiva de Clásico
    });
    const start = (await diag(page)).robots[0];
    // Dedo en la parte de arriba de la palanca: el robot sube una casilla.
    const pad = (await page.locator('.stick').boundingBox())!;
    await page.mouse.move(pad.x + pad.width / 2, pad.y + 14);
    await page.mouse.down();
    await frames(8);
    await page.mouse.up();
    await frames(20);
    expect((await diag(page)).robots[0]).toMatchObject({ x: start.x, y: start.y - 1 });
    await info.attach('mobile', { body: await page.screenshot({ path: `artifacts/etapa8-${info.project.name}-pelea.png` }), contentType: 'image/png' });
    expect(errors).toEqual([]);
    return;
  }

  // El juego se avanza cuadro por cuadro (60/s) para no depender de la velocidad de la máquina.
  const frames = (n: number) => page.evaluate((f) => window.__THREE_GAME_TEST_HOOKS__!.advanceFrames(f), n);
  // Contra la computadora (Difícil): elegir robot con F y dejar que juegue sola hasta ganar.
  await page.keyboard.press('ArrowRight'); // Torneo → 1 jugador
  await expect(page.locator('#station-name')).toHaveText('1 jugador');
  await page.locator('#station-enter').click();
  await page.locator('[data-level="dificil"]').click();
  await expect(page.locator('#pick-1 .who')).toHaveText('Computadora · Difícil');
  await page.keyboard.press('KeyF');
  await frames(2);
  expect((await diag(page)).screen).toBe('playing');
  for (let i = 0; i < 60 && (await diag(page)).bout.phase !== 'matchOver'; i++) await frames(60);
  await expect(page.locator('#match-title')).toHaveText('¡Gana la computadora!');
  await info.attach('cpu', { body: await page.screenshot({ path: `artifacts/etapa8-${info.project.name}-cpu.png` }), contentType: 'image/png' });
  await page.locator('#menu-button').click();

  // Elegir robot (2 jugadores): Jugar abre la pantalla, cada jugador cambia y confirma, y empieza la pelea.
  await expect(page.locator('#island-ui')).toBeVisible();
  await page.keyboard.press('ArrowDown'); // 1 jugador → tienda
  await page.keyboard.press('ArrowDown'); // tienda → 2 jugadores
  await expect(page.locator('#station-name')).toHaveText('2 jugadores');
  await page.keyboard.press('Enter');
  await page.locator('#online-local').click();
  await expect(page.locator('#select')).toBeVisible();
  await page.keyboard.press('KeyD');
  await expect(page.locator('#pick-0 .name')).toHaveText('Speedy');
  await page.keyboard.press('KeyF');
  await page.keyboard.press('KeyL');
  await frames(2);
  expect((await diag(page)).screen).toBe('playing');
  await info.attach('elegir', { body: await page.screenshot({ path: `artifacts/etapa8-${info.project.name}-pelea.png` }), contentType: 'image/png' });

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
  await expect(page.locator('#island-ui')).toBeVisible();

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
  await open(page);
  await page.locator('#tut-skip').click(); // sin avance que leer, para el juego es la primera vez
  await page.waitForFunction(() => (window.__THREE_GAME_DIAGNOSTICS__?.frame ?? 0) > 10);
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.setPausedForScreenshot(true));
  const frames = (n: number) => page.evaluate((k) => window.__THREE_GAME_TEST_HOOKS__!.advanceFrames(k), n);

  await expect(page.locator('#station-name')).toHaveText('Torneo');
  await expect(page.locator('#station-desc')).toContainText('Koi');
  await page.locator('#station-enter').click();
  await expect(page.locator('#tournament')).toBeVisible();
  await expect(page.locator('#tour-name')).toHaveText('Koi');
  await expect(page.locator('#tournament')).toHaveAttribute('data-state', 'current');
  // La siguiente islita está en la niebla: se ve, pero no se puede pelear.
  await page.locator('#tour-next').click();
  await expect(page.locator('#tour-name')).toHaveText('???');
  await expect(page.locator('#tour-fight')).toBeDisabled();
  await expect(page.locator('#tour-desc')).toContainText('Bosque de bambú'); // el lugar se ve aunque esté bloqueado
  await page.locator('#tour-prev').click();

  // Contra Koi sin moverse: gana el rival y el torneo no avanza.
  await page.locator('#tour-fight').click();
  await expect(page.locator('#pick-1 .who')).toContainText('Koi');
  await page.keyboard.press('KeyF');
  for (let i = 0; i < 400 && (await diag(page)).bout.phase !== 'matchOver'; i++) await frames(60);
  await expect(page.locator('#match-title')).toHaveText('¡Gana Koi!');
  await expect(page.locator('#rematch-button')).toContainText('Revancha');
  await expect(page.locator('#menu-button')).toHaveText('Torneo');
  await expect(page.locator('#match-reward')).toBeHidden();

  // Con dos rivales vencidos, el progreso sobrevive a recargar.
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.setProgress(2));
  await page.reload();
  await page.locator('#intro-play').click(); // al recargar sale otra vez la bienvenida
  await page.waitForFunction(() => (window.__THREE_GAME_DIAGNOSTICS__?.frame ?? 0) > 10);
  await page.locator('#island-ui [data-rules="pro"]').click();
  await expect(page.locator('#station-desc')).toContainText('Kitsune');
  await page.keyboard.press('Enter');
  await expect(page.locator('#tour-title')).toHaveText('Torneo · Clásico');
  await expect(page.locator('#tour-progress')).toHaveText('2 de 5 vencidos');
  await expect(page.locator('#tour-name')).toHaveText('Kitsune');
  expect(errors).toEqual([]);
});

test('ambientes: Tanuki pelea en el bambú con tallos y en Clásico el volcán no tiene lava', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('vibrate') && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await page.waitForFunction(() => (window.__THREE_GAME_DIAGNOSTICS__?.frame ?? 0) > 10);
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.setPausedForScreenshot(true));
  const frames = (n: number) => page.evaluate((k) => window.__THREE_GAME_TEST_HOOKS__!.advanceFrames(k), n);

  // Arcade contra Tanuki: bosque de bambú y, a los 4 s, la primera sombra de un tallo.
  await page.evaluate(() => {
    const h = window.__THREE_GAME_TEST_HOOKS__!;
    h.setProgress(5);
    h.startRival(1);
  });
  await expect(page.locator('#pick-1 .who')).toContainText('Bosque de bambú');
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.setState('fight'));
  expect((await diag(page)).environment).toBe('bambu');
  let warned = false;
  for (let i = 0; i < 40 && !warned; i++) {
    await frames(30);
    const d = await diag(page);
    warned = d.hazard.warning > 0 || d.bout.phase !== 'fighting';
  }
  expect(warned).toBe(true);
  expect(await canvasIsDrawn(page)).toBe(true);

  // Clásico contra Ryu: paisaje de volcán, sin casillas de lava.
  await page.evaluate(() => {
    const h = window.__THREE_GAME_TEST_HOOKS__!;
    h.setState('tournament-pro');
    h.startRival(4);
    h.setState('fight-pro');
  });
  const pro = await diag(page);
  expect(pro.environment).toBe('volcan');
  expect(pro.hazard.kind).toBeNull();
  await frames(60 * 12);
  expect((await diag(page)).hazard.gone).toBe(0);
  expect(errors).toEqual([]);
});

test('ambientes: viento en la azotea y hielo en el monte nevado (2 jugadores quietos)', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('vibrate') && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await page.waitForFunction(() => (window.__THREE_GAME_DIAGNOSTICS__?.frame ?? 0) > 10);
  for (const [env, kind] of [
    ['azotea', 'wind'],
    ['nevado', 'ice'],
  ] as const) {
    await page.evaluate((e) => {
      const h = window.__THREE_GAME_TEST_HOOKS__!;
      h.setPausedForScreenshot(true);
      h.setOpponent(null);
      h.setEnvironment(e);
      h.setState('fight');
      h.advanceFrames(1);
    }, env);
    const d = await diag(page);
    expect(d.environment).toBe(env);
    expect(d.hazard.kind).toBe(kind);
    let warned = false;
    for (let i = 0; i < 40 && !warned; i++) {
      await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.advanceFrames(30));
      warned = (await diag(page)).hazard.warning > 0;
    }
    expect(warned, env).toBe(true);
    expect(await canvasIsDrawn(page)).toBe(true);
  }
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.setEnvironment(null));
  expect(errors).toEqual([]);
});
