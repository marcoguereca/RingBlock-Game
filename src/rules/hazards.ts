import type { FallingHazard, Hazard, IceHazard, VanishingHazard } from '../data/environments';
import { isTile } from './arena';
import { blowRobots, launchRobotsAt, removeTiles, stunRobotsAt } from './match';
import { createSeededRandom } from './random';
import { DIR_VECTORS, type Cell, type Dir, type GameEvent, type MatchState } from './types';

// Peligros de los ambientes (versión 1.1). Solo en Arcade. Siempre avisan antes de pegar: sombra
// (cosas que caen) o brillo (casillas que desaparecen). Igual que el resto de rules/: sin 3D, sin
// reloj y con azar de semilla.

export interface HazardState {
  def: Hazard | null;
  rng: () => number;
  /** Paso del asalto en que empieza el próximo aviso. */
  nextAt: number;
  /** Casillas avisadas ahora (vacío si no hay aviso). */
  warning: Cell[];
  /** Paso en que el aviso actual se cumple. */
  strikeAt: number;
  /** Casillas que se volvieron lava y cuándo vuelven. */
  gone: { x: number; y: number; until: number }[];
  /** Último golpe, para el dibujo (por ejemplo, el tallo tirado). */
  lastStrike: { cells: Cell[]; at: number } | null;
  /** Viento: hacia dónde va a soplar (o sopló la última vez). */
  windDir: Dir | null;
  /** Hielo: casillas congeladas y cuándo se derriten. */
  iced: { x: number; y: number; until: number }[];
  /** Cajas apiladas en el piso y cuándo desaparecen. */
  blocks: { x: number; y: number; until: number }[];
}

export function createHazard(def: Hazard | null, seed: number): HazardState {
  return {
    def,
    rng: createSeededRandom(seed ^ 0x5bd1e995),
    nextAt: def ? def.startTicks : Infinity,
    warning: [],
    strikeAt: 0,
    gone: [],
    lastStrike: null,
    windDir: null,
    iced: [],
    blocks: [],
  };
}

/** Casillas que no se cuentan como "fuera del ring" aunque hoy no estén (lava que va a volver). */
export function isGone(h: HazardState, x: number, y: number): boolean {
  return h.gone.some((g) => g.x === x && g.y === y);
}

/** La orilla se cayó encima de una casilla de lava: ya no vuelve. */
export function forgetCells(h: HazardState, cells: readonly Cell[]): void {
  h.gone = h.gone.filter((g) => !cells.some((c) => c.x === g.x && c.y === g.y));
  h.iced = h.iced.filter((g) => !cells.some((c) => c.x === g.x && c.y === g.y));
  h.blocks = h.blocks.filter((g) => !cells.some((c) => c.x === g.x && c.y === g.y));
  h.warning = h.warning.filter((w) => !cells.some((c) => c.x === w.x && c.y === w.y));
}

/**
 * Avanza el peligro un paso. `clock` = pasos del asalto; `avoid` = casillas que ya parpadean por el
 * ring que se encoge (el peligro no las usa).
 */
export function stepHazard(h: HazardState, match: MatchState, clock: number, avoid: readonly Cell[] = []): GameEvent[] {
  const events: GameEvent[] = [];
  const def = h.def;
  if (!def || match.phase === 'over') return events;

  // La lava se enfría: las casillas vuelven.
  const back = h.gone.filter((g) => clock >= g.until);
  if (back.length) {
    h.gone = h.gone.filter((g) => clock < g.until);
    for (const c of back) match.arena.tiles[c.y][c.x] = true;
    events.push({ type: 'hazardRestore', cells: back.map(({ x, y }) => ({ x, y })) });
  }

  // Las cajas apiladas se quitan.
  const cleared = h.blocks.filter((g) => clock >= g.until);
  if (cleared.length) {
    h.blocks = h.blocks.filter((g) => clock < g.until);
    events.push({ type: 'blocksGone', cells: cleared.map(({ x, y }) => ({ x, y })) });
  }

  // El hielo se derrite.
  if (h.iced.length) h.iced = h.iced.filter((g) => clock < g.until);

  if (h.warning.length === 0 && clock >= h.nextAt) {
    let cells: Cell[];
    if (def.kind === 'wind') {
      h.windDir = (['up', 'down', 'left', 'right'] as const)[Math.floor(h.rng() * 4)];
      cells = downwindEdge(match, h.windDir, avoid);
    } else if (def.kind === 'ice') cells = pickPatch(h, match, def, avoid);
    else if (def.kind === 'falling') cells = pickLine(h, match, def, [...avoid, ...h.blocks]);
    else cells = pickCells(h, match, def, avoid);
    h.nextAt = clock + def.everyTicks;
    if (cells.length) {
      h.warning = cells;
      h.strikeAt = clock + def.warnTicks;
      events.push({ type: 'hazardWarn', kind: def.kind, cells: cells.map((c) => ({ ...c })), ...(def.kind === 'wind' && h.windDir ? { dir: h.windDir } : {}) });
    }
  }

  if (h.warning.length && clock >= h.strikeAt) {
    const cells = h.warning;
    h.warning = [];
    h.lastStrike = { cells, at: clock };
    const strike: GameEvent = { type: 'hazardStrike', kind: def.kind, cells: cells.map((c) => ({ ...c })), ...(def.kind === 'wind' && h.windDir ? { dir: h.windDir } : {}) };
    if (def.kind === 'wind') {
      events.push(strike, ...blowRobots(match, h.windDir ?? 'right', def.cells));
    } else if (def.kind === 'ice') {
      for (const c of cells) if (isTile(match.arena, c.x, c.y)) h.iced.push({ x: c.x, y: c.y, until: clock + def.iceTicks });
      events.push(strike);
    } else if (def.kind === 'falling') {
      if (def.blockTicks) {
        events.push(strike, ...launchRobotsAt(match, cells, def.stunTicks, (n) => Math.floor(h.rng() * n)));
        const busy = (c: Cell) => match.robots.some((r) => r.mode !== 'falling' && r.mode !== 'out' && r.x === c.x && r.y === c.y);
        for (const c of cells) if (isTile(match.arena, c.x, c.y) && !busy(c)) h.blocks.push({ x: c.x, y: c.y, until: clock + def.blockTicks });
      } else events.push(strike, ...stunRobotsAt(match, cells, def.stunTicks));
    } else {
      const still = cells.filter((c) => isTile(match.arena, c.x, c.y));
      for (const c of still) h.gone.push({ x: c.x, y: c.y, until: clock + def.goneTicks });
      events.push(...removeTiles(match, still, strike));
    }
  }

  match.ice = h.iced.map(({ x, y }) => ({ x, y }));
  match.blocks = h.blocks.map(({ x, y }) => ({ x, y }));
  match.danger = [...h.warning, ...match.ice].map((c) => ({ x: c.x, y: c.y }));
  return events;
}

// --- Elegir dónde pega ---------------------------------------------------------------------------

/** Robot en pie al azar: la mitad de las veces el peligro apunta cerca de alguien. */
function target(h: HazardState, match: MatchState): Cell | null {
  const standing = match.robots.filter((r) => r.mode !== 'falling' && r.mode !== 'out');
  if (!standing.length || h.rng() < 0.5) return null;
  const r = standing[Math.floor(h.rng() * standing.length)];
  return { x: r.x, y: r.y };
}

function usable(match: MatchState, avoid: readonly Cell[], x: number, y: number): boolean {
  return isTile(match.arena, x, y) && !avoid.some((a) => a.x === x && a.y === y);
}

/** Cosas que caen: una fila (o columna) de `length` casillas, todas dentro del ring. */
function pickLine(h: HazardState, match: MatchState, def: FallingHazard, avoid: readonly Cell[]): Cell[] {
  const lines: Cell[][] = [];
  const { width, height } = match.arena;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
      ]) {
        const line: Cell[] = [];
        for (let i = 0; i < def.length; i++) line.push({ x: x + dx * i, y: y + dy * i });
        if (line.every((c) => usable(match, avoid, c.x, c.y))) lines.push(line);
      }
    }
  }
  if (!lines.length) return [];
  const t = target(h, match);
  const near = t ? lines.filter((l) => l.some((c) => c.x === t.x && c.y === t.y)) : [];
  const pool = near.length ? near : lines;
  return pool[Math.floor(h.rng() * pool.length)];
}

/** Casillas que desaparecen: `cells` casillas sueltas, sin tocar la orilla. */
function pickCells(h: HazardState, match: MatchState, def: VanishingHazard, avoid: readonly Cell[]): Cell[] {
  const { arena } = match;
  const inner: Cell[] = [];
  for (let y = 0; y < arena.height; y++) {
    for (let x = 0; x < arena.width; x++) {
      if (!usable(match, avoid, x, y)) continue;
      // Sin orilla: todas sus vecinas existen (o son lava que va a volver).
      const around = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].every(([dx, dy]) => isTile(arena, x + dx, y + dy) || isGone(h, x + dx, y + dy));
      if (around) inner.push({ x, y });
    }
  }
  const out: Cell[] = [];
  const t = target(h, match);
  if (t) {
    const close = inner.filter((c) => Math.abs(c.x - t.x) + Math.abs(c.y - t.y) <= 1);
    if (close.length) out.push(close[Math.floor(h.rng() * close.length)]);
  }
  while (out.length < def.cells) {
    const pool = inner.filter((c) => !out.some((o) => o.x === c.x && o.y === c.y));
    if (!pool.length) break;
    out.push(pool[Math.floor(h.rng() * pool.length)]);
  }
  return out;
}

/** Viento: casillas de la orilla hacia donde va a soplar (de ahí te saca la ráfaga). */
function downwindEdge(match: MatchState, dir: Dir, avoid: readonly Cell[]): Cell[] {
  const { arena } = match;
  const v = DIR_VECTORS[dir];
  const out: Cell[] = [];
  for (let y = 0; y < arena.height; y++)
    for (let x = 0; x < arena.width; x++)
      if (usable(match, avoid, x, y) && !isTile(arena, x + v.dx, y + v.dy)) out.push({ x, y });
  return out;
}

/** Hielo: una mancha rectangular dentro del ring (puede tocar la orilla). */
function pickPatch(h: HazardState, match: MatchState, def: IceHazard, avoid: readonly Cell[]): Cell[] {
  const { arena } = match;
  const flip = h.rng() < 0.5;
  const w = flip ? def.height : def.width;
  const ht = flip ? def.width : def.height;
  const patches: Cell[][] = [];
  for (let y = 0; y + ht <= arena.height; y++)
    for (let x = 0; x + w <= arena.width; x++) {
      const p: Cell[] = [];
      for (let j = 0; j < ht; j++) for (let i = 0; i < w; i++) p.push({ x: x + i, y: y + j });
      if (p.every((c) => usable(match, avoid, c.x, c.y))) patches.push(p);
    }
  if (!patches.length) return [];
  const t = target(h, match);
  // Cerca de alguien, pero no justo debajo: que alcance a ver la escarcha y decidir.
  const near = t ? patches.filter((p) => p.some((c) => Math.abs(c.x - t.x) + Math.abs(c.y - t.y) === 1) && !p.some((c) => c.x === t.x && c.y === t.y)) : [];
  const pool = near.length ? near : patches;
  return pool[Math.floor(h.rng() * pool.length)];
}
