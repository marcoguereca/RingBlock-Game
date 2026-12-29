import { beforeEach, describe, expect, it } from 'vitest';
import { ROOM, RoomCore, type RoomKind } from '../../server/salaCore';
import { stockBuild } from '../../src/data/parts';
import type { ServerMessage, Start } from '../../src/net/protocol';
import { decodeInputs, encodeIntent, RULES_VERSION } from '../../src/rules/replay';
import { NO_INTENT } from '../../src/rules/types';

type Msg<T extends ServerMessage['t']> = Extract<ServerMessage, { t: T }>;
let now = 0;
let log: Record<string, ServerMessage[]> = {};
let closed: string[] = [];
let count = 0;
const io = {
  send: (c: string, m: ServerMessage) => void (log[c] ??= []).push(m),
  close: (c: string) => void closed.push(c),
  seed: () => ++count * 1000,
  pass: () => `pase-${++count}`,
};
beforeEach(() => {
  now = 0;
  log = {};
  closed = [];
  count = 0;
});

const all = <T extends ServerMessage['t']>(c: string, t: T) => (log[c] ?? []).filter((m) => m.t === t) as Msg<T>[];
const last = <T extends ServerMessage['t']>(c: string, t: T) => all(c, t).at(-1);
const room = (kind: RoomKind = 'busqueda') => new RoomCore(io, kind, 0);
const say = (r: RoomCore, c: string, m: object) => r.receive(c, JSON.stringify(m), now);
const enter = (r: RoomCore, c: string, extra: object = {}) =>
  say(r, c, { t: 'entrar', version: 1, reglas: RULES_VERSION, robot: stockBuild('brick'), pintura: 'original', apodo: [0, 0, 1], ...extra });
/** Pasa el tiempo; las personas de `here` siguen avisando que están. */
function wait(r: RoomCore, ms: number, here = ['a', 'b']) {
  for (const end = now + ms; now < end; ) {
    now = Math.min(end, now + 20);
    if (now % 1000 === 0) for (const c of here) say(r, c, { t: 'aqui', id: 1 });
    r.tick(now);
  }
}
function fighting() {
  const r = room();
  enter(r, 'a');
  enter(r, 'b');
  return r;
}

describe('sala', () => {
  it('pelea completa: el mismo final y una huella por segundo', () => {
    const r = fighting();
    expect([last('a', 'inicio')!.lado, last('b', 'inicio')!.lado]).toEqual([0, 1]);
    // El primero camina hacia afuera hasta caerse, las veces que haga falta.
    for (let i = 0; i < 200 && !last('a', 'fin'); i++) {
      say(r, 'a', { t: 'orden', o: 'b', n: 0 });
      wait(r, 500);
      say(r, 'a', { t: 'orden', o: 'g', n: 0 });
      wait(r, 60);
    }
    expect(last('a', 'fin')).toEqual({ t: 'fin', ganador: 1, motivo: 'pelea' });
    expect(last('b', 'fin')).toEqual(last('a', 'fin'));
    expect(all('a', 'huella').length).toBe(Math.floor(last('a', 'paso')!.n / 30));
  });

  it('30 pasos por segundo, y se recupera de un atraso', () => {
    const r = fighting();
    wait(r, ROOM.introMs + 2000);
    expect(last('a', 'paso')!.n).toBe(60);
    now += 200;
    r.tick(now);
    expect(last('a', 'paso')!.n).toBe(66);
  });

  it('apretar y soltar entre dos pasos', () => {
    const r = fighting();
    wait(r, ROOM.introMs + 1000);
    const n = last('a', 'paso')!.n;
    const press = encodeIntent({ move: 'up', movePressed: true, charge: false });
    say(r, 'a', { t: 'orden', o: press, n });
    say(r, 'a', { t: 'orden', o: encodeIntent(NO_INTENT), n });
    wait(r, 80);
    expect(all('b', 'paso').filter((p) => p.n > n).slice(0, 2).map((p) => p.o[0])).toEqual([press, 'a']);
  });

  it('una orden espera a su paso, sin irse demasiado lejos', () => {
    const r = fighting();
    wait(r, ROOM.introMs + 1000);
    const n = last('a', 'paso')!.n;
    say(r, 'a', { t: 'orden', o: 'b', n: n + 5 });
    say(r, 'b', { t: 'orden', o: 'c', n: n + 500 });
    wait(r, 600);
    const letter = (at: number) => all('a', 'paso').find((p) => p.n === at)!.o;
    expect([letter(n + 4), letter(n + 5), letter(n + 9), letter(n + 10)]).toEqual(['aa', 'ba', 'ba', 'bc']);
  });

  it('rendirse', () => {
    const r = fighting();
    wait(r, ROOM.introMs + 500);
    say(r, 'a', { t: 'rendirse' });
    expect(last('b', 'fin')).toEqual({ t: 'fin', ganador: 1, motivo: 'rendirse' });
  });

  it('se va y vuelve a los 9 s; si se va otra vez le queda 1 s', () => {
    const r = fighting();
    const { pase } = last('a', 'inicio')!;
    wait(r, ROOM.introMs + 1500);
    const n = last('b', 'paso')!.n;
    r.leave('a', now);
    expect(last('b', 'pausa')).toEqual({ t: 'pausa', lado: 0, quedanMs: 10_000 });
    wait(r, 9000, ['b']);
    expect(last('b', 'paso')!.n).toBe(n);
    enter(r, 'a2', { pase });
    const start = last('a2', 'inicio') as Start;
    expect(start.ordenes.map((o) => decodeInputs(o)!.length)).toEqual([n, n]);
    expect(last('b', 'sigue')).toBeDefined();
    wait(r, ROOM.resumeMs + 500, ['a2', 'b']);
    expect(all('a2', 'paso')[0].n).toBe(n + 1);
    r.leave('a2', now);
    expect(last('b', 'pausa')!.quedanMs).toBe(1000);
    wait(r, 1000, ['b']);
    expect(last('b', 'fin')).toEqual({ t: 'fin', ganador: 1, motivo: 'desconexion' });
  });

  it('un celular bloqueado que deja la conexión abierta', () => {
    const r = fighting();
    wait(r, 6000, ['b']);
    expect(last('b', 'pausa')!.lado).toBe(0);
    expect(closed).toContain('a');
    wait(r, 10_500, ['b']);
    expect(last('b', 'fin')!.motivo).toBe('desconexion');
  });

  it('vuelve por otra red antes de que se note el corte: no hay pausa', () => {
    const r = fighting();
    wait(r, ROOM.introMs + 1500);
    enter(r, 'a2', { pase: last('a', 'inicio')!.pase });
    r.leave('a', now); // la conexión vieja se cierra después
    wait(r, 500, ['a2', 'b']);
    expect(closed).toContain('a');
    expect(all('b', 'pausa')).toEqual([]);
    expect(last('a2', 'paso')!.n).toBe(last('b', 'paso')!.n);
  });

  it('tercera persona o pase que no es: no entra y la pelea sigue', () => {
    const r = fighting();
    wait(r, ROOM.introMs + 500);
    enter(r, 'c');
    enter(r, 'd', { pase: 'inventado' });
    for (const c of ['c', 'd']) expect(last(c, 'adios')!.motivo).toBe('llena');
    const { n } = last('a', 'paso')!;
    wait(r, 500);
    expect(last('a', 'paso')!.n).toBeGreaterThan(n);
    expect(all('a', 'pausa')).toEqual([]);
  });

  it('se van los dos', () => {
    const r = fighting();
    r.leave('a', now);
    expect(r.done).toBe(false);
    r.leave('b', now);
    expect(r.done).toBe(true);
    expect(r.running).toBe(false);
  });

  it('revancha: con los dos, otra semilla; con uno, se acaba la espera', () => {
    const r = fighting();
    const first = last('a', 'inicio')!.semilla;
    say(r, 'a', { t: 'rendirse' });
    say(r, 'a', { t: 'revancha' });
    expect(last('b', 'revancha')!.lado).toBe(0);
    say(r, 'b', { t: 'revancha' });
    expect(last('b', 'inicio')!.semilla).not.toBe(first);
    expect(last('b', 'inicio')!.ordenes).toEqual(['', '']);
    say(r, 'b', { t: 'rendirse' });
    wait(r, 5000);
    say(r, 'b', { t: 'revancha' });
    wait(r, ROOM.rematchMs - 100);
    expect(r.done).toBe(false);
    wait(r, 200);
    expect(last('b', 'adios')!.motivo).toBe('rival');
    expect(r.done).toBe(true);
  });

  it('al terminar, el otro se va', () => {
    const r = fighting();
    say(r, 'a', { t: 'rendirse' });
    r.leave('a', now);
    wait(r, ROOM.graceMs, ['b']);
    expect(last('b', 'adios')!.motivo).toBe('rival');
  });

  it('9,000 pasos sin ganador', () => {
    const r = fighting();
    wait(r, ROOM.introMs + 1000);
    // Se adelanta la cuenta: jugar cinco minutos sin que nadie gane depende de la suerte.
    const inside = r as unknown as { steps: number; base: number };
    inside.base -= ((8990 - inside.steps) * 1000) / 30;
    inside.steps = 8990;
    wait(r, 1000);
    expect(last('a', 'fin')).toEqual({ t: 'fin', ganador: -1, motivo: 'tiempo' });
    expect(last('a', 'paso')!.n).toBe(9000);
  });

  it.each([{ version: 2 }, { reglas: RULES_VERSION + 1 }])('versión distinta %j', (extra) => {
    const r = room();
    enter(r, 'a', extra);
    expect(last('a', 'adios')!.motivo).toBe('version');
    expect(closed).toEqual(['a']);
  });

  it('búsqueda y no llega el segundo', () => {
    const r = room();
    enter(r, 'a');
    wait(r, 4900);
    expect(r.done).toBe(false);
    wait(r, 100);
    expect(last('a', 'adios')!.motivo).toBe('rival');
    expect(r.done).toBe(true);
  });

  it('invitación con quien invita fuera, y la sala dormida', () => {
    const r = room('invitacion');
    enter(r, 'a');
    const { pase } = last('a', 'esperando')!;
    r.leave('a', now);
    expect(r.running).toBe(false);
    // Cloudflare la durmió: despierta con lo guardado.
    now = 9 * 60_000;
    let woke = new RoomCore(io, 'invitacion', 0, r.host!);
    enter(woke, 'b');
    expect(last('b', 'esperando')).toBeDefined();
    const friend = woke.whois('b')!;
    woke = new RoomCore(io, 'invitacion', 0, woke.host!);
    woke.restore('b', friend, now);
    now = ROOM.inviteMs - 50;
    enter(woke, 'a2', { pase });
    expect([last('a2', 'inicio')!.lado, last('b', 'inicio')!.lado]).toEqual([0, 1]);
    expect(woke.host).toBeNull();
    woke.tick(ROOM.inviteMs + 1);
    expect(woke.done).toBe(false);
  });

  it('invitación vencida', () => {
    const r = room('invitacion');
    enter(r, 'a');
    r.tick(ROOM.inviteMs - 1);
    expect(r.done).toBe(false);
    r.tick(ROOM.inviteMs);
    expect(last('a', 'adios')!.motivo).toBe('caducada');
    expect(r.done).toBe(true);
  });

  it('muchos mensajes o uno mal hecho: solo sale quien los mandó', () => {
    const r = fighting();
    for (let i = 0; i < 61; i++) say(r, 'a', { t: 'aqui', id: i });
    expect(last('a', 'adios')!.motivo).toBe('mensaje');
    expect(last('b', 'pausa')).toBeDefined();
    r.receive('b', '{"t":"ganar"}', now);
    expect(last('b', 'adios')!.motivo).toBe('mensaje');
  });
});
