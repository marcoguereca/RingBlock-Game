import { PAINT_ORDER, type PaintId } from '../data/paints';
import { ROBOT_ORDER, type RobotId } from '../data/robots';
import type { EnvironmentId } from '../data/environments';
import { RIVALS, type Phase } from '../data/tournament';

// Progreso del torneo, guardado en el navegador (localStorage) con número de versión
// (ARQUITECTURA.md, decisión 20). Si falta o está dañado, se empieza de cero sin romper el juego.

export interface Progress {
  /**
   * Cuántos rivales del torneo has vencido: siempre se vencen en orden, primero Japón y luego
   * México (ver RIVALS). Un guardado de la 1.0 (0 a 5) sirve tal cual: con 5, México ya está abierto.
   */
  beaten: number;
  /** Pintura elegida para cada robot. */
  paints: Record<RobotId, PaintId>;
  /** Cuchillas laterales instaladas en el garaje, por robot. */
  blades: Record<RobotId, boolean>;
}

export const PROGRESS_KEY = 'ringblock.progress';
export const PROGRESS_VERSION = 1;

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export function newProgress(): Progress {
  return {
    beaten: 0,
    paints: { brick: 'original', speedy: 'original', titan: 'original' },
    blades: { brick: false, speedy: false, titan: false },
  };
}

/** Pinturas disponibles: la original y la de cada rival vencido. */
export function unlockedPaints(p: Progress): PaintId[] {
  const won = new Set(RIVALS.slice(0, p.beaten).map((r) => r.paint));
  return PAINT_ORDER.filter((id) => id === 'original' || won.has(id));
}

/** Lugares para 1 y 2 jugadores: el mar siempre, más los de los rivales ya vencidos en el torneo. */
export function unlockedEnvironments(p: Progress): EnvironmentId[] {
  const out: EnvironmentId[] = ['mar'];
  for (const r of RIVALS.slice(0, p.beaten)) if (!out.includes(r.environment)) out.push(r.environment);
  return out;
}

export function isChampion(p: Progress): boolean {
  return p.beaten >= RIVALS.length;
}

/** ¿Ya se puede entrar a esa fase? (Japón siempre; México al vencer al último de Japón.) */
export function isPhaseOpen(p: Progress, phase: Phase): boolean {
  return p.beaten >= phase.from;
}

/** Rivales vencidos dentro de una fase. */
export function phaseBeaten(p: Progress, phase: Phase): number {
  return Math.max(0, Math.min(phase.planned, p.beaten - phase.from));
}

/** Limpia cualquier objeto y devuelve un progreso válido (una pintura no ganada vuelve a "original"). */
export function sanitizeProgress(raw: unknown): Progress {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out = newProgress();
  if (typeof r.beaten === 'number' && Number.isFinite(r.beaten)) {
    out.beaten = Math.min(RIVALS.length, Math.max(0, Math.floor(r.beaten)));
  }
  const unlocked = unlockedPaints(out);
  const paints = (r.paints && typeof r.paints === 'object' ? r.paints : {}) as Record<string, unknown>;
  for (const id of ROBOT_ORDER) {
    const p = paints[id];
    if (typeof p === 'string' && unlocked.includes(p as PaintId)) out.paints[id] = p as PaintId;
  }
  const blades = (r.blades && typeof r.blades === 'object' ? r.blades : {}) as Record<string, unknown>;
  for (const id of ROBOT_ORDER) out.blades[id] = blades[id] === true;
  return out;
}

/** Victoria contra el rival `index`. Solo el rival que sigue en la escalera hace avanzar el torneo. */
export function recordWin(p: Progress, index: number): { progress: Progress; newPaint: PaintId | null } {
  if (index !== p.beaten || index >= RIVALS.length) return { progress: p, newPaint: null };
  return { progress: { ...p, paints: { ...p.paints }, beaten: p.beaten + 1 }, newPaint: RIVALS[index].paint };
}

export function setPaint(p: Progress, robot: RobotId, paint: PaintId): Progress {
  if (!unlockedPaints(p).includes(paint)) return p;
  return { ...p, paints: { ...p.paints, [robot]: paint } };
}

/** Instalar o quitar las cuchillas laterales de un robot (no hay que ganarlas). */
export function setBlades(p: Progress, robot: RobotId, on: boolean): Progress {
  return { ...p, blades: { ...p.blades, [robot]: on } };
}

export function loadProgress(storage: StorageLike | null): Progress {
  try {
    const text = storage?.getItem(PROGRESS_KEY);
    if (!text) return newProgress();
    const data = JSON.parse(text) as { version?: unknown; progress?: unknown };
    // Versión 1 es la única por ahora. Versiones futuras se convertirán aquí antes de limpiar.
    return sanitizeProgress(data?.progress);
  } catch {
    return newProgress();
  }
}

export function saveProgress(storage: StorageLike | null, p: Progress): void {
  try {
    storage?.setItem(PROGRESS_KEY, JSON.stringify({ version: PROGRESS_VERSION, progress: sanitizeProgress(p) }));
  } catch {
    // Sin espacio o modo privado: el progreso sigue en memoria mientras el juego esté abierto.
  }
}
