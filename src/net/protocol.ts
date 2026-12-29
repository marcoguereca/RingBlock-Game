import type { EnvironmentId } from '../data/environments';
import { PAINTS, type PaintId } from '../data/paints';
import { CATALOG, SIDE_SOURCES, type Build, type PartSource, type SideSource } from '../data/parts';
import { ADJECTIVES, NOUNS, type Nickname } from '../i18n/nicknames';

// Lo que se dicen el juego y el servidor en una pelea en línea (versión 1.16). El juego solo manda lo
// que se aprieta; posiciones, golpes y resultado los decide el servidor.

/** Súbelo cuando cambien los mensajes. */
export const ONLINE_VERSION = 1;
/** Cinco minutos: si nadie ha ganado, es empate. */
export const MAX_ONLINE_STEPS = 9000;
/** Hasta cuántos pasos por delante de lo confirmado puede ir una orden. */
export const MAX_AHEAD = 10;
/** Lo que cada quien puede estar sin conexión, en total, en una pelea. */
export const AWAY_MS = 10_000;

export type Side = 0 | 1;
export interface Player {
  robot: Build;
  pintura: PaintId;
  apodo: Nickname;
}

export type ClientMessage =
  | ({ t: 'entrar'; version: number; reglas: number; pase?: string } & Player)
  /** Una letra de `encodeIntent` y el paso en que empieza. */
  | { t: 'orden'; o: string; n: number }
  | { t: 'aqui'; id: number }
  | { t: 'repetir' }
  | { t: 'rendirse' }
  | { t: 'revancha' };

export type EndReason = 'pelea' | 'rendirse' | 'desconexion' | 'tiempo';
export type ByeReason = 'version' | 'llena' | 'caducada' | 'rival' | 'mensaje';

export interface Start {
  t: 'inicio';
  lado: Side;
  pase: string;
  semilla: number;
  lugar: EnvironmentId;
  jugadores: [Player, Player];
  /** Lo que ya se jugó, en texto de `encodeInputs`, un lado y el otro. Vacío al empezar. */
  ordenes: [string, string];
  enMs: number;
}

export type ServerMessage =
  | { t: 'sala'; codigo: string }
  | { t: 'esperando'; pase: string }
  | Start
  /** Dos letras: lado 0 y lado 1. */
  | { t: 'paso'; n: number; o: string }
  | { t: 'huella'; n: number; h: number }
  | { t: 'aqui'; id: number }
  | { t: 'pausa'; lado: Side; quedanMs: number }
  | { t: 'sigue' }
  | { t: 'fin'; ganador: Side | -1; motivo: EndReason }
  | { t: 'revancha'; lado: Side }
  | { t: 'adios'; motivo: ByeReason };

/** Letras y números que no se confunden al leerlos. */
export const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const isCode = (v: unknown): v is string => typeof v === 'string' && /^[A-HJKMNP-Z2-9]{10}$/.test(v);

const isSource = (v: unknown): v is PartSource => typeof v === 'string' && Object.hasOwn(CATALOG, v);

/** El robot, comprobando que sus piezas existan (no que se hayan ganado). */
export function buildOf(raw: unknown): Build | null {
  const b = (raw && typeof raw === 'object' ? raw : {}) as Partial<Build>;
  const { carcasa, motores, llantas, cuchilla, laterales } = b;
  if (!isSource(carcasa) || !isSource(motores) || !isSource(llantas) || !isSource(cuchilla)) return null;
  if (laterales !== null && !SIDE_SOURCES.includes(laterales as SideSource)) return null;
  return { carcasa, motores, llantas, cuchilla, laterales: laterales as SideSource | null };
}

const whole = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;

function nicknameOf(raw: unknown): Nickname | null {
  if (!Array.isArray(raw) || raw.length !== 3) return null;
  const [noun, adjective, n] = raw as unknown[];
  return whole(noun, 0, NOUNS.length - 1) && whole(adjective, 0, ADJECTIVES.length - 1) && whole(n, 1, 99) ? [noun, adjective, n] : null;
}

/** null si es muy largo, está mal formado o nombra una pieza, pintura o apodo que no existe. */
export function parseClient(text: string): ClientMessage | null {
  if (text.length > 600) return null;
  let m: Record<string, unknown>;
  try {
    m = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!m || typeof m !== 'object') return null;
  switch (m.t) {
    case 'repetir':
    case 'rendirse':
    case 'revancha':
      return { t: m.t };
    case 'aqui':
      return typeof m.id === 'number' && Number.isFinite(m.id) ? { t: 'aqui', id: m.id } : null;
    case 'orden':
      return typeof m.o === 'string' && /^[a-t]$/.test(m.o) && whole(m.n, 0, MAX_ONLINE_STEPS * 2) ? { t: 'orden', o: m.o, n: m.n } : null;
    case 'entrar': {
      if (!whole(m.version, 0, 1e6) || !whole(m.reglas, 0, 1e6)) return null;
      if (m.pase !== undefined && (typeof m.pase !== 'string' || m.pase.length > 60)) return null;
      const robot = buildOf(m.robot);
      const apodo = nicknameOf(m.apodo);
      if (!robot || !apodo || typeof m.pintura !== 'string' || !Object.hasOwn(PAINTS, m.pintura)) return null;
      return { t: 'entrar', version: m.version, reglas: m.reglas, robot, apodo, pintura: m.pintura as PaintId, ...(m.pase ? { pase: m.pase } : {}) };
    }
    default:
      return null;
  }
}
