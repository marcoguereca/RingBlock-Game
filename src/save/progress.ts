import { PAINT_ORDER, type PaintId } from '../data/paints';
import { ROBOT_ORDER, type RobotId } from '../data/robots';
import { DROPS, isOriginal, PART_SOURCES, RIVAL_IDS, SLOTS, STARTER, stockBuild, type Build, type PartSource, type RivalId, type SideSource, type Slot } from '../data/parts';
import type { EnvironmentId } from '../data/environments';
import { isSkin, SKIN_IDS, SKIN_PIECES, type SkinId, type SkinPiece } from '../data/skins';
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
  /** Victorias contra cada rival (tope: sus piezas). De aquí salen las piezas ganadas. */
  wins: Record<RivalId, number>;
  /** Cómo está armado cada robot en el taller (los rivales, cuando ya los tienes completos). */
  builds: Record<PartSource, Build>;
  /** Combinaciones guardadas con nombre. */
  saved: Combo[];
  /** Lo ganado de cada skin del reto semanal. */
  skins: Record<SkinId, SkinPiece[]>;
  /** Tutorial: 0 = no visto, 1 = visto, 2 = completado (con las cuchillas de estreno). */
  tutorial: TutorialState;
  /** Mejores marcas de la sala de espera: casillas pintadas y pasos aguantados. 0 = sin marca. */
  waitBest: { paint: number; falling: number };
}

export type TutorialState = 0 | 1 | 2;

export interface Combo {
  id: number;
  name: string;
  build: Build;
  paint: PaintId;
}

/** Un robot que se puede elegir: uno del catálogo o una combinación guardada. */
export type FighterId = PartSource | `c:${number}`;

export const MAX_COMBOS = 12;
export const MAX_NAME = 16;

export const PROGRESS_KEY = 'ringblock.progress';
export const PROGRESS_VERSION = 1;

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

/** Como viene: los rivales que usan cuchillas laterales las traen puestas. */
function defaultBuild(id: PartSource): Build {
  return stockBuild(id, !!RIVALS.find((r) => r.id === id)?.blades);
}

/** ¿Se puede armar y llevar a cualquier pelea? Un rival, solo con todas sus piezas. */
export function isUsable(p: Progress, id: FighterId): boolean {
  if (id.startsWith('c:')) return !!comboOf(p, id);
  const source = id as PartSource;
  if (isSkin(source)) return false; // una skin no es un robot: sus piezas se montan en otro
  return isOriginal(source) || p.wins[source] >= DROPS[source].length;
}

export function comboOf(p: Progress, id: FighterId): Combo | undefined {
  return id.startsWith('c:') ? p.saved.find((c) => `c:${c.id}` === id) : undefined;
}

const withCombo = (p: Progress, id: number, change: Partial<Combo>): Progress => ({ ...p, saved: p.saved.map((c) => (c.id === id ? { ...c, ...change } : c)) });

/** Guarda cómo está armado `from`. Con un nombre repetido, lo reemplaza. */
export function saveCombo(p: Progress, name: string, from: FighterId): { progress: Progress; id: FighterId | null } {
  const clean = name.trim().slice(0, MAX_NAME);
  const source = comboOf(p, from);
  if (!clean || !isUsable(p, from)) return { progress: p, id: null };
  const build = { ...(source?.build ?? p.builds[from as PartSource]) };
  const paint = source?.paint ?? (p.paints as Record<string, PaintId>)[from] ?? 'original';
  const same = p.saved.find((c) => c.name === clean);
  if (same) return { progress: withCombo(p, same.id, { build, paint }), id: `c:${same.id}` };
  if (p.saved.length >= MAX_COMBOS) return { progress: p, id: null };
  const id = Math.max(0, ...p.saved.map((c) => c.id)) + 1;
  return { progress: { ...p, saved: [...p.saved, { id, name: clean, build, paint }] }, id: `c:${id}` };
}

export function deleteCombo(p: Progress, id: FighterId): Progress {
  return { ...p, saved: p.saved.filter((c) => `c:${c.id}` !== id) };
}

/** Casillas del ring clásico: no se puede pintar más que eso. */
const RING_TILES = 69;

export function newProgress(): Progress {
  return {
    beaten: 0,
    paints: { brick: 'original', speedy: 'original', titan: 'original' },
    wins: Object.fromEntries(RIVAL_IDS.map((id) => [id, 0])) as Record<RivalId, number>,
    builds: Object.fromEntries(PART_SOURCES.map((id) => [id, defaultBuild(id)])) as Record<PartSource, Build>,
    saved: [],
    skins: newSkins(),
    tutorial: 0,
    waitBest: { paint: 0, falling: 0 },
  };
}

/** Anota el tutorial. Nunca baja: las cuchillas ganadas no se pierden. */
export function markTutorial(p: Progress, state: TutorialState): Progress {
  return state > p.tutorial ? { ...p, tutorial: state } : p;
}

/** Anota una marca de la sala de espera. Solo suben. */
export function recordWait(p: Progress, game: 'paint' | 'falling', value: number): Progress {
  return value > p.waitBest[game] ? { ...p, waitBest: { ...p.waitBest, [game]: value } } : p;
}

const newSkins = () => Object.fromEntries(SKIN_IDS.map((id) => [id, [] as SkinPiece[]])) as Record<SkinId, SkinPiece[]>;

/** Suma una pieza de skin (si ya se tenía, no cambia nada). */
export function grantSkin(p: Progress, skin: SkinId, piece: SkinPiece): Progress {
  if (p.skins[skin].includes(piece)) return p;
  return { ...p, skins: { ...p.skins, [skin]: [...p.skins[skin], piece] } };
}

/**
 * ¿Ya se puede montar esa pieza? Las de Brick, Speedy y Titan son libres, salvo sus cuchillas
 * laterales, que se abren al vencer a Ryu. Las de rival, según las veces que lo has vencido.
 */
export function owns(p: Progress, source: SideSource, slot: Slot): boolean {
  if (source === STARTER) return slot === 'laterales' && p.tutorial === 2;
  if (isOriginal(source)) return slot !== 'laterales' || p.wins.ryu > 0;
  if (isSkin(source)) return p.skins[source].includes(slot);
  return DROPS[source].slice(0, p.wins[source]).includes(slot);
}

/** Piezas de rival ganadas y cuántas hay. */
export function partCount(p: Progress): { owned: number; total: number } {
  return {
    owned: RIVAL_IDS.reduce((n, id) => n + p.wins[id], 0),
    total: RIVAL_IDS.reduce((n, id) => n + DROPS[id].length, 0),
  };
}

/** Monta una pieza ganada (`null` quita las cuchillas laterales). */
export function setPart(p: Progress, robot: FighterId, slot: Slot, source: SideSource | null): Progress {
  if (!isUsable(p, robot) || (source === null ? slot !== 'laterales' : !owns(p, source, slot))) return p;
  const combo = comboOf(p, robot);
  if (combo) return withCombo(p, combo.id, { build: { ...combo.build, [slot]: source } });
  const id = robot as PartSource;
  return { ...p, builds: { ...p.builds, [id]: { ...p.builds[id], [slot]: source } } };
}

/** «Como venía»: el robot vuelve a sus piezas. Una combinación no tiene a qué volver. */
export function resetBuild(p: Progress, robot: FighterId): Progress {
  if (robot.startsWith('c:')) return p;
  const id = robot as PartSource;
  return { ...p, builds: { ...p.builds, [id]: defaultBuild(id) } };
}

/** Pinturas disponibles: la original y la de cada rival vencido. */
export function unlockedPaints(p: Progress): PaintId[] {
  const won = new Set(RIVALS.slice(0, p.beaten).map((r) => r.paint));
  for (const skin of SKIN_IDS) {
    if (p.skins[skin].includes('pintura')) won.add(skin);
    if (p.skins[skin].includes('estandarte')) won.add(`${skin}-estandarte`);
  }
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
  if (r.tutorial === 1 || r.tutorial === 2) out.tutorial = r.tutorial;
  const best = (r.waitBest && typeof r.waitBest === 'object' ? r.waitBest : {}) as Record<string, unknown>;
  const mark = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
  out.waitBest = { paint: Math.min(RING_TILES, mark(best.paint)), falling: mark(best.falling) };
  // Cada rival ya vencido cuenta al menos una victoria (así llegan los guardados de la 1.2).
  const wins = record(r.wins);
  RIVAL_IDS.forEach((id, i) => {
    if (i >= out.beaten) return;
    const n = wins[id];
    out.wins[id] = Math.min(DROPS[id].length, Math.max(1, typeof n === 'number' && Number.isFinite(n) ? Math.floor(n) : 1));
  });
  const skins = record(r.skins);
  for (const id of SKIN_IDS) {
    const list = Array.isArray(skins[id]) ? (skins[id] as unknown[]) : [];
    out.skins[id] = SKIN_PIECES.filter((piece) => list.includes(piece));
  }
  const unlocked = unlockedPaints(out);
  const paints = record(r.paints);
  for (const id of ROBOT_ORDER) {
    const p = paints[id];
    if (typeof p === 'string' && unlocked.includes(p as PaintId)) out.paints[id] = p as PaintId;
  }
  const builds = record(r.builds);
  const oldBlades = record(r.blades);
  const clean = (into: Build, saved: Record<string, unknown>) => {
    for (const slot of SLOTS) {
      const source = saved[slot] as SideSource;
      if ((source === STARTER || PART_SOURCES.includes(source)) && owns(out, source, slot)) Object.assign(into, { [slot]: source });
      else if (slot === 'laterales' && saved[slot] === null) into.laterales = null;
    }
    return into;
  };
  for (const id of PART_SOURCES) if (isUsable(out, id)) clean(out.builds[id], record(builds[id]));
  // Las cuchillas puestas en la 1.2 se conservan si ya se venció a Ryu.
  for (const id of ROBOT_ORDER) if (!r.builds && oldBlades[id] === true && owns(out, id, 'laterales')) out.builds[id].laterales = id;
  for (const raw of Array.isArray(r.saved) ? r.saved : []) {
    const c = record(raw);
    const id = c.id;
    const name = typeof c.name === 'string' ? c.name.trim().slice(0, MAX_NAME) : '';
    if (typeof id !== 'number' || !Number.isInteger(id) || id < 1 || !name || out.saved.some((x) => x.id === id) || out.saved.length >= MAX_COMBOS) continue;
    const paint = unlocked.includes(c.paint as PaintId) ? (c.paint as PaintId) : 'original';
    out.saved.push({ id, name, paint, build: clean(stockBuild('brick'), record(c.build)) });
  }
  return out;
}

const record = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;

/**
 * Victoria contra el rival `index`: da la pieza que le falta soltar y, si es el que sigue en la
 * escalera, avanza el torneo y da su pintura.
 */
export function recordWin(p: Progress, index: number): { progress: Progress; newPaint: PaintId | null; part: Slot | null } {
  const rival = index <= p.beaten ? RIVALS[index] : undefined;
  if (!rival) return { progress: p, newPaint: null, part: null };
  const advance = index === p.beaten;
  const part = DROPS[rival.id][p.wins[rival.id]] ?? null;
  if (!advance && !part) return { progress: p, newPaint: null, part: null };
  const wins = part ? { ...p.wins, [rival.id]: p.wins[rival.id] + 1 } : p.wins;
  return {
    progress: { ...p, wins, beaten: p.beaten + (advance ? 1 : 0) },
    newPaint: advance ? rival.paint : null,
    part,
  };
}

export function setPaint(p: Progress, robot: FighterId, paint: PaintId): Progress {
  if (!unlockedPaints(p).includes(paint)) return p;
  const combo = comboOf(p, robot);
  if (combo) return withCombo(p, combo.id, { paint });
  if (!(ROBOT_ORDER as FighterId[]).includes(robot)) return p;
  return { ...p, paints: { ...p.paints, [robot]: paint } };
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
