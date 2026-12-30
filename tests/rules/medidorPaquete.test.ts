import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Metrics, type Sink } from '../../src/metrics/metrics';

// El paquete de verdad, el de navegador, encerrado sin red: peticiones, guardado y reloj son de mentira.
// Así se prueba su cola de tareas, que el paquete de mentira de medidor.test.ts no tiene.
const BUNDLE = readFileSync('node_modules/gameanalytics/dist/GameAnalytics.js', 'utf8');

interface Request { url: string; body: string; respond(): void }

function browser() {
  const data = new Map<string, string>();
  const storage = {
    get length() { return data.size; },
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
  };
  const requests: Request[] = [];
  const net = { auto: true };
  class XHR {
    readyState = 0;
    status = 0;
    statusText = '';
    responseText = '';
    timeout = 0;
    onreadystatechange: () => void = () => {};
    private url = '';
    open(_method: string, url: string) { this.url = url; }
    setRequestHeader() {}
    abort() {}
    send(payload: string | Uint8Array) {
      const respond = () => {
        this.readyState = 4;
        this.status = 200;
        this.responseText = JSON.stringify({ server_ts: Math.floor(Date.now() / 1000) });
        this.onreadystatechange();
      };
      requests.push({ url: this.url, body: typeof payload === 'string' ? payload : new TextDecoder().decode(payload), respond });
      if (net.auto) queueMicrotask(respond);
    }
  }
  const listeners: Record<string, (() => void)[]> = {};
  const context = createContext({
    console: { log() {}, info() {}, warn() {}, error() {}, debug() {} },
    localStorage: storage,
    XMLHttpRequest: XHR,
    navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/130.0', language: 'es' },
    window: { addEventListener: (name: string, fn: () => void) => (listeners[name] ??= []).push(fn) },
    crypto, TextEncoder, TextDecoder,
    setTimeout, setInterval, clearTimeout, clearInterval, Date,
  });
  runInContext(BUNDLE, context);
  return {
    gameanalytics: (context as unknown as { gameanalytics: unknown }).gameanalytics,
    storage,
    requests,
    net,
    gaKeys: () => [...data.keys()].filter((k) => k.startsWith('GA::')),
    unload: () => listeners.beforeunload?.forEach((fn) => fn()),
    events: () => requests.filter((r) => r.url.endsWith('/events')).flatMap((r) => JSON.parse(r.body) as { category: string; length?: number }[]),
  };
}

const run = (ms: number) => vi.advanceTimersByTimeAsync(ms);

async function open() {
  const fake = browser();
  vi.doMock('gameanalytics', () => ({ gameanalytics: fake.gameanalytics }));
  const { loadGameAnalytics } = await import('../../src/metrics/gameAnalytics');
  let sink!: Sink;
  const load = loadGameAnalytics('a'.repeat(32), 'b'.repeat(40), '1.2.3', 'web');
  const metrics = new Metrics({
    allowed: true, on: true, arrival: { source: 'directo', link: null }, storage: fake.storage,
    load: async (source) => (sink = await load(source)),
  });
  await metrics.start();
  return { ...fake, metrics, sink };
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

async function nothingAfterOff(game: Awaited<ReturnType<typeof open>>) {
  const sent = game.requests.length;
  game.metrics.setOn(false);
  expect(game.gaKeys()).toEqual([]);
  game.requests.forEach((r) => r.respond());
  await run(60_000);
  game.unload();
  await run(60_000);
  expect(game.requests.length).toBe(sent);
  expect(game.gaKeys()).toEqual([]);
}

describe('GameAnalytics de verdad', () => {
  it('sin apagar, manda lo que se le pide', async () => {
    const game = await open();
    game.metrics.track('hito:pelea1');
    await run(20_000);
    expect(game.events().map((e) => e.category)).toContain('design');
    expect(game.gaKeys().length).toBeGreaterThan(0);
  });

  it('lo pendiente se guarda con el nombre que el medidor vigila', async () => {
    const game = await open();
    await run(500);
    game.metrics.track('a');
    await run(200);
    expect(game.storage.getItem(`GA::${'a'.repeat(32)}::ga_event`)).toContain('design');
  });

  it('apagada con la respuesta de inicio pendiente, no sale nada más', async () => {
    const game = await open();
    game.net.auto = false;
    await run(500);
    expect(game.requests.length).toBe(1);
    game.metrics.track('a');
    await nothingAfterOff(game);
  });

  it('apagada justo después de initialize, no sale ni la petición de inicio', async () => {
    const game = await open();
    await run(1);
    await nothingAfterOff(game);
    expect(game.requests).toEqual([]);
  });

  it('apagada justo después de un evento, no sale nada más', async () => {
    const game = await open();
    await run(500);
    game.metrics.track('a');
    await nothingAfterOff(game);
  });

  it('el rato al fondo no cuenta, aunque el navegador congele la página enseguida', async () => {
    const game = await open();
    await run(5_000);
    game.metrics.hidden();
    // Congelada: el reloj avanza sin que corra ningún temporizador.
    vi.setSystemTime(Date.now() + 3_600_000);
    await run(500);
    game.metrics.visible();
    await run(20_000);
    const ends = game.events().filter((e) => e.category === 'session_end');
    expect(ends).toHaveLength(1);
    expect(ends[0].length).toBeLessThan(60);
  });
});
