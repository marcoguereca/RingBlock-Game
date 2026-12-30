import { expect, test, type Page, type TestInfo } from '@playwright/test';

// El tutorial completo, con los controles de verdad (teclado o dedo), en computadora y celular acostado.

const step = (page: Page) => page.evaluate(() => document.body.dataset.tutorial ?? null);
const frames = (page: Page, n: number) => page.evaluate((f) => window.__THREE_GAME_TEST_HOOKS__!.advanceFrames!(f), n);
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('ringblock.progress') ?? '{}').progress);
/** El tiempo lo lleva la prueba, para que no dependa de qué tan rápida es la máquina. */
const hold = (page: Page) => page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.setPausedForScreenshot(true));

async function open(page: Page, language: 'es' | 'en' = 'es'): Promise<void> {
  await page.addInitScript((lang) => localStorage.setItem('ringblock.settings', JSON.stringify({ version: 1, settings: { language: lang } })), language);
  await page.goto('/');
  await page.locator('#intro-play').click();
  await expect(page.locator('#tutorial')).toBeVisible();
  await hold(page);
}

/** Aprieta un control del robot `n` cuadros y lo suelta. */
async function press(page: Page, mobile: boolean, control: 'right' | 'charge', n: number): Promise<void> {
  await frames(page, 4);
  if (!mobile) {
    const key = control === 'right' ? 'd' : 'f';
    await page.keyboard.down(key);
    await frames(page, n);
    await page.keyboard.up(key);
    return;
  }
  const box = (await page.locator(control === 'right' ? '#touch-controls .stick' : '#touch-controls .dash').boundingBox())!;
  await page.mouse.move(box.x + box.width * (control === 'right' ? 0.9 : 0.5), box.y + box.height / 2);
  await page.mouse.down();
  await frames(page, n);
  await page.mouse.up();
}

/** El globo cabe en la pantalla y no tapa los controles táctiles. */
async function fits(page: Page): Promise<void> {
  const bad = await page.evaluate(() => {
    const r = document.getElementById('tut-box')!.getBoundingClientRect();
    const out = r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight;
    const hit = [...document.querySelectorAll('#touch-controls .stick, #touch-controls .dash')]
      .map((e) => e.getBoundingClientRect())
      .some((b) => b.width && Math.min(b.right, r.right) > Math.max(b.left, r.left) && Math.min(b.bottom, r.bottom) > Math.max(b.top, r.top));
    return out || hit;
  });
  expect(bad, `globo en ${await step(page)}`).toBe(false);
}

async function shot(page: Page, info: TestInfo, lang: string): Promise<void> {
  await frames(page, 15);
  await fits(page);
  await page.screenshot({ path: info.outputPath(`${lang}-${await step(page)}.png`) });
}

/** «Repetir tutorial»: en computadora, en los controles; en celular, en la ayuda. */
async function repeat(page: Page, info: TestInfo): Promise<void> {
  const mobile = info.project.name.includes('mobile');
  await page.locator(mobile ? '#help-button' : '#controls-button').click();
  await page.screenshot({ path: info.outputPath('repetir.png') });
  await page.locator(mobile ? '#help-tutorial' : '#tutorial-again').click();
}

const next = (page: Page) => page.locator('#tut-next').click();

/** Hasta tener las cuchillas y estar en el taller. */
async function untilWorkshop(page: Page, info: TestInfo, lang = 'es'): Promise<void> {
  const mobile = info.project.name.includes('mobile');
  // Empieza directo: bienvenida y a moverse, sin nada que aceptar.
  expect(await step(page)).toBe('move');
  await expect(page.locator('#tut-title')).toHaveText(lang === 'es' ? '¡Bienvenido al tutorial!' : 'Welcome to the tutorial!');
  await shot(page, info, lang);
  // Otro control no avanza.
  await press(page, mobile, 'charge', 60);
  expect(await step(page)).toBe('move');
  await press(page, mobile, 'right', 90);
  await frames(page, 100);
  expect(await step(page)).toBe('dash');
  await shot(page, info, lang);
  await press(page, mobile, 'charge', 8);
  await frames(page, 10);
  await expect(page.locator('#tut-text')).toHaveText(lang === 'es' ? /Muy rápido/ : /Too fast/);
  for (const [now, after] of [['dash', 'push'], ['push', 'out'], ['out', 'heat']]) {
    expect(await step(page)).toBe(now);
    if (now !== 'dash') await shot(page, info, lang);
    await press(page, mobile, 'charge', 80);
    await frames(page, 130);
    expect(await step(page)).toBe(after);
  }
  await shot(page, info, lang);
  await next(page);
  expect(await step(page)).toBe('edge');
  await shot(page, info, lang);
  await next(page);
  expect(await step(page)).toBe('round');
  await shot(page, info, lang);
  // En celular se da por ganado: palanca y botón a la vez necesitan dos dedos.
  if (mobile) await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.setState('tutorial-won'));
  else await winRound(page);
  await frames(page, 100);
  expect(await step(page)).toBe('prize');
}

/** Se forma en la fila del rival, se acerca y embiste, hasta sacarlo. */
async function winRound(page: Page): Promise<void> {
  for (let i = 0; i < 60 && (await step(page)) === 'round'; i++) {
    const { robots } = await page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__! as unknown as { robots: { x: number; y: number }[] });
    const dx = robots[1].x - robots[0].x;
    const dy = robots[1].y - robots[0].y;
    const lined = !dx || !dy;
    const sideways = lined ? !dy : Math.abs(dx) < Math.abs(dy);
    const key = sideways ? (dx > 0 ? 'd' : 'a') : dy > 0 ? 's' : 'w';
    const ram = lined && Math.abs(dx + dy) <= 3;
    if (ram) await page.keyboard.down('f');
    await page.keyboard.down(key);
    await frames(page, ram ? 45 : 5);
    await page.keyboard.up(key);
    if (ram) await page.keyboard.up('f');
    await frames(page, ram ? 40 : 14);
  }
}

test('se juega completo y termina listo para pelear', async ({ page }, info) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const mobile = info.project.name.includes('mobile');
  const lang = mobile ? 'en' : 'es';
  await open(page, lang);
  await untilWorkshop(page, info, lang);
  await expect(page.locator('#prize')).toBeVisible();
  expect((await saved(page)).tutorial).toBe(2);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: info.outputPath(`${lang}-prize.png`) });
  await page.locator('#prize button').click();
  await frames(page, 2);

  // El taller se ve primero por fuera, y se entra tocándolo.
  expect(await step(page)).toBe('garaje');
  await frames(page, 90);
  await shot(page, info, lang);
  await page.locator('#tut-ring').click();
  expect(await step(page)).toBe('bench');
  await shot(page, info, lang);
  // Lo demás no responde.
  await page.locator('#garage-back').click({ force: true });
  expect(await step(page)).toBe('bench');
  await expect(page.locator('#garage')).toBeVisible();
  await next(page);
  await shot(page, info, lang);
  await page.locator('#garage .slots [data-slot="laterales"]').click();
  await expect.poll(() => step(page)).toBe('part');
  await shot(page, info, lang);
  await page.locator('#garage .options [data-source="estreno"]').click();
  await expect.poll(() => step(page)).toBe('slow');
  expect((await saved(page)).builds.brick.laterales).toBe('estreno');
  await shot(page, info, lang);
  await next(page);

  expect(await step(page)).toBe('sideHold');
  await shot(page, info, lang);
  await press(page, mobile, 'charge', 90);
  await frames(page, 100);
  expect(await step(page)).toBe('sidePush');
  await shot(page, info, lang);
  await press(page, mobile, 'charge', 90);
  await frames(page, 130);
  expect(await step(page)).toBe('sideEdge');
  await shot(page, info, lang);
  await next(page);

  for (const id of ['config', 'solo', 'royale', 'dos', 'retos', 'referee', 'rules', 'areas', 'map', 'win']) {
    expect(await step(page)).toBe(id);
    // El robot ya llegó: lo que se explica se ve completo.
    await frames(page, 110);
    await shot(page, info, lang);
    await next(page);
  }
  expect(await step(page)).toBe('go');
  await shot(page, info, lang);
  await page.locator('#tour-fight').click();
  await expect(page.locator('#select')).toBeVisible();
  await expect(page.locator('#tutorial')).toBeHidden();
  expect((await saved(page)).beaten).toBe(0);
  expect(errors).toEqual([]);

  // Ya no vuelve a salir.
  await page.reload();
  await page.locator('#intro-play').click();
  await expect(page.locator('#island-ui')).toBeVisible();
  await expect(page.locator('#tutorial')).toBeHidden();
});

test('saltar lleva al estadio sin cuchillas, y se puede repetir', async ({ page }, info) => {
  await open(page);
  await page.locator('#tut-skip').click();
  await expect(page.locator('#station-name')).toBeVisible();
  expect((await saved(page)).tutorial).toBe(1);
  await repeat(page, info);
  await expect(page.locator('#tutorial')).toBeVisible();
  expect(await step(page)).toBe('move');
  // La pausa también sirve para salir.
  await page.locator('#pause-button').click();
  await page.locator('#quit-button').click();
  await expect(page.locator('#station-name')).toBeVisible();
  expect(await step(page)).toBe(null);
});

test('cerrar después del regalo: vuelve a empezar y las cuchillas siguen', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    window.__THREE_GAME_TEST_HOOKS__!.setState('tutorial-won');
    window.__THREE_GAME_TEST_HOOKS__!.advanceFrames!(100);
  });
  expect((await saved(page)).tutorial).toBe(2);
  await page.reload();
  await page.locator('#intro-play').click();
  await expect(page.locator('#tutorial')).toBeVisible();
  expect(await step(page)).toBe('move');
  expect((await saved(page)).tutorial).toBe(2);
});

test('repetirlo no cambia el robot que ya estaba armado', async ({ page }, info) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('ringblock.progress')) localStorage.setItem('ringblock.progress', JSON.stringify({ version: 1, progress: { tutorial: 2, beaten: 1, builds: { brick: { llantas: 'koi' } } } }));
  });
  await page.goto('/');
  await page.locator('#intro-play').click();
  await repeat(page, info);
  await page.evaluate(() => {
    window.__THREE_GAME_TEST_HOOKS__!.setState('tutorial-won');
    window.__THREE_GAME_TEST_HOOKS__!.advanceFrames!(100);
  });
  expect(await step(page)).toBe('garaje'); // ya las tenía: sin premio otra vez
  await page.locator('#tut-next').click();
  await page.locator('#tut-next').click();
  await page.locator('#garage .slots [data-slot="laterales"]').click();
  await page.locator('#garage .options [data-source="estreno"]').click();
  await expect.poll(async () => (await saved(page)).builds.brick.laterales).toBe('estreno');
  await page.locator('#tut-skip').click();
  const { builds } = await saved(page);
  expect([builds.brick.llantas, builds.brick.laterales]).toEqual(['koi', null]);
});
