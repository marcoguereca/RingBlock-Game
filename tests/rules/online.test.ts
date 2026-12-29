import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RoomCore } from '../../server/salaCore';
import { createBrain, think } from '../../src/ai/brain';
import { AI_LEVELS } from '../../src/data/ai';
import { stockBuild } from '../../src/data/parts';
import { boutHash } from '../../src/net/fight';
import { Online, type OnlineState } from '../../src/net/online';
import type { ServerMessage } from '../../src/net/protocol';
import type { BoutEvent, BoutState } from '../../src/rules/bout';
import { NO_INTENT, type Intent } from '../../src/rules/types';

// Una red de mentira con una fila y salas de verdad (`RoomCore`). Entrega en orden, con retraso.

const CODE = 'ABCDEFGHJK';
let net: Net;
class Net {
  delay = 0;
  jitter = 0;
  down = false;
  room: RoomCore | null = null;
  readonly socks: Sock[] = [];
  /** Lo que mandaron los juegos, como texto. */
  readonly said: string[] = [];
  tamper: ((m: ServerMessage) => ServerMessage) | null = null;
  private ids = 0;

  open(kind: 'busqueda' | 'invitacion') {
    const find = (c: string) => this.socks.find((s) => s.id === c);
    this.room = new RoomCore(
      { send: (c, m) => find(c)?.deliver(JSON.stringify(this.tamper?.(m) ?? m)), close: (c) => find(c)?.cut(), seed: () => ++this.ids * 77, pass: () => `p${++this.ids}` },
      kind,
      performance.now(),
    );
  }

  socket = (url: string) => {
    const s = new Sock(url, `c${++this.ids}`);
    this.socks.push(s);
    return s as unknown as WebSocket;
  };
}

class Sock {
  readyState = 0;
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  private at = [0, 0];

  constructor(readonly url: string, readonly id: string) {
    setTimeout(() => {
      if (net.down) return this.cut();
      if (this.readyState) return;
      this.readyState = 1;
      this.onopen?.();
      if (!url.endsWith('/api/espera')) {
        if (!net.room) this.deliver('{"t":"adios","motivo":"caducada"}');
        return;
      }
      const pair = net.socks.filter((s) => s.readyState === 1 && s.url === url);
      if (pair.length < 2) return;
      net.open('busqueda');
      for (const s of pair) s.deliver(JSON.stringify({ t: 'sala', codigo: CODE }));
    }, 5);
  }

  private queue(way: 0 | 1, work: () => void) {
    this.at[way] = Math.max(this.at[way], performance.now() + net.delay + Math.random() * net.jitter);
    setTimeout(work, this.at[way] - performance.now());
  }
  deliver(data: string) {
    this.queue(0, () => this.readyState === 1 && this.onmessage?.({ data }));
  }
  send(text: string) {
    if (text === 'ping') return this.deliver('pong');
    net.said.push(text);
    this.queue(1, () => net.room?.receive(this.id, text, performance.now()));
  }
  close() {
    this.readyState = 3;
    net.room?.leave(this.id, performance.now());
  }
  cut() {
    if (this.readyState === 3) return;
    this.close();
    this.onclose?.();
  }
}

interface Client {
  net: Online;
  states: OnlineState[];
  events: BoutEvent[];
  intent: () => Intent;
}
let clients: Client[] = [];
function client(): Client {
  const c: Client = { states: [], events: [], intent: () => NO_INTENT } as unknown as Client;
  c.net = new Online({
    url: 'http://juego.test/',
    player: { robot: stockBuild('brick'), pintura: 'original', apodo: [0, 0, 1] },
    onState: (s) => c.states.push(s),
    onEvents: (e) => c.events.push(...e),
    socket: net.socket,
    fetcher: (async () => {
      net.open('invitacion');
      return Response.json({ codigo: CODE });
    }) as unknown as typeof fetch,
  });
  clients.push(c);
  return c;
}
/** Avanza el reloj; servidor y juegos corren a su paso. */
async function run(ms: number, until?: () => boolean) {
  for (let t = 0; t < ms && !until?.(); t += 10) {
    await vi.advanceTimersByTimeAsync(10);
    net.room?.tick(performance.now());
    if (Math.floor((t + 10) / 33.333) > Math.floor(t / 33.333)) for (const c of clients) c.net.sample(c.intent());
  }
}
const s = (c: Client) => c.net.state.s;
const serverBout = () => (net.room as unknown as { bout: BoutState }).bout;
const orders = () => net.said.filter((m) => m.includes('"orden"'));
async function pair() {
  const [a, b] = [client(), client()];
  a.net.search();
  await run(500);
  b.net.search();
  await run(6000);
  expect([s(a), s(b)]).toEqual(['peleando', 'peleando']);
  return [a, b];
}
function bots() {
  clients.forEach((c, i) => {
    const brain = createBrain(c.net.fight!.side, AI_LEVELS.normal.knobs, 9 + i);
    c.intent = () => ({ ...think(brain, c.net.view()!) });
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  net = new Net();
});
afterEach(() => {
  clients.forEach((c) => c.net.close());
  clients = [];
  vi.useRealTimers();
});

describe('conexión del juego', () => {
  it('con 150 ms de retraso y mensajes agrupados, los dos terminan como el servidor', async () => {
    net.delay = 75;
    net.jitter = 120;
    const [a, b] = await pair();
    bots();
    await run(200_000, () => s(a) === 'fin' && s(b) === 'fin');
    expect(a.net.state).toMatchObject({ motivo: 'pelea' });
    expect(b.net.state).toEqual(a.net.state);
    for (const c of [a, b]) expect(boutHash(c.net.fight!.bout)).toBe(boutHash(serverBout()));
    expect(net.said.some((m) => m.includes('repetir'))).toBe(false);
    expect(a.events.some((e) => e.type === 'matchOver')).toBe(true);
    expect(a.states.map((x) => x.s)).toEqual(['buscando', 'encontrado', 'peleando', 'fin']);
  });

  it('mi robot se mueve antes de que conteste el servidor', async () => {
    net.delay = 150;
    const [a] = await pair();
    await run(6000, () => a.net.fight!.bout.phase === 'fighting');
    await run(1000);
    const { side } = a.net.fight!;
    const x = a.net.view()!.robots[side].x;
    a.intent = () => ({ move: x < 4 ? 'right' : 'left', movePressed: false, charge: false });
    await run(70);
    expect(a.net.view()!.robots[side].motion.kind).toBe('roll');
    expect(a.net.fight!.bout.match.robots[side].x).toBe(x);
  });

  it('huella distinta: pide la pelea una vez y se corrige', async () => {
    const [a] = await pair();
    let bad = 1;
    net.tamper = (m) => (m.t === 'huella' && bad-- > 0 ? { ...m, h: 1 } : m);
    await run(2500);
    expect(net.said.filter((m) => m.includes('repetir'))).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(5);
    expect(boutHash(a.net.fight!.bout)).toBe(boutHash(serverBout()));
    expect(s(a)).toBe('peleando');
  });

  it('se corta 5 s y sigue la misma pelea', async () => {
    const [a, b] = await pair();
    await run(3000);
    const { steps } = a.net.fight!;
    net.down = true;
    net.socks.find((x) => x.readyState === 1)!.cut();
    await run(5000);
    expect([s(a), s(b)]).toEqual(['pausa', 'pausa']);
    net.down = false;
    await run(5000);
    expect([s(a), s(b)]).toEqual(['peleando', 'peleando']);
    expect(a.net.fight!.steps).toBeGreaterThan(steps);
    await vi.advanceTimersByTimeAsync(5); // que llegue el último paso
    expect(boutHash(a.net.fight!.bout)).toBe(boutHash(serverBout()));
  });

  it('se corta y no vuelve: a los 10 s pierde en los dos lados', async () => {
    const [a, b] = await pair();
    net.down = true;
    net.socks.filter((x) => x.readyState === 1)[0].cut();
    await run(14_000);
    expect(a.net.state).toMatchObject({ s: 'fin', ganador: 1, motivo: 'desconexion' });
    expect(b.states).toContainEqual({ s: 'fin', ganador: 1, motivo: 'desconexion', pide: null });
  });

  it('la conexión muere sin avisar', async () => {
    const [a] = await pair();
    net.socks.filter((x) => x.readyState === 1)[0].readyState = 2;
    await run(5000);
    expect(a.states.map((x) => x.s)).toContain('pausa');
    await run(4000);
    expect(s(a)).toBe('peleando');
  });

  it('la pareja no llega a la sala: vuelve a la fila sin que se note', async () => {
    const a = client();
    a.net.search();
    await run(100);
    net.open('busqueda');
    net.socks[0].deliver(JSON.stringify({ t: 'sala', codigo: CODE }));
    await run(7000);
    expect(a.states).toEqual([{ s: 'buscando' }]);
    expect(net.socks.at(-1)!.url).toMatch(/espera$/);
    const b = client();
    b.net.search();
    await run(6500);
    expect([s(a), s(b)]).toEqual(['peleando', 'peleando']);
  });

  it('invitar: compartir corta la conexión y al volver sigue la misma sala', async () => {
    const [a, b] = [client(), client()];
    expect(await a.net.invite()).toBe(CODE);
    await run(500);
    net.down = true;
    net.socks[0].cut();
    await run(8000);
    expect(s(a)).toBe('sin-conexion');
    net.down = false;
    b.net.join(CODE);
    await run(500);
    expect(s(b)).toBe('invitando');
    a.net.wake();
    await run(6500);
    expect([s(a), s(b)]).toEqual(['peleando', 'peleando']);
    expect(a.net.fight!.side).toBe(0);
  });

  it('recargar la página a media pelea regresa a ella', async () => {
    const [a, b] = await pair();
    const { ticket, fight } = a.net;
    a.net.close();
    clients = [b];
    await run(2000);
    expect(s(b)).toBe('pausa');
    const back = client();
    back.net.join(ticket!.codigo, ticket!.pase);
    await run(2500);
    expect([s(back), s(b)]).toEqual(['peleando', 'peleando']);
    expect(back.states.map((x) => x.s)).toEqual(['invitando', 'encontrado', 'peleando']);
    expect(back.net.fight!.steps).toBeGreaterThan(fight!.steps);
    back.net.surrender();
    await run(100);
    expect(back.net.ticket).toBeNull();
  });

  it('volver de otra aplicación cuando ya se acabó no reconecta', async () => {
    const a = client();
    a.net.join(CODE);
    await run(200);
    const socks = net.socks.length;
    a.net.wake();
    await run(200);
    expect(net.socks.length).toBe(socks);
  });

  it('un intento de volver que se queda colgado no detiene el reloj', async () => {
    const [a] = await pair();
    net.socks.forEach((x) => x.cut());
    net.down = true;
    // Ni abre ni falla, como en una red que se traga todo.
    vi.spyOn(Sock.prototype, 'cut').mockImplementation(() => {});
    await run(500); // antes del primer intento
    a.net.wake();
    await run(12_000);
    expect(a.net.state).toMatchObject({ s: 'fin', motivo: 'desconexion', ganador: 1 });
    vi.restoreAllMocks();
  });

  it('un enlace vencido lo dice', async () => {
    const a = client();
    a.net.join(CODE);
    await run(200);
    expect(a.net.state).toEqual({ s: 'adios', motivo: 'caducada' });
  });

  it('sin internet', async () => {
    net.down = true;
    const a = client();
    a.net.search();
    await run(5000);
    expect(s(a)).toBe('sin-conexion');
    net.down = false;
    a.net.again();
    await run(500);
    expect(s(a)).toBe('buscando');
  });

  it('salir mientras llega la sala no abre otra conexión', async () => {
    const a = client();
    a.net.search();
    await run(100);
    net.socks[0].deliver(JSON.stringify({ t: 'sala', codigo: CODE }));
    a.net.close();
    await run(3000);
    expect(net.socks).toHaveLength(1);
    expect(net.socks[0].readyState).toBe(3);
  });

  it('mantener una dirección manda un solo mensaje, y otro al apagarse el aviso', async () => {
    const [a] = await pair();
    const before = orders().length;
    let n = 0;
    a.intent = () => ({ move: 'up', movePressed: n++ === 0, charge: false });
    await run(2000);
    expect(orders().length - before).toBe(2);
  });

  it('rendirse y revancha', async () => {
    const [a, b] = await pair();
    a.net.surrender();
    await run(100);
    expect(b.net.state).toMatchObject({ s: 'fin', ganador: 1, motivo: 'rendirse' });
    a.net.rematch();
    await run(100);
    expect(b.net.state).toMatchObject({ s: 'fin', pide: 0 });
    b.net.rematch();
    await run(6500);
    expect([s(a), s(b)]).toEqual(['peleando', 'peleando']);
  });
});
