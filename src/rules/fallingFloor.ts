import { RING_SOLO } from '../data/arenas';
import { MODES } from '../data/modes';
import { isTile, parseArena } from './arena';
import { createMatch, removeTiles, step } from './match';
import { createSeededRandom } from './random';
import { DIR_VECTORS, type Cell, type GameEvent, type Intent, type MatchState, type RobotStats } from './types';

// «El piso se cae», minijuego de la sala de espera (versión 1.16): los bloques avisan, se caen y ya no
// vuelven. Se cuenta cuánto se aguanta. Al quedar pocos, se sigue en un ring nuevo y más rápido.

export const FALLING = {
  /** Antes del primer aviso de cada ring. */
  firstTicks: 30,
  /** Lo que parpadea un bloque antes de caerse. */
  warnTicks: 30,
  /** Entre un aviso y otro en el primer ring. */
  everyTicks: 30,
  /** Bloques por aviso. */
  tiles: 4,
  /** Cada ring nuevo, los avisos llegan en este tanto del tiempo del anterior... */
  faster: 0.8,
  /** ...pero nunca en menos de este tanto del primero. */
  fastest: 0.4,
  /** Con estos bloques o menos se pasa a un ring nuevo. */
  newFloorAt: 9,
};

export interface FallingState {
  match: MatchState;
  /** Rings terminados. */
  floor: number;
  /** Pasos aguantados. */
  clock: number;
  /** Bloques que parpadean. */
  warning: Cell[];
  over: boolean;
  /** Los avisos en curso: en los rings rápidos se enciman. */
  pending: { cells: Cell[]; at: number }[];
  /** Cuándo toca el próximo aviso. */
  nextAt: number;
  readonly stats: RobotStats;
  random: () => number;
}

export function createFalling(player: RobotStats, seed: number): FallingState {
  return {
    match: newRing(player),
    floor: 0,
    clock: 0,
    warning: [],
    over: false,
    pending: [],
    nextAt: FALLING.firstTicks,
    stats: player,
    random: createSeededRandom(seed),
  };
}

const newRing = (stats: RobotStats) => createMatch(parseArena(RING_SOLO), MODES.arcade, [stats]);

/** Avanza un paso. Al perder, el reloj se detiene pero la caída se termina de ver. */
export function stepFalling(f: FallingState, intent: Intent): GameEvent[] {
  const events = step(f.match, [intent]);
  if (f.over) return events;
  f.clock++;
  while (f.pending.length && f.pending[0].at <= f.clock) {
    const { cells } = f.pending.shift()!;
    events.push(...removeTiles(f.match, cells, { type: 'collapse', cells }));
  }
  if (f.match.phase === 'over') f.over = true;
  else if (tiles(f.match).length <= FALLING.newFloorAt) {
    f.floor++;
    f.match = newRing(f.stats);
    f.pending = [];
    f.nextAt = f.clock + FALLING.firstTicks;
  } else if (f.clock >= f.nextAt) {
    f.pending.push({ cells: choose(f), at: f.clock + FALLING.warnTicks });
    f.nextAt = f.clock + Math.round(FALLING.everyTicks * Math.max(FALLING.fastest, FALLING.faster ** f.floor));
  }
  f.warning = f.pending.flatMap((p) => p.cells);
  return events;
}

function tiles(m: MatchState): Cell[] {
  return m.arena.tiles.flatMap((row, y) => row.flatMap((on, x) => (on ? [{ x, y }] : [])));
}

/** Elige los bloques de un aviso, de uno en uno, sin dejar nunca a la persona sin a dónde ir. */
function choose(f: FallingState): Cell[] {
  const { arena } = f.match;
  const id = (x: number, y: number) => y * arena.width + x;
  const doomed = new Set(f.pending.flatMap((p) => p.cells.map((c) => id(c.x, c.y))));
  const me = f.match.robots[0];
  const safe = (x: number, y: number) => isTile(arena, x, y) && !doomed.has(id(x, y));
  const around = (x: number, y: number) => Object.values(DIR_VECTORS).map((v) => ({ x: x + v.dx, y: y + v.dy }));

  /** Lo que queda es un solo piso y, si el bloque de la persona se va a caer, tiene uno a salvo al lado. */
  const fair = () => {
    const left = tiles(f.match).filter((c) => safe(c.x, c.y));
    if (!left.length) return false;
    const seen = new Set([id(left[0].x, left[0].y)]);
    const queue = [left[0]];
    for (const c of queue)
      for (const n of around(c.x, c.y))
        if (safe(n.x, n.y) && !seen.has(id(n.x, n.y))) {
          seen.add(id(n.x, n.y));
          queue.push(n);
        }
    return seen.size === left.length && (safe(me.x, me.y) || around(me.x, me.y).some((n) => safe(n.x, n.y)));
  };

  const chosen: Cell[] = [];
  let tried = false;
  const options = tiles(f.match).filter((c) => safe(c.x, c.y));
  // Desde el segundo aviso, el primero es el bloque donde está parado: quedarse quieto no sirve.
  const under = f.clock <= FALLING.firstTicks ? -1 : options.findIndex((c) => c.x === me.x && c.y === me.y);
  while (options.length && chosen.length < FALLING.tiles) {
    const [c] = options.splice(under >= 0 && !tried ? under : Math.floor(f.random() * options.length), 1);
    tried = true;
    doomed.add(id(c.x, c.y));
    if (fair()) chosen.push(c);
    else doomed.delete(id(c.x, c.y));
  }
  return chosen;
}
