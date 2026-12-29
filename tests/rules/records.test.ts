import { beforeEach, describe, expect, it } from 'vitest';
import { handle, type GameEnv } from '../../server/juego';
import { memoryDb } from '../../server/memoryDb';
import { judgeReplay, purgeRecords } from '../../server/records';
import { Repetidor } from '../../server/repetidor';
import { stockBuild, type Build } from '../../src/data/parts';
import { ROBOT_ORDER } from '../../src/data/robots';
import { challengeFor } from '../../src/rules/challenge';
import { encodeInputs, RULES_VERSION } from '../../src/rules/replay';
import { BOTS, play, type Played } from './replayBot';

const SITE = 'https://juego.test';
const NOW = new Date('2027-01-06T10:00:00Z');
const TODAY = '2027-01-06';

/** Partidas ganadas de un día, de la más rápida a la más lenta. */
function wins(dia: string) {
  const c = challengeFor(dia);
  const out: (Played & { robot: number })[] = [];
  for (let n = 0; n < 60; n++) {
    const played = play(c, n % 3, BOTS[Math.floor(n / 3) % 3], c.seed + n * 31);
    if (played.verdict === 'won') out.push({ ...played, robot: n % 3 });
  }
  return out.sort((a, b) => a.ticks - b.ticks);
}
const today = wins(TODAY);
const fast = today[0];
const slow = today[today.length - 1];
const entry = (w: Played & { robot: number }, more: Record<string, unknown> = {}) => ({
  dia: TODAY,
  reglas: RULES_VERSION,
  robot: stockBuild(ROBOT_ORDER[w.robot]),
  pintura: 'original',
  jugadas: encodeInputs(w.steps),
  ...more,
});

let env: GameEnv;
let replays: number;
beforeEach(async () => {
  replays = 0;
  env = {
    DB: await memoryDb(),
    // Como el Durable Object de Cloudflare, contando las veces que se le pide repetir.
    REPETIDOR: {
      idFromName: (name: string) => name,
      get: () => ({
        fetch: (url: string, init: RequestInit) => {
          replays++;
          return new Repetidor().fetch(new Request(url, init));
        },
      }),
    },
  };
});

async function ask(method: string, path: string, pass?: string, body?: unknown, at = NOW) {
  const headers: Record<string, string> = pass ? { authorization: `Bearer ${pass}` } : {};
  const sent = body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body);
  const res = await handle(new Request(SITE + path, { method, headers, body: sent }), env, at);
  const text = await res.text();
  return { status: res.status, data: text.startsWith('{') ? JSON.parse(text) : null };
}
const account = async () => (await ask('POST', '/api/cuenta')).data as { pase: string; cuenta: { apodo: number[] } };
const send = (pass: string | undefined, body: unknown, at = NOW) => ask('POST', '/api/records', pass, body, at);
const table = (pass?: string, dia = TODAY) => ask('GET', `/api/records?dia=${dia}`, pass);
const later = (seconds: number) => new Date(NOW.getTime() + seconds * 1000);

describe('récords: entrar a la tabla', () => {
  it('hay dos tiempos distintos para probar', () => {
    expect(slow.ticks).toBeGreaterThan(fast.ticks);
  });

  it('una pelea ganada entra con el tiempo que calcula el servidor', async () => {
    const me = await account();
    const res = await send(me.pase, entry(fast, { ticks: 1 }));
    expect(res.status).toBe(200);
    expect(res.data.yo).toEqual({ lugar: 1, apodo: me.cuenta.apodo, ticks: fast.ticks, robot: stockBuild(ROBOT_ORDER[fast.robot]), pintura: 'original', yo: true });
    expect(res.data.filas).toEqual([res.data.yo]);
    expect(replays).toBe(1);
  });

  it('una pelea cortada o inventada no entra', async () => {
    const me = await account();
    expect((await send(me.pase, entry(fast, { jugadas: encodeInputs(fast.steps.slice(0, -1)) }))).status).toBe(422);
    expect((await send(me.pase, entry(fast, { jugadas: 'a100' }))).status).toBe(422);
    expect((await table()).data.filas).toEqual([]);
  });

  it('con reglas viejas pide actualizar, y sin cuenta no entra', async () => {
    const me = await account();
    expect((await send(me.pase, entry(fast, { reglas: RULES_VERSION - 1 }))).status).toBe(409);
    expect((await send(undefined, entry(fast))).status).toBe(401);
    expect(replays).toBe(0);
  });

  it('una petición alterada se rechaza sin repetir la pelea', async () => {
    const me = await account();
    const build = stockBuild('brick');
    for (const more of [
      { dia: '2027-01-08' },
      { dia: '2027-01-04' },
      { dia: 'hoy' },
      { robot: { ...build, motores: 'cohete' } },
      { robot: { ...build, laterales: 'koi' } },
      { robot: { ...build, carcasa: 'estreno' } },
      { robot: { ...build, carcasa: 'toString' } },
      { robot: null },
      { pintura: 'arcoiris' },
      { jugadas: 'a999999999' },
      { jugadas: 7 },
    ]) expect([more, (await send(me.pase, entry(fast, more))).status]).toEqual([more, 400]);
    expect((await send(me.pase, 'x'.repeat(30_000))).status).toBe(413);
    expect(replays).toBe(0);
  });

  it('conoce las cuchillas de estreno', async () => {
    const me = await account();
    // Se repite la pelea (con esas cuchillas ya no es la misma), no se rechaza por la pieza.
    const { status } = await send(me.pase, entry(fast, { robot: { ...stockBuild('brick'), laterales: 'estreno' } }));
    expect([200, 422]).toContain(status);
    expect(replays).toBe(1);
  });

  it('acepta el día de ayer y el de mañana, por las zonas horarias', async () => {
    const me = await account();
    for (const dia of ['2027-01-05', '2027-01-07']) {
      const w = wins(dia)[0];
      expect([dia, (await send(me.pase, entry(w, { dia }))).status]).toEqual([dia, 200]);
    }
  });

  it('respeta el límite por cuenta sin repetir la pelea', async () => {
    const me = await account();
    env.LIMITE_COPIA = { limit: async () => ({ success: false }) };
    expect((await send(me.pase, entry(fast))).status).toBe(429);
    expect(replays).toBe(0);
  });
});

describe('récords: la tabla', () => {
  it('cada cuenta tiene una fila y solo mejora', async () => {
    const me = await account();
    await send(me.pase, entry(slow));
    expect((await send(me.pase, entry(fast))).data.yo.ticks).toBe(fast.ticks);
    const res = await send(me.pase, entry(slow));
    expect(res.data.yo.ticks).toBe(fast.ticks);
    expect(res.data.filas).toHaveLength(1);
  });

  it('con tiempos iguales va primero quien llegó antes, aunque lo mande otra vez', async () => {
    const first = await account();
    const second = await account();
    await send(first.pase, entry(fast), later(1));
    await send(second.pase, entry(fast), later(2));
    await send(first.pase, entry(fast), later(3));
    expect((await table(first.pase)).data.yo.lugar).toBe(1);
    expect((await table(second.pase)).data.yo.lugar).toBe(2);
  });

  it('enseña los cinco primeros y el lugar de quien pregunta', async () => {
    const all = [];
    for (let i = 0; i < 6; i++) {
      const who = await account();
      await send(who.pase, entry(fast), later(i));
      all.push(who);
    }
    const res = await table(all[5].pase);
    expect(res.data.filas.map((r: { lugar: number }) => r.lugar)).toEqual([1, 2, 3, 4, 5]);
    expect(res.data.yo.lugar).toBe(6);
    expect(res.data.filas.some((r: { yo: boolean }) => r.yo)).toBe(false);
  });

  it('se puede ver sin cuenta', async () => {
    const me = await account();
    await send(me.pase, entry(fast));
    const res = await table();
    expect(res.status).toBe(200);
    expect(res.data.yo).toBeNull();
    expect(res.data.filas.map((r: { apodo: number[]; yo: boolean }) => [r.apodo, r.yo])).toEqual([[me.cuenta.apodo, false]]);
    expect((await table(undefined, '2027-01-09')).status).toBe(400);
  });

  it('borrar la cuenta la quita de la tabla', async () => {
    const me = await account();
    await send(me.pase, entry(fast));
    await ask('DELETE', '/api/cuenta', me.pase);
    expect((await table()).data.filas).toEqual([]);
  });

  it('las tablas se borran a los 7 días', async () => {
    await table();
    const db = env.DB!;
    for (const dia of ['2026-12-29', '2026-12-30']) await db.prepare("INSERT INTO records VALUES (?, 'x', 1, '{}', 'original', 0)").bind(dia).run();
    await purgeRecords(db, NOW);
    expect((await db.prepare('SELECT dia FROM records').all<{ dia: string }>()).results).toEqual([{ dia: '2026-12-30' }]);
  });
});

describe('récords: la repetición', () => {
  it('da el tiempo solo si se ganó', () => {
    const robot: Build = stockBuild(ROBOT_ORDER[fast.robot]);
    expect(judgeReplay(TODAY, robot, encodeInputs(fast.steps))).toBe(fast.ticks);
    expect(judgeReplay(TODAY, robot, 'a100')).toBeNull();
  });
});
