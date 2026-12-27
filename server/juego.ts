// Worker del juego (mini-rumble). Los archivos los sirve Cloudflare solo; aquí llega únicamente lo que
// no es un archivo: mandar un mensaje (no tiene forma de leer lo que otros mandaron), las cuentas,
// donde cada quien solo alcanza la suya, y los récords del reto del día.
import { handleAccount } from './cuentas';
import { parseMessage, purgeOld, saveMessage, type Db } from './mensajes';
import type { Net } from './proveedores';
import { handleRecords, purgeRecords } from './records';

export { Repetidor } from './repetidor';

export interface GameEnv {
  DB?: Db;
  /** Limitador de Cloudflare: cuenta por un rato la dirección de quien manda, sin guardarla. */
  LIMITE?: Limit;
  /** Crear cuentas y probar códigos (por dirección) y escribir en la cuenta (por cuenta). */
  LIMITE_CUENTA?: Limit;
  LIMITE_COPIA?: Limit;
  /** Las aplicaciones de Google y GitHub. Los ID van en wrangler.jsonc; los secretos, solo en Cloudflare. */
  GOOGLE_ID?: string;
  GOOGLE_SECRETO?: string;
  GITHUB_ID?: string;
  GITHUB_SECRETO?: string;
  /** Texto largo al azar con el que se hacen las huellas de los usuarios. Si cambia, hay que volver a unir. */
  CLAVE_HUELLAS?: string;
  /** El Durable Object que repite las peleas. Sin él (pruebas y desarrollo) se repiten aquí mismo. */
  REPETIDOR?: ReplayRooms;
}

export interface ReplayRooms {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(url: string, init: RequestInit): Promise<Response> };
}

interface Limit {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

// El juego también corre en itch.io y en la página de pruebas. Los mensajes no llevan sesión.
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type' };
const reply = (status: number) => new Response(null, { status, headers: CORS });

const internet: Net = { fetch: (input, init) => fetch(input, init) };

export async function handle(request: Request, env: GameEnv, now: Date, net: Net = internet): Promise<Response> {
  const { pathname } = new URL(request.url);
  const account = pathname === '/api/cuenta' || pathname.startsWith('/api/cuenta/');
  if (account || pathname === '/api/records') {
    try {
      return await (account ? handleAccount(request, env, now, net) : handleRecords(request, env, now));
    } catch (error) {
      console.error(error);
      return new Response(null, { status: 503, headers: CORS });
    }
  }
  if (pathname !== '/api/mensajes') return new Response('404', { status: 404 });
  if (request.method === 'OPTIONS') return reply(204);
  if (request.method !== 'POST') return reply(405);
  const message = parseMessage(await request.text());
  if (!message) return reply(400);
  if (!env.DB) return reply(503);
  try {
    const key = request.headers.get('cf-connecting-ip') ?? 'sin-direccion';
    if (env.LIMITE && !(await env.LIMITE.limit({ key })).success) return reply(429);
    return reply((await saveMessage(env.DB, message, now)) === 'ok' ? 201 : 503);
  } catch (error) {
    console.error(error);
    return reply(503);
  }
}

export default {
  fetch: (request: Request, env: GameEnv) => handle(request, env, new Date()),
  /** Una vez al día: borra lo viejo. */
  async scheduled(_event: unknown, env: GameEnv): Promise<void> {
    if (!env.DB) return;
    await purgeOld(env.DB, new Date());
    await purgeRecords(env.DB, new Date());
  },
};
