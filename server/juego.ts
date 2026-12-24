// Worker del juego (mini-rumble). Los archivos los sirve Cloudflare solo; aquí llega únicamente lo que
// no es un archivo: mandar un mensaje. No tiene forma de leer ni de borrar lo que otros mandaron.
import { parseMessage, purgeOld, saveMessage, type Db } from './mensajes';

export interface GameEnv {
  DB?: Db;
  /** Limitador de Cloudflare: cuenta por un rato la dirección de quien manda, sin guardarla. */
  LIMITE?: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

// El juego también corre en itch.io y en la página de pruebas. No hay sesión ni nada que robar.
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type' };
const reply = (status: number) => new Response(null, { status, headers: CORS });

export async function handle(request: Request, env: GameEnv, now: Date): Promise<Response> {
  if (new URL(request.url).pathname !== '/api/mensajes') return new Response('404', { status: 404 });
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
    if (env.DB) await purgeOld(env.DB, new Date());
  },
};
