import { beforeEach, describe, expect, it } from 'vitest';
import { handle, type GameEnv } from '../../server/juego';
import { memoryDb } from '../../server/memoryDb';
import { listMessages, purgeOld, saveMessage, scrub, type Db, type NewMessage } from '../../server/mensajes';

const NOW = new Date('2026-12-24T12:00:00Z');
const good: NewMessage = { kind: 'duda', text: '¿Cómo gano piezas?', lang: 'es', version: '1.11.0', touch: false };
const post = (body: unknown, path = '/api/mensajes') =>
  new Request(`https://x.test${path}`, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: typeof body === 'string' ? body : JSON.stringify(body) });

let db: Db;
let env: GameEnv;
beforeEach(async () => {
  db = await memoryDb();
  env = { DB: db };
});

describe('mandar un mensaje', () => {
  it('guarda lo válido y solo lo que dice el diseño', async () => {
    const res = await handle(post({ ...good, text: '  ¿Cómo gano piezas?  ', nombre: 'Ana' }), env, NOW);
    expect(res.status).toBe(201);
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(await listMessages(db)).toEqual([
      { creado: NOW.toISOString(), tipo: 'duda', texto: '¿Cómo gano piezas?', idioma: 'es', version: '1.11.0', tactil: 0 },
    ]);
  });

  it('rechaza lo vacío, lo largo, lo desconocido y lo que no es un mensaje', async () => {
    const bad = [
      { ...good, text: '   ' },
      { ...good, text: 'a'.repeat(301) },
      { ...good, kind: 'otro' },
      { ...good, lang: 'fr' },
      { ...good, version: 'x'.repeat(40) },
      { ...good, touch: 'sí' },
      { ...good, text: 7 },
      'no es json',
      'null',
      '[1]',
      `{"text":"${'a'.repeat(3000)}"}`,
    ];
    for (const body of bad) expect((await handle(post(body), env, NOW)).status, JSON.stringify(body).slice(0, 60)).toBe(400);
    expect(await listMessages(db)).toEqual([]);
  });

  it('quita correos y teléfonos, sin tocar tiempos ni fechas', () => {
    expect(scrub('soy ana.p@correo.com.mx, llama al 55 1234 5678 o +52 (55) 1234-5678')).toBe('soy [quitado], llama al [quitado] o [quitado]');
    expect(scrub('tardé 10.0 s el 24/12/2026 en la 1.10.1')).toBe('tardé 10.0 s el 24/12/2026 en la 1.10.1');
  });

  it('no pasa del tope del día, y al día siguiente vuelve a entrar', async () => {
    for (let i = 0; i < 200; i++) expect(await saveMessage(db, good, NOW)).toBe('ok');
    expect((await handle(post(good), env, NOW)).status).toBe(503);
    expect((await handle(post(good), env, new Date('2026-12-25T00:00:01Z'))).status).toBe(201);
  });

  it('frena a quien manda muy seguido, sin guardar su dirección', async () => {
    const keys: string[] = [];
    env.LIMITE = { limit: async ({ key }) => (keys.push(key), { success: false }) };
    const req = post(good);
    req.headers.set('cf-connecting-ip', '203.0.113.9');
    expect((await handle(req, env, NOW)).status).toBe(429);
    expect(keys).toEqual(['203.0.113.9']);
    expect(await listMessages(db)).toEqual([]);
  });

  it('sin base de datos o si falla, avisa sin romperse', async () => {
    expect((await handle(post(good), {}, NOW)).status).toBe(503);
    const broken: Db = { prepare: () => { throw new Error('caída'); } };
    expect((await handle(post(good), { DB: broken }, NOW)).status).toBe(503);
  });

  it('solo deja mandar: no hay forma de leer ni de borrar', async () => {
    await saveMessage(db, good, NOW);
    for (const method of ['GET', 'DELETE', 'PUT']) {
      const res = await handle(new Request('https://x.test/api/mensajes', { method }), env, NOW);
      expect(res.status).toBe(405);
      expect(await res.text()).not.toContain('piezas');
    }
    expect((await handle(new Request('https://x.test/api/mensajes', { method: 'OPTIONS' }), env, NOW)).status).toBe(204);
    expect((await handle(post(good, '/otra'), env, NOW)).status).toBe(404);
  });

  it('borra lo de más de 180 días', async () => {
    const ago = (days: number) => new Date(NOW.getTime() - days * 86_400_000);
    await saveMessage(db, { ...good, text: 'viejo' }, ago(181));
    await saveMessage(db, { ...good, text: 'reciente' }, ago(179));
    await purgeOld(db, NOW);
    expect((await listMessages(db)).map((r) => r.texto)).toEqual(['reciente']);
  });

  it('sin tabla todavía, la lista sale vacía', async () => {
    expect(await listMessages(db)).toEqual([]);
    await expect(purgeOld(db, NOW)).resolves.toBeUndefined();
  });
});
