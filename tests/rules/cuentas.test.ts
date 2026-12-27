import { beforeEach, describe, expect, it } from 'vitest';
import { MAX_PER_DAY, normalizeCode } from '../../server/cuentas';
import { handle, type GameEnv } from '../../server/juego';
import { memoryDb } from '../../server/memoryDb';
import { sanitizeSave } from '../../src/save/merge';

const SITE = 'https://juego.test';
let env: GameEnv;
beforeEach(async () => {
  env = { DB: await memoryDb() };
});

interface Ask {
  body?: unknown;
  pass?: string;
  cookie?: string;
  origin?: string;
  at?: Date;
}
async function ask(method: string, path: string, o: Ask = {}) {
  const headers: Record<string, string> = {};
  if (o.pass) headers.authorization = `Bearer ${o.pass}`;
  if (o.cookie) headers.cookie = o.cookie;
  if (o.origin) headers.origin = o.origin;
  const body = o.body === undefined ? undefined : typeof o.body === 'string' ? o.body : JSON.stringify(o.body);
  const res = await handle(new Request(SITE + path, { method, headers, body }), env, o.at ?? new Date('2026-12-25T10:00:00Z'));
  const text = await res.text();
  return { status: res.status, data: text.startsWith('{') ? JSON.parse(text) : null, headers: res.headers };
}

const create = async () => (await ask('POST', '/api/cuenta')).data as { pase: string; codigo: string; cuenta: { id: string; apodo: number[] } };
const save = (beaten: number) => {
  const s = sanitizeSave(null);
  s.progress.beaten = beaten;
  return sanitizeSave(s);
};
const put = (pass: string, base: number, partida: unknown) => ask('PUT', '/api/cuenta/partida', { pass, body: { base, partida } });

describe('cuentas: crear y entrar', () => {
  it('crea una cuenta con apodo, código y pase', async () => {
    const res = await ask('POST', '/api/cuenta');
    expect(res.status).toBe(201);
    expect(res.data.codigo).toMatch(/^[A-Z]{4}-[2-9A-Z]{4}-[A-Z]{4}-[2-9A-Z]{4}$/);
    expect(res.data.cuenta.apodo).toHaveLength(3);
    expect(res.data.pase.length).toBeGreaterThan(30);
  });

  it('entra con el código aunque se escriba en minúsculas y sin guiones', async () => {
    const made = await create();
    const typed = made.codigo.toLowerCase().replaceAll('-', ' ');
    const res = await ask('POST', '/api/cuenta/entrar', { body: { codigo: typed } });
    expect(res.status).toBe(200);
    expect(res.data.cuenta.id).toBe(made.cuenta.id);
    expect(normalizeCode(typed)).toBe(made.codigo.replaceAll('-', ''));
  });

  it('un código que no existe da 404', async () => {
    expect((await ask('POST', '/api/cuenta/entrar', { body: { codigo: 'ROCA-AAAA-ROCA-AAAA' } })).status).toBe(404);
    expect((await ask('POST', '/api/cuenta/entrar', { body: 'nada' })).status).toBe(400);
  });

  it('un código nuevo anula el anterior', async () => {
    const made = await create();
    const next = (await ask('POST', '/api/cuenta/codigo', { pass: made.pase })).data.codigo;
    expect(next).not.toBe(made.codigo);
    expect((await ask('POST', '/api/cuenta/entrar', { body: { codigo: made.codigo } })).status).toBe(404);
    expect((await ask('POST', '/api/cuenta/entrar', { body: { codigo: next } })).status).toBe(200);
  });

  it('cambia el apodo', async () => {
    const made = await create();
    const res = await ask('POST', '/api/cuenta/apodo', { pass: made.pase });
    expect(res.data.apodo).toHaveLength(3);
    expect((await ask('GET', '/api/cuenta', { pass: made.pase })).data.cuenta.apodo).toEqual(res.data.apodo);
  });
});

describe('cuentas: la copia', () => {
  it('guarda, junta y sube la revisión', async () => {
    const { pase } = await create();
    const first = await put(pase, 0, save(4));
    expect([first.status, first.data.revision]).toEqual([200, 1]);
    // Un aparato atrasado no baja lo ganado.
    const second = await put(pase, 0, save(1));
    expect([second.data.revision, second.data.partida.progress.beaten]).toEqual([2, 4]);
    const read = await ask('GET', '/api/cuenta', { pass: pase });
    expect([read.data.revision, read.data.partida.progress.beaten]).toEqual([2, 4]);
  });

  it('cada cuenta solo ve la suya y sin pase no hay nada', async () => {
    const one = await create();
    const two = await create();
    await put(one.pase, 0, save(4));
    expect((await ask('GET', '/api/cuenta', { pass: two.pase })).data.partida).toBeNull();
    expect((await ask('GET', '/api/cuenta')).data).toEqual({ cuenta: null, formas: [] });
    expect((await ask('GET', '/api/cuenta', { pass: 'inventado' })).data).toEqual({ cuenta: null, formas: [] });
    expect((await put('inventado', 0, save(1))).status).toBe(401);
  });

  it('limpia lo que llega y rechaza lo enorme o roto', async () => {
    const { pase } = await create();
    expect((await put(pase, 0, { progress: { beaten: 999 }, extra: 'x' })).data.partida.progress.beaten).toBeLessThan(20);
    expect((await ask('PUT', '/api/cuenta/partida', { pass: pase, body: 'x'.repeat(20_001) })).status).toBe(413);
    expect((await ask('PUT', '/api/cuenta/partida', { pass: pase, body: '{roto' })).status).toBe(400);
  });

  it('no guarda el pase ni el código tal cual', async () => {
    const made = await create();
    const rows = JSON.stringify([
      (await env.DB!.prepare('SELECT * FROM cuentas').all()).results,
      (await env.DB!.prepare('SELECT * FROM sesiones').all()).results,
    ]);
    expect(rows).not.toContain(made.pase);
    expect(rows).not.toContain(made.codigo.replaceAll('-', ''));
  });
});

describe('cuentas: galleta, salir y borrar', () => {
  it('en la página principal entra con la galleta y escribe solo desde la misma dirección', async () => {
    const res = await ask('POST', '/api/cuenta', { origin: SITE });
    const cookie = res.headers.get('set-cookie')!;
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain('Secure');
    const sent = cookie.split(';')[0];
    expect((await ask('GET', '/api/cuenta', { cookie: sent })).data.cuenta.id).toBe(res.data.cuenta.id);
    const body = { base: 0, partida: save(1) };
    expect((await ask('PUT', '/api/cuenta/partida', { cookie: sent, origin: 'https://otra.test', body })).status).toBe(401);
    expect((await ask('PUT', '/api/cuenta/partida', { cookie: sent, origin: SITE, body })).status).toBe(200);
  });

  it('desde otra página no deja galleta', async () => {
    const res = await ask('POST', '/api/cuenta', { origin: 'https://html-classic.itch.zone' });
    expect(res.status).toBe(201);
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
  });

  it('salir cierra ese pase', async () => {
    const { pase } = await create();
    const out = await ask('POST', '/api/cuenta/salir', { pass: pase });
    expect(out.status).toBe(204);
    expect((await ask('GET', '/api/cuenta', { pass: pase })).data).toEqual({ cuenta: null, formas: [] });
  });

  it('borrar quita la cuenta, la copia y sus pases', async () => {
    const made = await create();
    await put(made.pase, 0, save(2));
    expect((await ask('DELETE', '/api/cuenta', { pass: made.pase })).status).toBe(204);
    expect((await env.DB!.prepare('SELECT * FROM cuentas').all()).results).toEqual([]);
    expect((await env.DB!.prepare('SELECT * FROM sesiones').all()).results).toEqual([]);
    expect((await ask('POST', '/api/cuenta/entrar', { body: { codigo: made.codigo } })).status).toBe(404);
  });

  it('respeta los límites', async () => {
    env.LIMITE_CUENTA = { limit: async () => ({ success: false }) };
    expect((await ask('POST', '/api/cuenta')).status).toBe(429);
    expect((await ask('POST', '/api/cuenta/entrar', { body: { codigo: 'x' } })).status).toBe(429);
  });

  it('tiene un tope de cuentas nuevas al día', async () => {
    await create();
    for (let i = 1; i < MAX_PER_DAY; i++) {
      await env.DB!.prepare('INSERT INTO cuentas (id, apodo, revision, creada) VALUES (?, ?, 0, ?)').bind(`x${i}`, '[0,0,1]', '2026-12-25T01:00:00Z').run();
    }
    expect((await ask('POST', '/api/cuenta')).status).toBe(503);
    expect((await ask('POST', '/api/cuenta', { at: new Date('2026-12-26T01:00:00Z') })).status).toBe(201);
  });
});
