// Los mensajes de «Dudas y quejas»: qué se acepta, qué se guarda y cómo se lee. Lo usan el Worker del
// juego (que solo agrega), el de la página para leer y el servidor de desarrollo.

/** Lo poco de Cloudflare D1 que se usa; en las pruebas lo da memoryDb. */
export interface Statement {
  bind(...values: unknown[]): Statement;
  run(): Promise<unknown>;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
}
export interface Db {
  prepare(sql: string): Statement;
}

export interface NewMessage {
  kind: 'duda' | 'queja';
  text: string;
  lang: 'es' | 'en';
  version: string;
  /** Se mandó desde un aparato táctil. */
  touch: boolean;
}

export interface Row {
  creado: string;
  tipo: string;
  texto: string;
  idioma: string;
  version: string;
  tactil: number;
}

export const MAX_TEXT = 300;
export const PER_DAY = 200;
export const KEEP_DAYS = 180;
const MAX_BODY = 2000;
const SHOWN = 200;

const TABLE = `CREATE TABLE IF NOT EXISTS mensajes (
  id INTEGER PRIMARY KEY AUTOINCREMENT, creado TEXT NOT NULL, tipo TEXT NOT NULL, texto TEXT NOT NULL,
  idioma TEXT NOT NULL, version TEXT NOT NULL, tactil INTEGER NOT NULL)`;

/** El mensaje del cuerpo de la petición, o null si no es uno válido. Lo que sobre se ignora. */
export function parseMessage(raw: string): NewMessage | null {
  if (raw.length > MAX_BODY) return null;
  let data: Partial<Record<keyof NewMessage, unknown>>;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  const { kind, text, lang, version, touch } = data ?? {};
  if (kind !== 'duda' && kind !== 'queja') return null;
  if (lang !== 'es' && lang !== 'en') return null;
  if (typeof version !== 'string' || !/^[\w.-]{1,20}$/.test(version)) return null;
  if (typeof touch !== 'boolean' || typeof text !== 'string') return null;
  const clean = text.trim();
  if (!clean || clean.length > MAX_TEXT) return null;
  return { kind, text: clean, lang, version, touch };
}

/** Quita correos y teléfonos (7 cifras o más) antes de guardar: pueden escribir niños. */
export function scrub(text: string): string {
  return text.replace(/[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+/g, '[quitado]').replace(/(?:\+|\()?\d(?:[\s().-]*\d){6,}/g, '[quitado]');
}

export async function saveMessage(db: Db, msg: NewMessage, now: Date): Promise<'ok' | 'full'> {
  await db.prepare(TABLE).run();
  const today = now.toISOString().slice(0, 10);
  const count = await db.prepare('SELECT COUNT(*) AS n FROM mensajes WHERE creado >= ?').bind(today).first<{ n: number }>();
  if ((count?.n ?? 0) >= PER_DAY) return 'full';
  await db
    .prepare('INSERT INTO mensajes (creado, tipo, texto, idioma, version, tactil) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(now.toISOString(), msg.kind, scrub(msg.text), msg.lang, msg.version, msg.touch ? 1 : 0)
    .run();
  return 'ok';
}

export async function purgeOld(db: Db, now: Date): Promise<void> {
  const limit = new Date(now.getTime() - KEEP_DAYS * 86_400_000).toISOString();
  await db.prepare(TABLE).run();
  await db.prepare('DELETE FROM mensajes WHERE creado < ?').bind(limit).run();
}

/** Los más nuevos primero. No escribe nada: si todavía no hay tabla, no hay mensajes. */
export async function listMessages(db: Db): Promise<Row[]> {
  try {
    const found = await db
      .prepare(`SELECT creado, tipo, texto, idioma, version, tactil FROM mensajes ORDER BY creado DESC, id DESC LIMIT ${SHOWN}`)
      .all<Row>();
    return found.results;
  } catch (error) {
    if (String(error).includes('no such table')) return [];
    throw error;
  }
}
