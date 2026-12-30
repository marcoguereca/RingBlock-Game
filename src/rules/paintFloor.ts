import { RING_CLASICO } from '../data/arenas';
import { MODES } from '../data/modes';
import { isTile, parseArena } from './arena';
import { bladeCells, bladesDown, createMatch, step } from './match';
import { createSeededRandom } from './random';
import { DIR_VECTORS, NO_INTENT, type Cell, type Dir, type GameEvent, type Intent, type MatchState, type RobotState, type RobotStats } from './types';

// «Pinta el piso», minijuego de la sala de espera (versión 1.16): cada casilla que se pisa toma el color
// del robot y gana quien tenga más al acabarse el tiempo. El robot 0 es la persona y el 1 la computadora.

export const PAINT = {
  /** 30 segundos. */
  ticks: 900,
  /** Lo que tarda en volver quien se cae. */
  backTicks: 60,
  /** Pasos que la computadora se queda quieta entre una casilla y otra. */
  cpuRest: 6,
};

export interface PaintState {
  match: MatchState;
  /** Pasos que quedan. */
  left: number;
  /** De quién es cada casilla: owner[y][x]. */
  owner: (0 | 1 | null)[][];
  over: boolean;
  /** Pasos que le faltan a cada robot para volver; 0 = está en el ring. */
  back: [number, number];
  /** Pasos que la computadora lleva quieta. */
  rest: number;
  random: () => number;
}

export function createPaint(player: RobotStats, cpu: RobotStats, seed: number): PaintState {
  const arena = parseArena(RING_CLASICO);
  const p: PaintState = {
    // La computadora rueda igual de rápido que la persona: que gane la maña y no el robot.
    match: createMatch(arena, MODES.arcade, [player, { ...cpu, moveTicks: player.moveTicks }], seed),
    left: PAINT.ticks,
    owner: arena.tiles.map((row) => row.map(() => null)),
    over: false,
    back: [0, 0],
    rest: 0,
    random: createSeededRandom(seed),
  };
  paintUnder(p);
  return p;
}

/** Avanza un paso con lo que aprieta la persona. */
export function stepPaint(p: PaintState, intent: Intent): GameEvent[] {
  if (p.over) return [];
  // Aquí caerse no acaba nada: el asalto sigue aunque falte alguien.
  const events = step(p.match, [intent, cpuIntent(p)]).filter((e) => e.type !== 'roundOver');
  p.match.phase = 'fighting';
  p.match.winner = null;
  for (const r of p.match.robots) comeBack(p, r);
  paintUnder(p);
  if (--p.left <= 0) p.over = true;
  return events;
}

/** Casillas de la persona y de la computadora. */
export function paintScore(p: PaintState): [number, number] {
  const flat = p.owner.flat();
  return [flat.filter((o) => o === 0).length, flat.filter((o) => o === 1).length];
}

const down = (r: RobotState) => r.mode === 'falling' || r.mode === 'out';

function paintUnder(p: PaintState): void {
  for (const r of p.match.robots) if (!down(r)) p.owner[r.y][r.x] = r.id as 0 | 1;
}

/** Quien se cayó vuelve a su salida, o a la casilla libre más cercana. */
function comeBack(p: PaintState, r: RobotState): void {
  if (!down(r)) return;
  if (p.back[r.id] === 0) {
    p.back[r.id] = PAINT.backTicks;
    return;
  }
  if (--p.back[r.id] > 0) return;
  const { arena, robots } = p.match;
  const start = arena.starts[r.id];
  const taken = robots.filter((o) => o !== r && !down(o)).flatMap((o) => [{ x: o.x, y: o.y }, ...(bladesDown(o) ? bladeCells(o.x, o.y, o.facing) : [])]);
  const far = (c: Cell) => Math.abs(c.x - start.x) + Math.abs(c.y - start.y);
  const spot = cells(p.match)
    .filter((c) => !taken.some((o) => o.x === c.x && o.y === c.y))
    .sort((a, b) => far(a) - far(b))[0];
  Object.assign(r, { x: spot.x, y: spot.y, facing: start.facing, mode: 'idle', timer: 0, charge: 0, dashLeft: 0, dashHit: false, heat: 0 });
  r.motion = { kind: 'none', fromX: spot.x, fromY: spot.y, toX: spot.x, toY: spot.y, total: 1, elapsed: 1, dir: start.facing };
}

function cells(m: MatchState): Cell[] {
  return m.arena.tiles.flatMap((row, y) => row.flatMap((on, x) => (on ? [{ x, y }] : [])));
}

/** La computadora va a la casilla más cercana que no es suya, rodeando a la persona. No embiste. */
function cpuIntent(p: PaintState): Intent {
  const [me, cpu] = p.match.robots;
  if (cpu.mode !== 'idle' || p.rest++ < PAINT.cpuRest) return NO_INTENT;
  p.rest = 0;
  const { arena } = p.match;
  const seen = new Set([cpu.y * arena.width + cpu.x]);
  let wave: { x: number; y: number; first: Dir | null }[] = [{ x: cpu.x, y: cpu.y, first: null }];
  while (wave.length) {
    const found: Dir[] = [];
    const next: typeof wave = [];
    for (const c of wave)
      for (const dir of Object.keys(DIR_VECTORS) as Dir[]) {
        const x = c.x + DIR_VECTORS[dir].dx;
        const y = c.y + DIR_VECTORS[dir].dy;
        const key = y * arena.width + x;
        if (!isTile(arena, x, y) || seen.has(key) || (!down(me) && me.x === x && me.y === y)) continue;
        seen.add(key);
        const first = c.first ?? dir;
        next.push({ x, y, first });
        if (p.owner[y][x] !== 1) found.push(first);
      }
    if (found.length) return { move: found[Math.floor(p.random() * found.length)], movePressed: true, charge: false };
    wave = next;
  }
  return NO_INTENT;
}
