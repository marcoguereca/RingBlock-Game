import { isTile } from '../rules/arena';
import { bladeCells } from '../rules/match';
import { createSeededRandom } from '../rules/random';
import { isEdge } from '../rules/spawn';
import { DIR_VECTORS, NO_INTENT, type Arena, type Cell, type Dir, type Intent, type MatchState, type RobotState } from '../rules/types';

// Cerebro de la computadora. Solo LEE el estado de la pelea y devuelve una intención, igual que el
// teclado: no mueve robots ni hace trampa. Sin 3D, sin reloj y con azar de semilla, para que se
// pueda probar y, en el futuro, correr en el servidor.

export interface AiKnobs {
  /** Pasos entre decisiones: más = reacciona más lento. */
  reactionTicks: number;
  /** 0..1: qué tanto busca embestir y chocar. */
  aggression: number;
  /** 0..1: probabilidad de equivocarse de dirección en una decisión. */
  mistakeRate: number;
  /** 0..1: qué tanto evita pararse en la orilla. */
  edgeCaution: number;
  /** 0..1: probabilidad de esquivar una embestida que viene hacia él. */
  dodge: number;
  /** 0..1: cuánto llena la carga antes de soltar (0 = lo mínimo, 1 = lo máximo). */
  chargeFill: number;
  /** 0..1: qué tanto aprovecha que el rival está cargando (quieto) para atacarlo por donde no apunta. */
  counter?: number;
}

export interface AiBrain {
  readonly robot: number;
  readonly knobs: AiKnobs;
  rng: () => number;
  cooldown: number;
  /** Pasos de carga a los que va a soltar la embestida actual. */
  chargeTarget: number;
  /** Pasos que lleva cargando sin tener al rival enfrente. */
  chargeWaiting: number;
  /** Pasos sin contacto: entre más tiempo pasa, más se impacienta y ataca. */
  quiet: number;
}

/** A los 8 segundos sin contacto la computadora está totalmente impaciente. */
const PATIENCE_TICKS = 30 * 8;

const DIRS: Dir[] = ['up', 'down', 'left', 'right'];
const PERP: Record<Dir, Dir[]> = { up: ['left', 'right'], down: ['left', 'right'], left: ['up', 'down'], right: ['up', 'down'] };
const OPP: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

export function createBrain(robot: number, knobs: AiKnobs, seed: number): AiBrain {
  return { robot, knobs, rng: createSeededRandom(seed), cooldown: 0, chargeTarget: 0, chargeWaiting: 0, quiet: 0 };
}

/** Lo que la computadora "aprieta" en este paso. */
export function think(brain: AiBrain, state: MatchState): Intent {
  const me = state.robots[brain.robot];
  if (!me || state.phase === 'over') return NO_INTENT;
  const others = state.robots.filter((r) => r.id !== brain.robot && r.mode !== 'out' && r.mode !== 'falling');
  // Con varios rivales: primero el que le está cargando de frente; si no, el que tiene más cerca
  // (en empate, el siguiente en la ronda, para que no todos vayan contra el jugador 1).
  const turn = (r: RobotState) => (r.id - me.id + state.robots.length) % state.robots.length;
  const foe =
    others.find((r) => r.mode === 'charging' && r.chargeHeld && inLane(r, me, r.facing)) ??
    others.sort((a, c) => distance(me, a) - distance(me, c) || turn(a) - turn(c))[0];
  if (!foe) return NO_INTENT;

  const contact = (r: RobotState) => r.mode === 'pushed' || r.mode === 'bumping' || r.mode === 'dashing';
  brain.quiet = contact(me) || contact(foe) ? 0 : brain.quiet + 1;

  // Las cajas apiladas: para decidir, esas casillas no existen (no se rueda ni se embiste por ahí).
  const arena = withoutBlocks(state);
  if (me.mode === 'charging') return keepCharging(brain, state, arena, me, foe);

  // Entre decisiones no aprieta nada (así rueda de casilla en casilla, no de corrido).
  if (brain.cooldown > 0) {
    brain.cooldown--;
    return NO_INTENT;
  }
  if (me.mode !== 'idle' && me.mode !== 'teetering') return NO_INTENT;
  brain.cooldown = brain.knobs.reactionTicks;
  const { rng } = brain;
  const impatience = Math.min(1, brain.quiet / PATIENCE_TICKS);
  const knobs: AiKnobs = {
    ...brain.knobs,
    aggression: brain.knobs.aggression + (1 - brain.knobs.aggression) * impatience,
    edgeCaution: brain.knobs.edgeCaution * (1 - 0.6 * impatience),
  };

  // Tambaleándose en la orilla: regresar hacia adentro (si no se distrae).
  if (me.mode === 'teetering') {
    if (rng() < knobs.mistakeRate * 3) return NO_INTENT;
    return press(OPP[me.teeterDir]);
  }

  const danger = state.danger;

  // Peligro del ambiente: si estoy en una casilla avisada, salirme (los cuidadosos casi siempre).
  if (danger.length && onCell(danger, me) && rng() < 0.35 + 0.6 * knobs.edgeCaution) {
    const away = DIRS.filter((d) => safeStep(arena, me, d, foe, 0, danger));
    const any = away.length ? away : DIRS.filter((d) => safeStep(arena, me, d, foe, 1, danger));
    if (any.length) return press(any[Math.floor(rng() * any.length)]);
  }

  // Error: una dirección cualquiera.
  if (rng() < knobs.mistakeRate) return press(DIRS[Math.floor(rng() * 4)]);

  const line = sight(state, arena, me, foe);

  // Esquivar: el rival está cargando y me apunta.
  if (foe.mode === 'charging' && foe.chargeHeld && inLane(foe, me, foe.facing) && rng() < knobs.dodge) {
    // Con cuchillas su embestida mide 3 casillas de ancho: hay que irse hacia el lado que más aleja.
    const out = (d: Dir) => offLane(foe, after(me, d), foe.facing);
    const free = (d: Dir) => !others.some((o) => o.x === after(me, d).x && o.y === after(me, d).y);
    const open = PERP[foe.facing].filter((d) => safeStep(arena, me, d, foe, 1, danger) && free(d) && out(d) > offLane(foe, me, foe.facing));
    const best = Math.max(...open.map(out));
    const side = open.filter((d) => out(d) === best);
    if (side.length) return press(side[Math.floor(rng() * side.length)]);
  }

  // Contraataque: mientras el rival carga no se mueve. Si no me apunta, ir por él.
  if (knobs.counter && foe.mode === 'charging' && !inLane(foe, me, foe.facing) && rng() < knobs.counter) {
    const range = me.stats.dashRange + state.mode.dashRangeExtra;
    if (line && distance(me, foe) === 1) return press(line);
    if (line && distance(me, foe) <= range && dashIsSafe(arena, me, line, null, range)) {
      brain.chargeTarget = Math.round(me.stats.chargeMinTicks * state.mode.chargeTimeMult);
      brain.chargeWaiting = 0;
      return { move: line, movePressed: true, charge: true };
    }
    // Acercarse sin ponerse delante de su pala.
    const flank = DIRS.filter((d) => {
      return safeStep(arena, me, d, foe, 0, danger) && !inLane(foe, after(me, d), foe.facing);
    }).sort((a, b) => distAfter(me, a, foe) - distAfter(me, b, foe));
    if (flank.length) return press(flank[0]);
  }

  // Acorralado: el rival me tiene en línea y detrás de mí está la orilla. Salirme de la línea.
  const threat = lineTo(foe, me) ?? DIRS.find((d) => inLane(foe, me, d));
  if (threat && distance(me, foe) <= foe.stats.dashRange + state.mode.dashRangeExtra + 1 && edgeBehind(arena, me, threat, 3)) {
    if (rng() < knobs.edgeCaution * 0.9) {
      const side = PERP[threat].filter((d) => safeStep(arena, me, d, foe, 0, danger));
      const any = side.length ? side : PERP[threat].filter((d) => safeStep(arena, me, d, foe, 1, danger));
      if (any.length) return press(any[Math.floor(rng() * any.length)]);
    }
  }

  // Orilla: si estoy en la orilla y el rival está cerca, alejarme hacia el centro.
  if (isEdge(arena, me.x, me.y) && rng() < knobs.edgeCaution) {
    const inward = towardCenter(arena, me).filter((d) => safeStep(arena, me, d, foe, 0, danger));
    if (inward.length && distance(me, foe) > 1) return press(inward[0]);
  }

  // Embestir: el rival está en línea, a más de una casilla, y el camino no me tira del ring.
  const dist = distance(me, foe);
  if (line && dist >= 2 && dist <= me.stats.dashRange + state.mode.dashRangeExtra && rng() < knobs.aggression) {
    // Con cuidado: todo el recorrido dentro del ring (por si el rival se quita). Sin cuidado: basta con que el rival esté en el camino.
    const strict = rng() < knobs.edgeCaution;
    // Los más cuidadosos además quieren una casilla de sobra al final, para no quedar en la orilla.
    const margin = knobs.edgeCaution >= 0.95 ? 1 : 0;
    if (dashIsSafe(arena, me, line, strict ? null : foe, me.stats.dashRange + state.mode.dashRangeExtra, margin)) {
      const min = Math.round(me.stats.chargeMinTicks * state.mode.chargeTimeMult);
      const max = Math.round(me.stats.chargeMaxTicks * state.mode.chargeTimeMult);
      brain.chargeTarget = Math.round(min + (max - min) * knobs.chargeFill * (0.7 + 0.6 * rng()));
      brain.chargeWaiting = 0;
      return { move: line, movePressed: true, charge: true };
    }
  }

  // Chocar: el rival está pegado y enfrente.
  if (line && dist === 1 && rng() < 0.4 + knobs.aggression * 0.6) return press(line);

  // Acercarse a la casilla "de atrás" del rival (del lado del centro), para empujarlo hacia afuera.
  const target = behind(arena, foe);
  const options = DIRS.filter((d) => safeStep(arena, me, d, foe, knobs.edgeCaution > rng() ? 0 : 1, danger)).sort(
    (a, b) => distAfter(me, a, target) - distAfter(me, b, target),
  );
  if (options.length) return press(options[0]);
  return NO_INTENT;
}

function keepCharging(brain: AiBrain, state: MatchState, arena: Arena, me: RobotState, foe: RobotState): Intent {
  const range = me.stats.dashRange + state.mode.dashRangeExtra;
  const line = sight(state, arena, me, foe);
  const aim = line && distance(me, foe) <= range + 1 ? line : null;
  if (aim) brain.chargeWaiting = 0;
  else brain.chargeWaiting++;

  const max = Math.round(me.stats.chargeMaxTicks * state.mode.chargeTimeMult);
  const ready = me.charge >= Math.min(brain.chargeTarget, max);
  if (aim && ready && dashIsSafe(arena, me, aim, brain.knobs.edgeCaution >= 0.8 ? null : foe, range)) {
    return { move: null, movePressed: false, charge: false };
  }
  // Voltear hacia el rival, salvo que ahí una cuchilla quedaría en el vacío.
  if (aim && bladesInside(arena, me, me, aim)) return { move: aim, movePressed: false, charge: true };

  // El rival se salió de la línea: seguir cargando un rato y, si no vuelve, soltar hacia donde sea seguro.
  if (brain.chargeWaiting > brain.knobs.reactionTicks * 3 && me.charge >= Math.round(me.stats.chargeMinTicks * state.mode.chargeTimeMult)) {
    const safe = DIRS.find((d) => dashIsSafe(arena, me, d, null, range));
    if (safe && safe !== me.facing) return { move: safe, movePressed: false, charge: true }; // primero voltear
    if (safe) return NO_INTENT; // soltar
  }
  return { move: null, movePressed: false, charge: true };
}

// --- Ayudas de casillas ------------------------------------------------------------------------

function withoutBlocks(state: MatchState): Arena {
  if (!state.blocks.length) return state.arena;
  const tiles = state.arena.tiles.map((row) => row.slice());
  for (const c of state.blocks) tiles[c.y][c.x] = false;
  return { ...state.arena, tiles };
}

/** Como lineTo, pero sin línea si hay cajas en medio. */
function sight(state: MatchState, arena: Arena, a: { x: number; y: number }, b: { x: number; y: number }): Dir | null {
  const d = lineTo(a, b);
  if (!d || !state.blocks.length) return d;
  const v = DIR_VECTORS[d];
  for (let i = 1; i < distance(a, b); i++) if (!isTile(arena, a.x + v.dx * i, a.y + v.dy * i)) return null;
  return d;
}

function onCell(cells: readonly Cell[], p: { x: number; y: number }): boolean {
  return cells.some((c) => c.x === p.x && c.y === p.y);
}

function press(dir: Dir): Intent {
  return { move: dir, movePressed: true, charge: false };
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/** Dirección en línea recta hacia el otro, o null si no están en la misma fila o columna. */
function lineTo(a: { x: number; y: number }, b: { x: number; y: number }): Dir | null {
  if (a.x === b.x && a.y !== b.y) return b.y < a.y ? 'up' : 'down';
  if (a.y === b.y && a.x !== b.x) return b.x < a.x ? 'left' : 'right';
  return null;
}

function after(p: { x: number; y: number }, d: Dir): { x: number; y: number } {
  return { x: p.x + DIR_VECTORS[d].dx, y: p.y + DIR_VECTORS[d].dy };
}

/** Qué tan a un lado está `p` de la línea que sale de `from` hacia `d` (0 = justo enfrente). */
function offLane(from: RobotState, p: { x: number; y: number }, d: Dir): number {
  const v = DIR_VECTORS[d];
  return Math.abs((p.x - from.x) * v.dy - (p.y - from.y) * v.dx);
}

/** ¿Una embestida de `from` hacia `d` alcanzaría a `p`? Cuenta las columnas de sus cuchillas. */
function inLane(from: RobotState, p: { x: number; y: number }, d: Dir): boolean {
  const v = DIR_VECTORS[d];
  const forward = (p.x - from.x) * v.dx + (p.y - from.y) * v.dy;
  return forward > 0 && offLane(from, p, d) <= (from.stats.blades ? 1 : 0);
}

/** ¿Puedo dar un paso en esa dirección sin salirme (y, si avoidEdge, sin quedar en la orilla)? */
function safeStep(arena: Arena, me: RobotState, d: Dir, foe: RobotState, edgeOk: number, danger: readonly Cell[] = []): boolean {
  const v = DIR_VECTORS[d];
  const x = me.x + v.dx;
  const y = me.y + v.dy;
  if (!isTile(arena, x, y)) return false;
  if (x === foe.x && y === foe.y) return false;
  if (danger.length && onCell(danger, { x, y })) return false;
  return edgeOk > 0 || !isEdge(arena, x, y);
}

/**
 * La embestida en esa dirección se queda dentro del ring. Si se da `foe`, basta con que el rival
 * esté en el camino (arriesgado: si se quita, me paso de largo).
 */
function dashIsSafe(arena: Arena, me: RobotState, d: Dir, foe: RobotState | null, range: number, margin = 0): boolean {
  const v = DIR_VECTORS[d];
  if (!bladesInside(arena, me, me, d)) return false; // al cargar ya se pierde
  for (let i = 1; i <= range + margin; i++) {
    const x = me.x + v.dx * i;
    const y = me.y + v.dy * i;
    if (foe && x === foe.x && y === foe.y) return true;
    if (!isTile(arena, x, y) || !bladesInside(arena, me, { x, y }, d)) return false;
  }
  return true;
}

/** Con las cuchillas abajo, mirando hacia `d` desde `at`, ¿las dos quedan sobre el ring? */
function bladesInside(arena: Arena, me: RobotState, at: { x: number; y: number }, d: Dir): boolean {
  return !me.stats.blades || bladeCells(at.x, at.y, d).every((c) => isTile(arena, c.x, c.y));
}

/** ¿Hay orilla (fuera del ring) a menos de `cells` casillas detrás de mí, en esa dirección? */
function edgeBehind(arena: Arena, me: RobotState, d: Dir, cells: number): boolean {
  const v = DIR_VECTORS[d];
  for (let i = 1; i <= cells; i++) if (!isTile(arena, me.x + v.dx * i, me.y + v.dy * i)) return true;
  return false;
}

function center(arena: Arena): { x: number; y: number } {
  return { x: (arena.width - 1) / 2, y: (arena.height - 1) / 2 };
}

function towardCenter(arena: Arena, p: { x: number; y: number }): Dir[] {
  const c = center(arena);
  const dirs: Dir[] = [];
  const dx = c.x - p.x;
  const dy = c.y - p.y;
  const h: Dir | null = dx > 0 ? 'right' : dx < 0 ? 'left' : null;
  const v: Dir | null = dy > 0 ? 'down' : dy < 0 ? 'up' : null;
  if (Math.abs(dx) >= Math.abs(dy)) {
    if (h) dirs.push(h);
    if (v) dirs.push(v);
  } else {
    if (v) dirs.push(v);
    if (h) dirs.push(h);
  }
  return dirs;
}

/** Casilla junto al rival del lado del centro: desde ahí, empujarlo lo manda hacia la orilla. */
function behind(arena: Arena, foe: RobotState): { x: number; y: number } {
  const [d] = towardCenter(arena, foe);
  if (!d) return { x: foe.x + 1, y: foe.y };
  const v = DIR_VECTORS[d];
  const spot = { x: foe.x + v.dx, y: foe.y + v.dy };
  return isTile(arena, spot.x, spot.y) ? spot : { x: foe.x, y: foe.y };
}

function distAfter(me: RobotState, d: Dir, target: { x: number; y: number }): number {
  const v = DIR_VECTORS[d];
  return distance({ x: me.x + v.dx, y: me.y + v.dy }, target);
}
