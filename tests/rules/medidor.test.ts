import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadGameAnalytics } from '../../src/metrics/gameAnalytics';
import { Metrics, METRICS_KEY, type MetricsOptions, type Sink } from '../../src/metrics/metrics';
import type { Source } from '../../src/metrics/rules';

// Aquí solo se apunta qué se le pide y en qué orden; la cola de verdad se prueba en medidorPaquete.test.ts.
const sdk = vi.hoisted(() => ({ calls: [] as unknown[][] }));
vi.mock('gameanalytics', () => ({
  gameanalytics: {
    GameAnalytics: new Proxy({}, { get: (_, name) => (...args: unknown[]) => sdk.calls.push([name, ...args]) }),
    state: { GAState: { setEnabledEventSubmission: (on: boolean) => sdk.calls.push(['GAState.setEnabledEventSubmission', on]) } },
    threading: { GAThreading: { flush: () => sdk.calls.push(['flush']), stopPump: () => sdk.calls.push(['stopPump']) } },
    EGAProgressionStatus: { Start: 1, Complete: 2, Fail: 3 },
    EGAErrorSeverity: { Error: 4 },
  },
}));

function memory(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    get length() { return data.size; },
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

function fakeSink() {
  const log: string[] = [];
  const sink: Sink = {
    design: (id, value) => log.push(value === undefined ? id : `${id}=${value}`),
    progress: (step, what, detail) => log.push([step, what, detail].filter(Boolean).join(' ')),
    error: (name) => log.push(`error ${name}`),
    pause: () => log.push('pause'),
    resume: () => log.push('resume'),
    off: () => log.push('off'),
  };
  return { sink, log };
}

function setup(options: Partial<MetricsOptions> = {}) {
  const { sink, log } = fakeSink();
  const storage = memory();
  const load = vi.fn(async (_source: Source) => sink);
  const metrics = new Metrics({ allowed: true, on: true, arrival: { source: 'directo', link: null }, storage, load, ...options });
  return { metrics, log, storage, load };
}

const saved = {
  [METRICS_KEY]: '{"source":"tiktok","fights":1}',
  'GA::k::default_user_id': 'x',
  'GA::k::ga_event': '[]',
  'ringblock.save': '{}',
  'ringblock.settings': '{}',
};

describe('medidor', () => {
  it('guarda en espera lo pedido antes de abrir y lo manda en orden, hasta 50', async () => {
    const { metrics, log } = setup();
    for (let i = 0; i < 60; i++) metrics.track('a', i);
    await metrics.start();
    expect(log).toEqual(Array.from({ length: 50 }, (_, i) => `a=${i}`));
    metrics.progress('empieza', 'torneo', 'ronda1');
    expect(log.at(-1)).toBe('empieza torneo ronda1');
  });

  it('manda la llegada solo si viene de un enlace', async () => {
    const link = setup({ arrival: { source: 'tiktok', link: 'tiktok-3' } });
    link.metrics.track('a');
    await link.metrics.start();
    expect(link.log).toEqual(['llegada:tiktok-3', 'a']);
    const none = setup();
    await none.metrics.start();
    expect(none.log).toEqual([]);
  });

  it('la primera llegada manda, aunque la llegada de ahora sí se apunta', async () => {
    const storage = memory({ [METRICS_KEY]: '{"source":"tiktok","fights":0}' });
    const { metrics, load, log } = setup({ storage, arrival: { source: 'itch', link: 'youtube' } });
    await metrics.start();
    expect(load).toHaveBeenCalledWith('tiktok');
    expect(log).toEqual(['llegada:youtube']);
    expect(JSON.parse(storage.data.get(METRICS_KEY)!)).toEqual({ source: 'tiktok', fights: 0 });
  });

  it.each(['{', 'null', '7', '{"source":"<script>","fights":"x"}'])('un guardado dañado no falla: %s', async (raw) => {
    const storage = memory({ [METRICS_KEY]: raw });
    const { metrics, load } = setup({ storage, arrival: { source: 'itch', link: null } });
    await metrics.start();
    expect(load).toHaveBeenCalledWith('itch');
    expect(JSON.parse(storage.data.get(METRICS_KEY)!)).toEqual({ source: 'itch', fights: 0 });
  });

  it('apunta la primera y la tercera pelea una sola vez, aun recargando', async () => {
    const storage = memory();
    const first = setup({ storage });
    await first.metrics.start();
    first.metrics.fightOver();
    first.metrics.fightOver();
    const second = setup({ storage });
    await second.metrics.start();
    second.metrics.fightOver();
    second.metrics.fightOver();
    expect([...first.log, ...second.log]).toEqual(['hito:pelea1', 'hito:pelea3']);
  });

  it('de un error solo manda su tipo, y como mucho cinco por visita', async () => {
    const { metrics, log } = setup();
    await metrics.start();
    const odd = new Error('x');
    odd.name = 'correo@x.com';
    metrics.error(new TypeError('correo@x.com'));
    metrics.error('texto');
    metrics.error(odd);
    for (let i = 0; i < 10; i++) metrics.error(new RangeError());
    expect(log).toEqual(['error TypeError', 'error Desconocido', 'error Desconocido', 'error RangeError', 'error RangeError']);
  });

  it.each([{ allowed: false }, { on: false }])('sin permiso no baja nada y borra lo suyo: %o', async (options) => {
    const storage = memory(saved);
    const { metrics, load, log } = setup({ storage, ...options });
    metrics.track('a');
    await metrics.start();
    metrics.fightOver();
    expect(load).not.toHaveBeenCalled();
    expect(log).toEqual([]);
    expect([...storage.data.keys()]).toEqual(['ringblock.save', 'ringblock.settings']);
    expect(metrics.available).toBe(options.allowed ?? true);
  });

  it('apagar con el juego abierto para en el acto; encender mide desde la próxima vez', async () => {
    const storage = memory(saved);
    const { metrics, log } = setup({ storage });
    await metrics.start();
    metrics.setOn(false);
    expect([...storage.data.keys()]).toEqual(['ringblock.save', 'ringblock.settings']);
    metrics.setOn(true);
    metrics.track('a');
    metrics.fightOver();
    metrics.error(new Error());
    metrics.hidden();
    expect(log).toEqual(['off']);
    expect(storage.data.has(METRICS_KEY)).toBe(false);
  });

  it('apagar mientras el paquete se baja: no sale nada', async () => {
    const { sink, log } = fakeSink();
    let arrive!: (sink: Sink) => void;
    const storage = memory();
    const { metrics } = setup({ storage, arrival: { source: 'tiktok', link: 'tiktok' }, load: () => new Promise((done) => (arrive = done)) });
    metrics.track('a');
    const started = metrics.start();
    metrics.hidden();
    metrics.setOn(false);
    arrive(sink);
    await started;
    metrics.track('b');
    expect(log).toEqual(['off']);
    expect(storage.data.has(METRICS_KEY)).toBe(false);
  });

  it('el fondo y la vuelta se avisan una vez cada uno', async () => {
    const { metrics, log } = setup();
    await metrics.start();
    metrics.visible();
    metrics.hidden();
    metrics.hidden();
    metrics.visible();
    metrics.visible();
    expect(log).toEqual(['pause', 'resume']);
  });

  it('si se fue al fondo mientras cargaba, pausa al terminar', async () => {
    const { metrics, log } = setup();
    metrics.track('a');
    metrics.hidden();
    await metrics.start();
    expect(log).toEqual(['a', 'pause']);
  });

  it('antes de bajar el paquete tira lo pendiente si creció demasiado', async () => {
    const backlog = 'GA::k::ga_event';
    const open = async (size: number) => {
      const storage = memory({ ...saved, [backlog]: 'x'.repeat(size) });
      let seen: string[] = [];
      const { sink } = fakeSink();
      const { metrics } = setup({ storage, load: async () => { seen = [...storage.data.keys()]; return sink; } });
      await metrics.start();
      return seen;
    };
    expect(await open(60_000)).toEqual(Object.keys(saved));
    // Solo eso: el número de la persona y su partida siguen.
    expect(await open(60_001)).toEqual(Object.keys(saved).filter((k) => k !== backlog));
  });

  it('si no se puede revisar lo pendiente, se mide igual', async () => {
    const storage = { ...memory(), key: () => { throw new Error('boom'); }, length: 1 };
    const { metrics, load } = setup({ storage });
    await metrics.start();
    expect(load).toHaveBeenCalled();
  });

  it('nada de lo que falle llega al juego', async () => {
    const boom = () => { throw new Error('boom'); };
    const broken: Sink = { design: boom, progress: boom, error: boom, pause: boom, resume: boom, off: boom };
    const badStorage = { get length(): number { return boom(); }, key: boom, getItem: boom, setItem: boom, removeItem: boom };
    const options: Partial<MetricsOptions>[] = [
      { load: async () => broken },
      { load: () => Promise.reject(new Error('bloqueado')) },
      { load: boom },
      { storage: badStorage },
      { storage: badStorage, on: false },
      { storage: null },
    ];
    for (const option of options) {
      const { metrics } = setup({ arrival: { source: 'tiktok', link: 'tiktok' }, ...option });
      metrics.track('early');
      await expect(metrics.start()).resolves.toBeUndefined();
      expect(() => {
        metrics.track('a');
        metrics.progress('gana', 'reto');
        metrics.fightOver();
        metrics.error(new Error());
        metrics.hidden();
        metrics.visible();
        metrics.setOn(false);
      }).not.toThrow();
    }
  });
});

describe('GameAnalytics', () => {
  afterEach(() => {
    vi.useRealTimers();
    sdk.calls.length = 0;
  });

  const open = () => loadGameAnalytics('k', 's', '1.2.3', 'web')('tiktok');
  const names = () => sdk.calls.map(([name]) => name);

  it('configura antes de arrancar y traduce cada cosa', async () => {
    vi.useFakeTimers();
    const sink = await open();
    sink.design('a', 2);
    sink.progress('empieza', 'torneo', 'r1');
    sink.progress('gana', 'reto');
    sink.progress('pierde', 'semanal');
    sink.error('TypeError');
    sink.pause();
    sink.resume();
    vi.runAllTimers();
    expect(names().slice(0, 6)).toEqual([
      'configureBuild', 'configureAvailableCustomDimensions01', 'configureAvailableCustomDimensions02',
      'setCustomDimension01', 'setCustomDimension02', 'initialize',
    ]);
    expect(sdk.calls.slice(6)).toEqual([
      ['addDesignEvent', 'a', 2],
      ['addProgressionEvent', 1, 'torneo', 'r1'],
      ['addProgressionEvent', 2, 'reto', undefined],
      ['addProgressionEvent', 3, 'semanal', undefined],
      ['addErrorEvent', 4, 'TypeError'],
      ['onStop'],
      ['flush'],
      ['onResume'],
    ]);
  });

  it('arranca sola aunque no haya nada que mandar', async () => {
    vi.useFakeTimers();
    await open();
    vi.runAllTimers();
    expect(names()).toContain('initialize');
  });

  it('apagada antes de arrancar no arranca: ni la petición de inicio sale', async () => {
    vi.useFakeTimers();
    const sink = await open();
    sink.off();
    vi.runAllTimers();
    expect(names()).not.toContain('initialize');
  });

  it('al apagar corta el envío en el acto, sin pasar por la cola', async () => {
    const sink = await open();
    sink.design('a');
    sdk.calls.length = 0;
    sink.off();
    expect(sdk.calls).toEqual([['GAState.setEnabledEventSubmission', false], ['stopPump']]);
  });
});
