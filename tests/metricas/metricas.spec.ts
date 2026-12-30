import { expect, test as base, type Page } from '@playwright/test';

// Lo que el juego le cuenta a GameAnalytics. Todo gameanalytics.com es de mentira: nada sale a internet.

interface Sent { category: string; event_id?: string; value?: number; session_id: string; length?: number; custom_01?: string; custom_02?: string }

class Ga {
  requests: { url: string; body: string }[] = [];
  /** Peticiones que no contestó esta prueba. */
  leaks: string[] = [];
  blocked = false;

  get events(): Sent[] {
    return this.requests.filter((r) => r.url.endsWith('/events')).flatMap((r) => JSON.parse(r.body) as Sent[]);
  }

  /** 'pelea:empieza:solo', 'Start:torneo:koi', 'user', 'session_end'... */
  get ids(): string[] {
    return this.events.map((e) => e.event_id ?? e.category);
  }

  count(id: string): number {
    return this.ids.filter((x) => x === id).length;
  }

  /** El paquete manda por tandas, cada 8 segundos. */
  async waitFor(...ids: string[]): Promise<void> {
    await expect.poll(() => ids.filter((id) => !this.ids.includes(id)), { timeout: 20_000 }).toEqual([]);
  }
}

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, content-type', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
const OURS = 'x-prueba';
const isGa = (url: string) => /(^|\.)gameanalytics\.com$/.test(new URL(url).hostname);

const test = base.extend<{ ga: Ga }>({
  ga: [
    async ({ context }, use) => {
      const ga = new Ga();
      await context.route((url) => url.hostname !== '127.0.0.1', async (route) => {
        const request = route.request();
        const url = request.url();
        if (!isGa(url)) return route.abort();
        const headers = { ...CORS, [OURS]: '1' };
        if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        ga.requests.push({ url, body: request.postData() ?? '' });
        if (ga.blocked) return route.abort('blockedbyclient');
        const init = !url.endsWith('/events');
        return route.fulfill({ status: init ? 201 : 200, headers, json: init ? { server_ts: Math.floor(Date.now() / 1000), configs: [] } : {} });
      });
      context.on('response', (r) => {
        if (isGa(r.url()) && r.headers()[OURS] !== '1') ga.leaks.push(r.url());
      });
      context.on('requestfailed', (r) => {
        // Lo que se escapa choca con el DNS apagado de la configuración.
        if (isGa(r.url()) && /NAME_NOT_RESOLVED|INTERNET|CONNECTION/.test(r.failure()?.errorText ?? '')) ga.leaks.push(r.url());
      });
      await use(ga);
      expect(ga.leaks).toEqual([]);
    },
    { auto: true },
  ],
});

/** Guardado de partida: con el tutorial visto, salvo que se pida otra cosa. */
async function save(page: Page, progress: object | null = { tutorial: 1 }, extra: Record<string, unknown> = {}): Promise<void> {
  const data: Record<string, unknown> = { 'ringblock.settings': { version: 1, settings: { language: 'es' } }, ...extra };
  if (progress) data['ringblock.progress'] = { version: 1, progress };
  await page.addInitScript((entries) => {
    for (const [key, value] of entries) if (!localStorage.getItem(key)) localStorage.setItem(key, value);
  }, Object.entries(data).map(([key, value]) => [key, JSON.stringify(value)] as const));
}

async function open(page: Page, path = '/'): Promise<void> {
  await page.goto(path);
  await page.locator('#intro-play').click();
}

const state = (page: Page, name: string) => page.evaluate((n) => window.__THREE_GAME_TEST_HOOKS__!.setState(n), name);
const win = (page: Page) => page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.winMatch());
const frames = (page: Page, n: number) => page.evaluate((f) => window.__THREE_GAME_TEST_HOOKS__!.advanceFrames(f), n);
const opponent = (page: Page, level: string | null) => page.evaluate((l) => window.__THREE_GAME_TEST_HOOKS__!.setOpponent(l), level);
const kept = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('GA::') || k === 'ringblock.metrics'));

/** La computadora gana sola. */
async function lose(page: Page): Promise<void> {
  for (let i = 0; i < 60; i++) {
    await frames(page, 60);
    if ((await page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__!.bout.phase)) === 'matchOver') return;
  }
  throw new Error('La pelea no terminó.');
}

async function openSettings(page: Page): Promise<void> {
  await state(page, 'fight');
  await page.locator('#pause-button').click();
  await page.locator('#pause-settings-button').click();
  await expect(page.locator('#settings')).toBeVisible();
}

/** La página se oculta o vuelve, como al cambiar de aplicación en el celular. */
const show = (page: Page, value: 'hidden' | 'visible') =>
  page.evaluate((v) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v });
    document.dispatchEvent(new Event('visibilitychange'));
  }, value);

test('de dónde llega, la carga y una pelea ganada', async ({ page, ga }) => {
  await save(page);
  await open(page, '/?de=tiktok-3');
  await state(page, 'station:solo');
  await page.locator('#station-enter').click();
  await page.locator('[data-level="facil"]').click();
  await page.keyboard.press('KeyF');
  await expect.poll(() => page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__!.screen)).toBe('playing');
  await win(page);
  await ga.waitFor('llegada:tiktok-3', 'carga', 'pelea:empieza:solo', 'pelea:termina:solo:gana', 'hito:pelea1');
  for (const id of ['llegada:tiktok-3', 'carga', 'pelea:empieza:solo', 'pelea:termina:solo:gana', 'hito:pelea1']) expect(ga.count(id)).toBe(1);
  // La pelea de fondo del menú no cuenta.
  expect(ga.ids.filter((id) => id.startsWith('pelea:empieza'))).toHaveLength(1);
  const load = ga.events.find((e) => e.event_id === 'carga')!.value!;
  expect(load).toBeGreaterThan(0);
  expect(load).toBeLessThan(30);
  expect(Math.round(load * 10) / 10).toBe(load);
  expect(new Set(ga.events.map((e) => `${e.custom_01} ${e.custom_02}`))).toEqual(new Set(['tiktok web']));
});

test('perder, la revancha, reiniciar, dos personas y Battle Royale', async ({ page, ga }) => {
  await save(page);
  await open(page);
  await opponent(page, 'dificil');
  await state(page, 'fight');
  await lose(page);
  await page.keyboard.press('KeyR');
  await page.locator('#pause-button').click();
  await page.locator('#restart-button').click();
  await opponent(page, null);
  await state(page, 'fight');
  await win(page);
  for (const people of [1, 2]) {
    await page.evaluate((n) => window.__THREE_GAME_TEST_HOOKS__!.startRoyale(4, n), people);
    await page.keyboard.press('KeyF');
    if (people === 2) await page.keyboard.press('KeyL');
    await expect.poll(() => page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__!.screen)).toBe('playing');
    await win(page);
  }
  await ga.waitFor('pelea:termina:royale:fin');
  expect(ga.ids.filter((id) => /^(pelea|hito)/.test(id))).toEqual([
    'pelea:empieza:solo', 'pelea:termina:solo:pierde', 'hito:pelea1',
    'pelea:empieza:solo', 'pelea:empieza:solo',
    'pelea:empieza:dos', 'pelea:termina:dos:fin',
    'pelea:empieza:royale', 'pelea:termina:royale:gana', 'hito:pelea3',
    'pelea:empieza:royale', 'pelea:termina:royale:fin',
  ]);
});

test('la primera partida cuenta el tutorial, y saltarlo no es una pelea', async ({ page, ga }) => {
  await save(page, null);
  await open(page);
  await expect(page.locator('#tutorial')).toBeVisible();
  await win(page); // ni aunque una lección llegara a ganar la partida
  await page.locator('#tut-skip').click();
  await expect(page.locator('#station-name')).toBeVisible();
  await ga.waitFor('tutorial:salta');
  expect(ga.ids.filter((id) => /^(tutorial|pelea|hito)/.test(id))).toEqual(['tutorial:empieza', 'tutorial:paso:move', 'tutorial:salta']);
});

test('terminar el tutorial', async ({ page, ga }) => {
  test.setTimeout(90_000);
  await save(page, null);
  await open(page);
  await expect(page.locator('#tutorial')).toBeVisible();
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.setPausedForScreenshot(true));
  await state(page, 'tutorial-won');
  await frames(page, 100);
  // El premio no deja cerrarse en su primer segundo.
  await expect(async () => {
    await page.locator('#prize button').click({ timeout: 500 });
    await expect(page.locator('#prize')).toBeHidden({ timeout: 100 });
  }).toPass();
  await frames(page, 2);
  await page.locator('#tut-next').click(); // el taller por fuera
  await page.locator('#tut-next').click();
  await page.locator('#garage .slots [data-slot="laterales"]').click();
  await page.locator('#garage .options [data-source="estreno"]').click();
  const step = () => page.evaluate(() => document.body.dataset.tutorial ?? null);
  await expect.poll(step).toBe('slow');
  await page.locator('#tut-next').click();
  const hold = async (after: string) => {
    await frames(page, 4);
    await page.keyboard.down('f');
    await frames(page, 90);
    await page.keyboard.up('f');
    await frames(page, 130);
    expect(await step()).toBe(after);
  };
  await hold('sidePush');
  await hold('sideEdge');
  for (const id of ['sideEdge', 'config', 'solo', 'royale', 'dos', 'retos', 'referee', 'rules', 'areas', 'map', 'win']) {
    expect(await step()).toBe(id);
    await frames(page, 2);
    await page.locator('#tut-next').click();
  }
  await page.locator('#tour-fight').click();
  await expect(page.locator('#select')).toBeVisible();
  await ga.waitFor('tutorial:termina');
  // Cada paso, una sola vez y en orden (`tutorial-won` salta de la primera lección al asalto final).
  expect(ga.ids.filter((id) => id.startsWith('tutorial:paso:')).map((id) => id.slice(14))).toEqual([
    'move', 'round', 'prize', 'garaje', 'bench', 'slot', 'part', 'slow', 'sideHold', 'sidePush', 'sideEdge',
    'config', 'solo', 'royale', 'dos', 'retos', 'referee', 'rules', 'areas', 'map', 'win', 'go',
  ]);
  expect(ga.ids).not.toContain('tutorial:salta');
  expect(ga.ids.filter((id) => /^(pelea|hito)/.test(id))).toEqual([]);
});

test('el torneo manda el avance de cada rival', async ({ page, ga }) => {
  await save(page);
  await open(page);
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.startRival(0));
  await page.keyboard.press('KeyF');
  await expect.poll(() => page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__!.screen)).toBe('playing');
  await win(page);
  await ga.waitFor('Start:torneo:koi', 'Complete:torneo:koi', 'hito:pelea1');
  expect(ga.count('Start:torneo:koi')).toBe(1);
  expect(ga.count('Complete:torneo:koi')).toBe(1);
  expect(ga.ids.filter((id) => id.startsWith('pelea'))).toEqual([]);
});

test('el reto del día, el semanal y compartir', async ({ page, ga }) => {
  await save(page);
  await open(page);
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.startChallenge());
  await state(page, 'run-won');
  await page.locator('#challenge-continue').click();
  await page.locator('#challenge-play').click(); // ya ganado: comparte
  await expect(page.locator('#challenge-note')).toBeVisible();
  await state(page, 'shop');
  await page.locator('.shop-play').first().click();
  await state(page, 'run-lost');
  await ga.waitFor('Fail:semanal');
  expect(ga.ids.filter((id) => /^(Start|Complete|Fail|pelea|hito|compartir)/.test(id))).toEqual(['Start:reto', 'Complete:reto', 'hito:pelea1', 'compartir', 'Start:semanal', 'Fail:semanal']);
});

test('en línea: la espera, cada pelea una sola vez y nada de la sala ni del rival', async ({ page, ga }) => {
  await save(page);
  const code = 'ABCDEFGH23';
  const robot = { carcasa: 'brick', motores: 'brick', llantas: 'brick', cuchilla: 'brick', laterales: null };
  const rival = { robot, pintura: 'original', apodo: [1, 1, 88] };
  let sala: { send(text: string): void } | null = null;
  const say = (m: object) => sala!.send(JSON.stringify(m));
  const begin = (ordenes = ['', '']) =>
    say({ t: 'inicio', lado: 0, pase: 'PASEPRIVADO', semilla: 7, lugar: 'mar', jugadores: [rival, rival], ordenes, enMs: 20_000 });
  await page.routeWebSocket(/\/api\/espera$/, (ws) => ws.send(JSON.stringify({ t: 'sala', codigo: code })));
  await page.routeWebSocket(/\/api\/sala\//, (ws) => {
    ws.onMessage((text) => {
      // Como el servidor: contesta que ahí sigue, o el juego cree que se cortó.
      if (String(text).includes('"aqui"')) ws.send(text);
      if (!String(text).includes('"entrar"')) return;
      sala = ws;
      say({ t: 'esperando', pase: 'PASEPRIVADO' });
    });
  });
  await open(page);
  await state(page, 'station:dos');
  await page.locator('#station-enter').click();
  await page.locator('#online-net').click();
  await page.keyboard.press('KeyF');
  await expect.poll(() => sala !== null).toBe(true);
  begin();
  await expect(page.locator('#net-found')).toBeVisible();
  say({ t: 'fin', ganador: 0, motivo: 'rendirse' });
  await expect(page.locator('#net-result')).toBeVisible();
  say({ t: 'revancha', lado: 1 }); // repite el aviso del final: no se cuenta otra vez
  begin();
  await expect(page.locator('#net-result')).toBeHidden();
  say({ t: 'fin', ganador: 1, motivo: 'rendirse' });
  await expect(page.locator('#net-result')).toBeVisible();
  await ga.waitFor('pelea:termina:enlinea:pierde');
  expect(ga.ids.filter((id) => /^(espera|pelea|hito)/.test(id))).toEqual([
    'espera:buscar', 'pelea:empieza:enlinea', 'pelea:termina:enlinea:gana', 'hito:pelea1',
    'pelea:empieza:enlinea', 'pelea:termina:enlinea:pierde',
  ]);
  const sent = ga.requests.map((r) => r.url + r.body).join('\n');
  for (const secret of [code, 'PASEPRIVADO']) expect(sent).not.toContain(secret);
});

test('volver a una pelea después de recargar no la cuenta de nuevo', async ({ page, ga }) => {
  await save(page);
  await page.addInitScript(() => sessionStorage.setItem('ringblock.pelea', JSON.stringify({ codigo: 'ABCDEFGH23', pase: 'PASEPRIVADO', at: Date.now() })));
  const robot = { carcasa: 'brick', motores: 'brick', llantas: 'brick', cuchilla: 'brick', laterales: null };
  const player = { robot, pintura: 'original', apodo: [1, 1, 88] };
  await page.routeWebSocket(/\/api\/sala\//, (ws) => {
    ws.onMessage((text) => {
      if (!String(text).includes('"entrar"')) return;
      const orders = 'a5'; // cinco pasos ya jugados
      ws.send(JSON.stringify({ t: 'inicio', lado: 1, pase: 'PASEPRIVADO', semilla: 7, lugar: 'mar', jugadores: [player, player], ordenes: [orders, orders], enMs: 0 }));
      ws.send(JSON.stringify({ t: 'fin', ganador: 1, motivo: 'rendirse' }));
    });
  });
  await page.goto('/');
  await expect(page.locator('#net-result')).toBeVisible();
  await ga.waitFor('pelea:termina:enlinea:gana');
  expect(ga.ids.filter((id) => /^(espera|pelea)/.test(id))).toEqual(['pelea:termina:enlinea:gana']);
});

test('nada de lo que se manda identifica a la persona', async ({ page, ga }) => {
  await page.route('**/api/**', (route) => route.fulfill({ status: 500, body: '' }));
  const account = { owner: 'DUENOPRIVADO', signedIn: true, code: 'CODI-GOPR-IVAD', nickname: [0, 0, 77] };
  const build = { carcasa: 'brick', motores: 'speedy', llantas: 'titan', cuchilla: 'brick', laterales: null };
  await save(page, { tutorial: 1, saved: [{ id: 1, name: 'NOMBREPRIVADO', paint: 'original', build }] }, { 'ringblock.cuenta': account });
  await open(page, '/?de=tiktok-3');
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.setRobots(['c:1', 'titan']));
  await opponent(page, 'facil');
  await state(page, 'fight');
  await win(page);
  // Un fallo del juego cuyo mensaje trae datos de la persona.
  await page.evaluate(() => {
    setTimeout(() => { throw new TypeError(`NOMBREPRIVADO ${location.href}`); });
    void Promise.reject(new RangeError('NOMBREPRIVADO'));
  });
  await ga.waitFor('pelea:termina:solo:gana', 'error');
  await expect.poll(() => ga.count('error')).toBe(2);
  const sent = ga.requests.map((r) => r.body).join('\n');
  expect(sent).toContain('TypeError');
  expect(sent).toContain('RangeError');
  for (const secret of ['NOMBREPRIVADO', 'DUENOPRIVADO', 'Tuerca', 'Veloz', 'CODI', 'IVAD', 'http', '?de=', '127.0.0.1']) expect(sent).not.toContain(secret);
  for (const { url } of ga.requests) expect(decodeURIComponent(url)).not.toMatch(/PRIVADO|Tuerca|CODI|de=|127\.0\.0\.1/);
  // La cuenta y la combinación estaban puestas de verdad.
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ringblock.cuenta')!).signedIn)).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('ringblock.progress'))).toContain('NOMBREPRIVADO');
});

test('si el juego no abre, avisa del fallo', async ({ page, ga }) => {
  await page.addInitScript(() => {
    const { getContext } = HTMLCanvasElement.prototype;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith('webgl') ? null : Reflect.apply(getContext, this, [type, ...rest]);
    } as typeof getContext;
  });
  await save(page);
  await page.goto('/');
  await ga.waitFor('error');
  expect(ga.ids).not.toContain('carga');
});

test('los avisos sin error de verdad no gastan los cinco lugares', async ({ page, ga }) => {
  await save(page);
  await open(page);
  await page.evaluate(() => {
    for (let i = 0; i < 6; i++) {
      window.dispatchEvent(new ErrorEvent('error', { message: 'Script error.' }));
      window.dispatchEvent(new PromiseRejectionEvent('unhandledrejection', { promise: Promise.resolve(), reason: i % 2 ? null : undefined }));
    }
    setTimeout(() => { throw new TypeError('x'); });
  });
  await ga.waitFor('error');
  expect(ga.count('error')).toBe(1);
  expect(ga.requests.map((q) => q.body).join()).toContain('TypeError');
});

test('al apagar la casilla no sale nada más ni queda nada guardado', async ({ page, context, ga }) => {
  await save(page);
  await open(page);
  await ga.waitFor('user');
  expect((await kept(page)).some((k) => k.startsWith('GA::'))).toBe(true);
  expect(await kept(page)).toContain('ringblock.metrics');
  await openSettings(page); // deja una pelea empezada en la fila de envío
  await page.locator('#set-usage').uncheck();
  const before = ga.requests.length;
  expect(await kept(page)).toEqual([]);
  await page.locator('#settings-close').click();
  await win(page);
  await page.waitForTimeout(9_000); // más que una tanda
  expect(ga.requests.length).toBe(before);

  await page.reload();
  await page.locator('#intro-play').click();
  await page.waitForTimeout(2_500); // el medidor arranca al segundo
  expect(await kept(page)).toEqual([]);
  // «Valores por defecto» no la vuelve a encender.
  await openSettings(page);
  await expect(page.locator('#set-usage')).not.toBeChecked();
  await page.locator('#settings-reset').click();
  await expect(page.locator('#set-usage')).not.toBeChecked();

  // Tampoco al cerrar: se mira desde otra página del mismo sitio, sin el juego.
  await page.close({ runBeforeUnload: true });
  const other = await context.newPage();
  await other.goto('/privacidad.html');
  expect(await kept(other)).toEqual([]);
  expect(ga.requests.length).toBe(before);
});

test('junto a la casilla está el aviso, y abrirlo no la cambia', async ({ page, context }) => {
  await page.setViewportSize({ width: 667, height: 320 });
  await save(page);
  await open(page);
  await openSettings(page);
  const link = page.locator('.panel.settings a[href="privacidad.html"]');
  const [notice] = await Promise.all([context.waitForEvent('page'), link.click()]);
  await expect(notice).toHaveURL(/privacidad\.html$/);
  await expect(page.locator('#set-usage')).toBeChecked();
  // En el celular acostado más chico, Configuración cabe sin desplazar.
  expect(await page.locator('.panel.settings').evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
});

test('apagar la casilla y cerrar enseguida tampoco deja nada', async ({ page, context, ga }) => {
  await save(page);
  await open(page);
  await ga.waitFor('user');
  await openSettings(page);
  await page.locator('#set-usage').uncheck();
  const before = ga.requests.length;
  await page.close({ runBeforeUnload: true });
  const other = await context.newPage();
  await other.goto('/privacidad.html');
  expect(await kept(other)).toEqual([]);
  expect(ga.requests.length).toBe(before);
});

test('apagar la casilla en una pestaña vale para todas', async ({ page, context, ga }) => {
  test.setTimeout(120_000);
  await save(page);
  await open(page);
  await ga.waitFor('user');
  const other = await context.newPage();
  await save(other);
  await open(other);
  await openSettings(other);
  await expect(other.locator('#set-usage')).toBeChecked();
  await expect.poll(() => ga.count('user'), { timeout: 20_000 }).toBe(2);

  await openSettings(page);
  await page.locator('#set-usage').uncheck();
  // La otra se entera sola, con Configuración abierta y todo.
  await expect(other.locator('#set-usage')).not.toBeChecked();
  const before = ga.requests.length;
  expect(await kept(other)).toEqual([]);

  // Cambiar otra cosa allá no la vuelve a encender.
  const stored = () => other.evaluate(() => JSON.parse(localStorage.getItem('ringblock.settings')!).settings);
  await other.locator('#set-master').fill('35');
  expect(await stored()).toMatchObject({ masterVolume: 35, usage: false });
  await other.locator('#settings-close').click();
  await win(other);
  await show(other, 'hidden');
  await show(other, 'visible');
  await other.waitForTimeout(9_000); // más que una tanda
  expect(ga.requests.length).toBe(before);
  expect(await kept(other)).toEqual([]);

  await other.reload();
  await other.locator('#intro-play').click();
  await other.waitForTimeout(2_500);
  expect(await kept(other)).toEqual([]);
  expect(ga.requests.length).toBe(before);

  // Encenderla se ve en la otra, pero esa visita sigue sin mandar.
  await openSettings(other);
  await expect(other.locator('#set-usage')).not.toBeChecked();
  await page.locator('#set-usage').check();
  await expect(other.locator('#set-usage')).toBeChecked();
  await other.locator('#set-master').fill('40');
  expect(await stored()).toMatchObject({ masterVolume: 40, usage: true });
  await other.waitForTimeout(9_000);
  expect(await kept(other)).toEqual([]);
  expect(ga.requests.length).toBe(before);
});

test('si el aviso de la otra pestaña no llega, se revisa al volver y al guardar', async ({ page, ga }) => {
  await save(page);
  // Como una pestaña congelada: el aviso `storage` se pierde.
  await page.addInitScript(() => window.addEventListener('storage', (e) => e.stopImmediatePropagation(), true));
  await open(page);
  await ga.waitFor('user');
  const usage = (on: boolean) =>
    page.evaluate((value) => {
      const data = JSON.parse(localStorage.getItem('ringblock.settings')!);
      data.settings.usage = value;
      localStorage.setItem('ringblock.settings', JSON.stringify(data));
    }, on);
  await openSettings(page);
  await show(page, 'hidden');
  await ga.waitFor('session_end');
  await usage(false);
  const before = ga.requests.length;
  await show(page, 'visible');
  await expect(page.locator('#set-usage')).not.toBeChecked();
  expect(await kept(page)).toEqual([]);
  await page.waitForTimeout(9_000);
  expect(ga.requests.length).toBe(before);

  // Al guardar otra cosa manda lo guardado; al tocar la casilla, la casilla.
  await usage(true);
  await page.locator('#set-master').fill('35');
  await expect(page.locator('#set-usage')).toBeChecked();
  await page.locator('#set-usage').uncheck();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ringblock.settings')!).settings.usage)).toBe(false);
});

test('al fondo termina la visita y al volver empieza otra', async ({ page, ga }) => {
  await save(page);
  await open(page);
  await ga.waitFor('user');
  await show(page, 'hidden');
  await ga.waitFor('session_end');
  await show(page, 'visible');
  await expect.poll(() => ga.count('user'), { timeout: 20_000 }).toBe(2);
  const [first, second] = ga.events.filter((e) => e.category === 'user');
  expect(second.session_id).not.toBe(first.session_id);
});

for (const what of ['las peticiones', 'el paquete'] as const) {
  test(`con ${what} de GameAnalytics bloqueado se juega igual`, async ({ page, ga }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      // El navegador anota por su cuenta la petición bloqueada; eso no es del juego.
      if (m.type() === 'error' && !/gameanalytics/i.test(m.location().url)) errors.push(m.text());
    });
    let tried = false;
    if (what === 'las peticiones') ga.blocked = true;
    else
      await page.route(/gameanalytics\.js/i, (route) => {
        tried = true;
        return route.abort('blockedbyclient');
      });
    await save(page);
    await open(page);
    await expect.poll(() => tried || ga.requests.length > 0).toBe(true);
    await opponent(page, 'dificil');
    await state(page, 'fight');
    await lose(page);
    await expect(page.locator('#match-title')).toHaveText('¡Gana la computadora!');
    expect(errors).toEqual([]);
    if (what === 'el paquete') expect(ga.requests).toEqual([]);
  });
}

test.describe('donde no se mide', () => {
  const nothing = async (page: Page, ga: Ga) => {
    await save(page);
    await open(page);
    await openSettings(page);
    await expect(page.locator('#set-motion')).toBeVisible();
    await expect(page.locator('#set-usage')).toBeHidden();
    await page.waitForTimeout(2_500);
    expect(ga.requests).toEqual([]);
    expect(await kept(page)).toEqual([]);
  };

  test.describe('en Madrid', () => {
    test.use({ timezoneId: 'Europe/Madrid' });
    test('no hay peticiones ni casilla', ({ page, ga }) => nothing(page, ga));
  });

  test('con globalPrivacyControl tampoco', async ({ page, ga }) => {
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { configurable: true, get: () => true }));
    await nothing(page, ga);
  });

  test('con doNotTrack tampoco', async ({ page, ga }) => {
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'doNotTrack', { configurable: true, get: () => '1' }));
    await nothing(page, ga);
  });

  test('ni si el navegador no deja guardar', async ({ page, ga }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => { throw new DOMException('lleno', 'QuotaExceededError'); };
    });
    await page.goto('/');
    await page.locator('#intro-play').click();
    await page.waitForTimeout(2_500);
    expect(ga.requests).toEqual([]);
    await expect(page.locator('#set-usage')).toBeHidden();
    expect(await page.locator('#set-usage').evaluate((el) => el.closest('fieldset')!.hidden)).toBe(true);
  });
});
