// Récords del reto del día (versión 1.14). El juego manda el día, el robot y lo que se apretó; aquí se
// repite la pelea con las mismas reglas y el tiempo sale de la repetición, no de lo que diga el juego.
import { PAINTS, type PaintId } from '../src/data/paints';
import { buildParts, CATALOG, SIDE_SOURCES, type Build, type PartSource, type SideSource } from '../src/data/parts';
import type { Nickname } from '../src/i18n/nicknames';
import { challengeFor } from '../src/rules/challenge';
import { decodeInputs, replay, RULES_VERSION } from '../src/rules/replay';
import { deriveStats } from '../src/rules/stats';
import type { RecordRow, RecordTable } from '../src/save/replay';
import { accountOf, ensureTables, passOf, readBody, reply } from './cuentas';
import type { GameEnv } from './juego';
import type { Db } from './mensajes';

/** Las primeras filas que se enseñan. */
const TOP = 5;
/** Las tablas viejas se borran a estos días. */
const KEPT_DAYS = 7;
const DAY = 86_400_000;

const dayAt = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** El día es el del reloj del aparato: vale el de ayer, hoy o mañana según la hora universal. */
const isOpen = (dia: unknown, now: Date): dia is string => [-1, 0, 1].some((n) => dayAt(now.getTime() + n * DAY) === dia);

const isSource = (v: unknown): v is PartSource => typeof v === 'string' && Object.hasOwn(CATALOG, v);

/** El robot, comprobando que sus piezas existan (no que se hayan ganado). */
function buildOf(raw: unknown): Build | null {
  const b = (raw && typeof raw === 'object' ? raw : {}) as Partial<Build>;
  const { carcasa, motores, llantas, cuchilla, laterales } = b;
  if (!isSource(carcasa) || !isSource(motores) || !isSource(llantas) || !isSource(cuchilla)) return null;
  if (laterales !== null && !SIDE_SOURCES.includes(laterales as SideSource)) return null;
  return { carcasa, motores, llantas, cuchilla, laterales: laterales as SideSource | null };
}

/** Los pasos que tardó, o null si con esas órdenes no se gana el reto de ese día. */
export function judgeReplay(dia: string, robot: Build, jugadas: string): number | null {
  const steps = decodeInputs(jugadas);
  if (!steps) return null;
  const result = replay(challengeFor(dia), deriveStats(buildParts(robot)), steps);
  return result.verdict === 'won' ? result.ticks : null;
}

/** En Cloudflare la repetición corre en un Durable Object, que tiene más tiempo de cálculo. */
async function run(env: GameEnv, dia: string, robot: Build, jugadas: string): Promise<number | null> {
  if (!env.REPETIDOR) return judgeReplay(dia, robot, jugadas);
  const room = env.REPETIDOR.get(env.REPETIDOR.idFromName('records'));
  const res = await room.fetch('https://repetidor/', { method: 'POST', body: JSON.stringify({ dia, robot, jugadas }) });
  if (!res.ok) throw new Error(`repetidor: ${res.status}`);
  return ((await res.json()) as { ticks: number | null }).ticks;
}

interface Stored {
  cuenta: string;
  ticks: number;
  robot: string;
  pintura: PaintId;
  llego: number;
  apodo: string;
}

const SELECT = 'SELECT r.cuenta, r.ticks, r.robot, r.pintura, r.llego, c.apodo FROM records r JOIN cuentas c ON c.id = r.cuenta WHERE r.dia = ?';

async function table(db: Db, dia: string, account: string | null): Promise<RecordTable> {
  const row = (s: Stored, lugar: number): RecordRow => ({
    lugar,
    apodo: JSON.parse(s.apodo) as Nickname,
    ticks: s.ticks,
    robot: JSON.parse(s.robot) as Build,
    pintura: s.pintura,
    yo: s.cuenta === account,
  });
  const top = await db.prepare(`${SELECT} ORDER BY r.ticks, r.llego, r.cuenta LIMIT ${TOP}`).bind(dia).all<Stored>();
  const filas = top.results.map((s, i) => row(s, i + 1));
  let yo = filas.find((f) => f.yo) ?? null;
  const mine = !yo && account ? await db.prepare(`${SELECT} AND r.cuenta = ?`).bind(dia, account).first<Stored>() : null;
  if (mine) {
    const ahead = await db
      .prepare('SELECT COUNT(*) AS n FROM records WHERE dia = ? AND (ticks, llego, cuenta) < (?, ?, ?)')
      .bind(dia, mine.ticks, mine.llego, mine.cuenta)
      .first<{ n: number }>();
    yo = row(mine, (ahead?.n ?? 0) + 1);
  }
  return { dia, filas, yo };
}

export async function handleRecords(request: Request, env: GameEnv, now: Date): Promise<Response> {
  if (request.method === 'OPTIONS') return reply(204);
  const db = env.DB;
  if (!db) return reply(503);
  await ensureTables(db);
  const account = await accountOf(db, passOf(request));

  if (request.method === 'GET') {
    const dia = new URL(request.url).searchParams.get('dia');
    return isOpen(dia, now) ? reply(200, await table(db, dia, account?.id ?? null)) : reply(400);
  }
  if (request.method !== 'POST') return reply(405);
  if (!account) return reply(401);
  if (env.LIMITE_COPIA && !(await env.LIMITE_COPIA.limit({ key: account.id })).success) return reply(429);

  const body = await readBody(request);
  if (body instanceof Response) return body;
  const { dia, reglas, pintura, jugadas } = body;
  if (reglas !== RULES_VERSION) return reply(typeof reglas === 'number' ? 409 : 400);
  const robot = buildOf(body.robot);
  if (!isOpen(dia, now) || !robot || typeof pintura !== 'string' || !Object.hasOwn(PAINTS, pintura)) return reply(400);
  if (typeof jugadas !== 'string' || !decodeInputs(jugadas)) return reply(400);

  const ticks = await run(env, dia, robot, jugadas);
  if (ticks === null) return reply(422);
  // Una fila por cuenta y día; solo se cambia por un tiempo mejor.
  await db
    .prepare(
      `INSERT INTO records (dia, cuenta, ticks, robot, pintura, llego) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (dia, cuenta) DO UPDATE SET ticks = excluded.ticks, robot = excluded.robot,
         pintura = excluded.pintura, llego = excluded.llego WHERE excluded.ticks < records.ticks`,
    )
    .bind(dia, account.id, ticks, JSON.stringify(robot), pintura, now.getTime())
    .run();
  return reply(200, await table(db, dia, account.id));
}

export async function purgeRecords(db: Db, now: Date): Promise<void> {
  await ensureTables(db);
  await db.prepare('DELETE FROM records WHERE dia < ?').bind(dayAt(now.getTime() - KEPT_DAYS * DAY)).run();
}
