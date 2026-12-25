// Worker de la página para leer (mini-rumble-buzon). Solo mira: no tiene botones ni formas de borrar o
// cambiar. Sin el pase de Access del dueño no enseña nada.
import { verifyAccess, type Keys } from './access';
import { listMessages, type Db, type Row } from './mensajes';

export interface MailboxEnv {
  DB?: Db;
  // Los tres van como secretos en Cloudflare: ninguno se escribe en el repositorio.
  TEAM_DOMAIN?: string;
  POLICY_AUD?: string;
  CORREO?: string;
}

const HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",
};

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (text: unknown) => String(text).replace(/[&<>"']/g, (c) => ENTITIES[c]);

const when = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleString('es-MX', { timeZone: 'America/Mexico_City', dateStyle: 'medium', timeStyle: 'short' });
};

const card = (row: Row) => `<article class="${row.tipo === 'queja' ? 'queja' : 'duda'}">
<p class="meta"><b>${row.tipo === 'queja' ? 'Queja' : 'Duda'}</b> ${escape(when(row.creado))} · ${escape(row.idioma)} · versión ${escape(row.version)} · ${row.tactil ? 'celular' : 'computadora'}</p>
<p>${escape(row.texto)}</p>
</article>`;

export function renderPage(rows: Row[]): string {
  return `<!doctype html>
<html lang="es">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mensajes de Mini Rumble</title>
<style>
body { max-width: 640px; margin: 0 auto; padding: 16px; background: #232a45; color: #1d2330; font: 16px/1.4 "Segoe UI", sans-serif; }
h1 { color: #fff; font-size: 22px; }
.count { color: #c9d0e8; }
article { margin: 0 0 10px; padding: 10px 14px; border-radius: 12px; border-left: 10px solid #2f7de1; background: #fff; box-shadow: 0 3px 0 #11152a; }
article.queja { border-left-color: #d9433b; }
p { margin: 4px 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.meta { font-size: 13px; opacity: 0.75; }
</style>
<h1>Mensajes de Mini Rumble</h1>
<p class="count">${rows.length ? `Los últimos ${rows.length}, del más nuevo al más viejo.` : 'Todavía no hay mensajes.'}</p>
${rows.map(card).join('\n')}
</html>`;
}

const deny = (status: number, text: string) => new Response(text, { status, headers: { ...HEADERS, 'content-type': 'text/plain; charset=utf-8' } });

function accessKeys(teamDomain: string): Keys {
  return async () => {
    const res = await fetch(`${teamDomain}/cdn-cgi/access/certs`);
    return ((await res.json()) as { keys: (JsonWebKey & { kid?: string })[] }).keys;
  };
}

export async function handle(request: Request, env: MailboxEnv, now: Date, keys?: Keys): Promise<Response> {
  const { TEAM_DOMAIN: teamDomain, POLICY_AUD: aud, CORREO: owner } = env;
  if (!teamDomain || !aud || !owner) return deny(403, 'Sin permiso.');
  const token = request.headers.get('cf-access-jwt-assertion');
  const user = await verifyAccess(token, { teamDomain, aud }, keys ?? accessKeys(teamDomain), now);
  if (user?.email.toLowerCase() !== owner.trim().toLowerCase()) return deny(403, 'Sin permiso.');
  if (request.method !== 'GET' && request.method !== 'HEAD') return deny(405, 'Aquí solo se puede mirar.');
  if (!env.DB) return deny(503, 'Falta conectar la base de datos.');
  try {
    return new Response(renderPage(await listMessages(env.DB)), { headers: HEADERS });
  } catch (error) {
    console.error(error);
    return deny(503, 'No se pudieron leer los mensajes. Intenta más tarde.');
  }
}

export default { fetch: (request: Request, env: MailboxEnv) => handle(request, env, new Date()) };
