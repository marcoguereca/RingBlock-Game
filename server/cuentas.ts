// Cuentas sin datos personales y la copia de la partida (versión 1.12). La cuenta tiene un apodo de
// lista, un código de respaldo y la partida. Desde la 1.13 se puede entrar con Google o GitHub. Del
// código, del pase y del usuario de fuera solo se guarda la huella.
import { randomNickname, type Nickname } from '../src/i18n/nicknames';
import { mergeSaves, sanitizeSave, type SaveData } from '../src/save/merge';
import type { GameEnv } from './juego';
import type { Db } from './mensajes';
import { authorizeUrl, enabled, fingerprint, userId, type Net, type Provider } from './proveedores';

export const MAX_PER_DAY = 500;
const MAX_BODY = 20_000;
const COOKIE = 'mr_sesion';
/** 400 días: lo más que guardan los navegadores. Se renueva cada vez que se entra al juego. */
const COOKIE_SECONDS = 34_560_000;

const TABLES = [
  `CREATE TABLE IF NOT EXISTS cuentas (id TEXT PRIMARY KEY, apodo TEXT NOT NULL, codigo TEXT UNIQUE,
    partida TEXT, revision INTEGER NOT NULL, creada TEXT NOT NULL, guardada INTEGER)`,
  'CREATE TABLE IF NOT EXISTS sesiones (huella TEXT PRIMARY KEY, cuenta TEXT NOT NULL, creada TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS identidades (huella TEXT PRIMARY KEY, cuenta TEXT NOT NULL, proveedor TEXT NOT NULL)',
  // Récords del reto del día (server/records.ts): una fila por cuenta y día.
  `CREATE TABLE IF NOT EXISTS records (dia TEXT NOT NULL, cuenta TEXT NOT NULL, ticks INTEGER NOT NULL,
    robot TEXT NOT NULL, pintura TEXT NOT NULL, llego INTEGER NOT NULL, PRIMARY KEY (dia, cuenta))`,
];

export async function ensureTables(db: Db): Promise<void> {
  for (const table of TABLES) await db.prepare(table).run();
}
/** La galleta del viaje de ida y vuelta al proveedor: estado, PKCE y si es para unir. */
const STEP = 'mr_paso';

const WORDS = 'ROCA AZUL LAGO PINO LUNA ROJO NUBE TREN GATO LOBO PUMA RANA OSOS FARO MAPA DADO VELA HOJA NIDO PATO FOCA ALCE KOAL BUHO TIZA CUBO DUNA ISLA MIEL SAPO UVAS YATE'.split(' ');
/** Sin 0, O, 1, I ni L, que se confunden. */
const SIGNS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

interface Account {
  id: string;
  apodo: string;
  codigo: string | null;
  partida: string | null;
  revision: number;
  guardada: number | null;
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, PUT, DELETE',
  'access-control-allow-headers': 'content-type, authorization',
};

export function reply(status: number, body?: unknown, cookie?: string): Response {
  const headers: Record<string, string> = { ...CORS, 'cache-control': 'no-store' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (cookie !== undefined) headers['set-cookie'] = cookie;
  return new Response(body === undefined ? null : JSON.stringify(body), { status, headers });
}

const bytes = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const toHex = (data: Uint8Array) => Array.from(data, (b) => b.toString(16).padStart(2, '0')).join('');
const print = async (text: string) => toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));
/** Un número de 0 a n-1 sin preferencias. */
function pick(n: number): number {
  const top = 256 - (256 % n);
  let b = bytes(1)[0];
  while (b >= top) b = bytes(1)[0];
  return b % n;
}
const word = () => WORDS[pick(WORDS.length)];
const signs = () => Array.from({ length: 4 }, () => SIGNS[pick(SIGNS.length)]).join('');
const newCode = () => `${word()}-${signs()}-${word()}-${signs()}`;
/** El código como se compara: sin guiones ni espacios y en mayúsculas. */
export const normalizeCode = (typed: string) => typed.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** La galleta solo para la propia página: desde itch.io u otra, el juego guarda el pase él mismo. */
function cookieFor(request: Request, pass: string, seconds = COOKIE_SECONDS): string | undefined {
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return undefined;
  return `${COOKIE}=${pass}; Path=/api; HttpOnly; SameSite=Lax; Max-Age=${seconds}${url.protocol === 'https:' ? '; Secure' : ''}`;
}

/** El pase de la petición. La galleta, para escribir, solo vale desde la propia página. */
export function passOf(request: Request): string | null {
  const header = request.headers.get('authorization');
  if (header?.startsWith('Bearer ')) return header.slice(7);
  if (request.method !== 'GET' && request.headers.get('origin') !== new URL(request.url).origin) return null;
  return new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]+)`).exec(request.headers.get('cookie') ?? '')?.[1] ?? null;
}

export async function accountOf(db: Db, pass: string | null): Promise<Account | null> {
  if (!pass) return null;
  return db
    .prepare('SELECT c.* FROM sesiones s JOIN cuentas c ON c.id = s.cuenta WHERE s.huella = ?')
    .bind(await print(pass))
    .first<Account>();
}

async function newSession(db: Db, account: string, now: Date): Promise<string> {
  const pass = toHex(bytes(32));
  await db.prepare('INSERT INTO sesiones (huella, cuenta, creada) VALUES (?, ?, ?)').bind(await print(pass), account, now.toISOString()).run();
  return pass;
}

const stored = (a: Account): SaveData | null => (a.partida ? sanitizeSave(JSON.parse(a.partida)) : null);
async function view(env: GameEnv, db: Db, a: Account) {
  const linked = await db.prepare('SELECT proveedor FROM identidades WHERE cuenta = ?').bind(a.id).all<{ proveedor: Provider }>();
  return {
    cuenta: { id: a.id, apodo: JSON.parse(a.apodo) as Nickname, conCodigo: a.codigo !== null, unidas: linked.results.map((r) => r.proveedor) },
    partida: stored(a),
    revision: a.revision,
    guardada: a.guardada,
    formas: enabled(env),
  };
}

export async function readBody(request: Request): Promise<Record<string, unknown> | Response> {
  const raw = await request.text();
  if (raw.length > MAX_BODY) return reply(413);
  try {
    const data: unknown = JSON.parse(raw);
    return data && typeof data === 'object' ? (data as Record<string, unknown>) : reply(400);
  } catch {
    return reply(400);
  }
}

/** Una cuenta nueva, sin partida todavía. null si hoy ya se llenó el cupo. */
async function newAccount(db: Db, now: Date, codePrint: string | null): Promise<{ id: string; nickname: Nickname } | null> {
  const today = now.toISOString().slice(0, 10);
  const count = await db.prepare('SELECT COUNT(*) AS n FROM cuentas WHERE creada >= ?').bind(today).first<{ n: number }>();
  if ((count?.n ?? 0) >= MAX_PER_DAY) return null;
  const id = toHex(bytes(12));
  const nickname = randomNickname();
  await db
    .prepare('INSERT INTO cuentas (id, apodo, codigo, revision, creada) VALUES (?, ?, ?, 0, ?)')
    .bind(id, JSON.stringify(nickname), codePrint, now.toISOString())
    .run();
  return { id, nickname };
}

async function create(request: Request, db: Db, now: Date): Promise<Response> {
  const code = newCode();
  const made = await newAccount(db, now, await print(normalizeCode(code)));
  if (!made) return reply(503);
  const pass = await newSession(db, made.id, now);
  return reply(201, { pase: pass, codigo: code, cuenta: { id: made.id, apodo: made.nickname, conCodigo: true, unidas: [] }, revision: 0 }, cookieFor(request, pass));
}

/** De vuelta al juego con un aviso. */
function home(result: string, cookies: string[] = []): Response {
  const headers = new Headers({ location: `/?cuenta=${result}`, 'cache-control': 'no-store' });
  for (const cookie of cookies) headers.append('set-cookie', cookie);
  return new Response(null, { status: 302, headers });
}

const stepCookie = (url: URL, value: string, seconds: number) =>
  `${STEP}=${value}; Path=/api/cuenta; HttpOnly; SameSite=Lax; Max-Age=${seconds}${url.protocol === 'https:' ? '; Secure' : ''}`;
const callbackOf = (url: URL, provider: Provider) => `${url.origin}/api/cuenta/${provider}/vuelta`;

/** Ida: se anota en una galleta lo que la vuelta tiene que traer. */
async function go(request: Request, env: GameEnv, provider: Provider, net: Net): Promise<Response> {
  if (!enabled(env).includes(provider)) return home('error');
  const url = new URL(request.url);
  const state = toHex(bytes(16));
  const verifier = toHex(bytes(32));
  const to = await authorizeUrl(env, provider, callbackOf(url, provider), state, verifier, net);
  const headers = new Headers({ location: to, 'cache-control': 'no-store' });
  headers.append('set-cookie', stepCookie(url, `${state}.${verifier}.${url.searchParams.get('unir') === '1' ? 1 : 0}`, 600));
  return new Response(null, { status: 302, headers });
}

/** Vuelta: entra a la cuenta de ese usuario (o la crea), o lo une a la que ya tiene la sesión. */
async function comeBack(request: Request, env: GameEnv, db: Db, provider: Provider, now: Date, net: Net): Promise<Response> {
  const url = new URL(request.url);
  const done = [stepCookie(url, '', 0)];
  const step = new RegExp(`(?:^|;\\s*)${STEP}=([0-9a-f]+)\\.([0-9a-f]+)\\.([01])`).exec(request.headers.get('cookie') ?? '');
  if (url.searchParams.has('error')) return home('cancelada', done);
  const code = url.searchParams.get('code');
  if (!enabled(env).includes(provider) || !step || !code || url.searchParams.get('state') !== step[1]) return home('error', done);
  const key = request.headers.get('cf-connecting-ip') ?? 'sin-direccion';
  if (env.LIMITE_CUENTA && !(await env.LIMITE_CUENTA.limit({ key })).success) return home('espera', done);
  const user = await userId(env, provider, code, callbackOf(url, provider), step[2], net);
  if (!user) return home('error', done);
  const identity = await fingerprint(env, provider, user);
  const owner = await db.prepare('SELECT cuenta FROM identidades WHERE huella = ?').bind(identity).first<{ cuenta: string }>();
  const link = (account: string) => db.prepare('INSERT INTO identidades (huella, cuenta, proveedor) VALUES (?, ?, ?)').bind(identity, account, provider).run();

  if (step[3] === '1') {
    const mine = await accountOf(db, passOf(request));
    if (!mine) return home('error', done);
    if (owner && owner.cuenta !== mine.id) return home('ocupada', done);
    if (!owner) await link(mine.id);
    return home('unida', done);
  }
  let account = owner?.cuenta;
  if (!account) {
    const made = await newAccount(db, now, null);
    if (!made) return home('error', done);
    await link(made.id);
    account = made.id;
  }
  const pass = await newSession(db, account, now);
  return home('ok', [...done, cookieFor(request, pass)!]);
}

async function enter(request: Request, env: GameEnv, db: Db, now: Date): Promise<Response> {
  const body = await readBody(request);
  if (body instanceof Response) return body;
  if (typeof body.codigo !== 'string') return reply(400);
  const account = await db.prepare('SELECT * FROM cuentas WHERE codigo = ?').bind(await print(normalizeCode(body.codigo))).first<Account>();
  if (!account) return reply(404);
  const pass = await newSession(db, account.id, now);
  return reply(200, { pase: pass, ...(await view(env, db, account)) }, cookieFor(request, pass));
}

/** Junta lo que llega con lo guardado. Si otro aparato escribió en medio, vuelve a juntar. */
async function upload(request: Request, db: Db, account: Account, now: Date): Promise<Response> {
  const body = await readBody(request);
  if (body instanceof Response) return body;
  const incoming = sanitizeSave(body.partida);
  let current = account;
  for (let tries = 0; tries < 3; tries++) {
    const merged = mergeSaves(stored(current), incoming, body.base === current.revision);
    const done = await db
      .prepare('UPDATE cuentas SET partida = ?, revision = revision + 1, guardada = ? WHERE id = ? AND revision = ? RETURNING revision')
      .bind(JSON.stringify(merged), now.getTime(), current.id, current.revision)
      .first<{ revision: number }>();
    if (done) return reply(200, { partida: merged, revision: done.revision, guardada: now.getTime() });
    const again = await db.prepare('SELECT * FROM cuentas WHERE id = ?').bind(current.id).first<Account>();
    if (!again) return reply(401);
    current = again;
  }
  return reply(503);
}

export async function handleAccount(request: Request, env: GameEnv, now: Date, net: Net): Promise<Response> {
  const action = `${request.method} ${new URL(request.url).pathname.replace(/^\/api\/cuenta\/?/, '')}`.trim();
  if (request.method === 'OPTIONS') return reply(204);
  const db = env.DB;
  if (!db) return reply(503);
  await ensureTables(db);

  const way = /^GET (google|github)(\/vuelta)?$/.exec(action);
  if (way) {
    const provider = way[1] as Provider;
    // Es una página que abre el navegador: si algo falla, se vuelve al juego y no a una en blanco.
    try {
      return way[2] ? await comeBack(request, env, db, provider, now, net) : await go(request, env, provider, net);
    } catch (error) {
      console.error(error);
      return home('error');
    }
  }

  if (action === 'POST' || action === 'POST entrar') {
    const key = request.headers.get('cf-connecting-ip') ?? 'sin-direccion';
    if (env.LIMITE_CUENTA && !(await env.LIMITE_CUENTA.limit({ key })).success) return reply(429);
    return action === 'POST' ? create(request, db, now) : enter(request, env, db, now);
  }

  const pass = passOf(request);
  const account = await accountOf(db, pass);
  if (action === 'GET') {
    if (!account) return reply(200, { cuenta: null, formas: enabled(env) });
    return reply(200, await view(env, db, account), request.headers.get('authorization') ? undefined : cookieFor(request, pass!));
  }
  if (!account) return reply(401);

  if (action === 'DELETE') {
    await db.prepare('DELETE FROM sesiones WHERE cuenta = ?').bind(account.id).run();
    await db.prepare('DELETE FROM identidades WHERE cuenta = ?').bind(account.id).run();
    await db.prepare('DELETE FROM records WHERE cuenta = ?').bind(account.id).run();
    await db.prepare('DELETE FROM cuentas WHERE id = ?').bind(account.id).run();
    return reply(204, undefined, cookieFor(request, '', 0));
  }
  if (action === 'POST salir') {
    await db.prepare('DELETE FROM sesiones WHERE huella = ?').bind(await print(pass!)).run();
    return reply(204, undefined, cookieFor(request, '', 0));
  }
  if (env.LIMITE_COPIA && !(await env.LIMITE_COPIA.limit({ key: account.id })).success) return reply(429);
  if (action === 'PUT partida') return upload(request, db, account, now);
  if (action === 'POST codigo') {
    const code = newCode();
    await db.prepare('UPDATE cuentas SET codigo = ? WHERE id = ?').bind(await print(normalizeCode(code)), account.id).run();
    return reply(200, { codigo: code });
  }
  if (action === 'POST apodo') {
    const nickname = randomNickname();
    await db.prepare('UPDATE cuentas SET apodo = ? WHERE id = ?').bind(JSON.stringify(nickname), account.id).run();
    return reply(200, { apodo: nickname });
  }
  return reply(404);
}
