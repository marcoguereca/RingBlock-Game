import { TIMING } from '../data/timing';
import { isTile } from './arena';
import { randomSpawns, type Spawn } from './spawn';
import {
  DIR_VECTORS,
  NO_INTENT,
  OPPOSITE,
  type Arena,
  type Cell,
  type Dir,
  type GameEvent,
  type Intent,
  type ModeConfig,
  type Motion,
  type RobotState,
  type RobotStats,
  type MatchState,
} from './types';

// Reglas de un asalto (ARQUITECTURA.md §2). step() avanza UN paso: recibe intenciones, cambia el
// estado y devuelve los eventos que pasaron. Mismo estado + mismas intenciones = mismo resultado.

/**
 * Crea un asalto. Con `seed`, cada robot sale al azar en su mitad del ring (juego normal).
 * Sin `seed`, usa las salidas fijas del mapa (pruebas).
 */
export function createMatch(arena: Arena, mode: ModeConfig, robots: RobotStats[], seed?: number): MatchState {
  if (robots.length > arena.starts.length) {
    throw new Error(`La arena ${arena.id} tiene ${arena.starts.length} salidas y hay ${robots.length} robots.`);
  }
  const starts: Spawn[] = seed !== undefined && robots.length === 2 ? randomSpawns(arena, seed) : arena.starts;
  return {
    tick: 0,
    phase: 'fighting',
    winner: null,
    arena: cloneArena(arena), // cada asalto tiene su propia copia: la orilla se puede caer
    mode,
    danger: [],
    ice: [],
    robots: robots.map((stats, id) => {
      const s = starts[id];
      return {
        id,
        x: s.x,
        y: s.y,
        facing: s.facing,
        mode: 'idle',
        timer: 0,
        charge: 0,
        dashLeft: 0,
        dashPush: 0,
        dashHit: false,
        teeterDir: s.facing,
        chargeHeld: false,
        stats,
        motion: stillMotion(s.x, s.y, s.facing),
      };
    }),
  };
}

export function step(state: MatchState, intents: readonly Intent[]): GameEvent[] {
  const events: GameEvent[] = [];
  state.tick++;

  advanceTimers(state, events);
  if (state.phase === 'over') return events;

  const moves = readIntents(state, intents, events);
  stepDashes(state, events);
  resolveMoves(state, moves, events);
  checkRoundOver(state, events);
  return events;
}

/**
 * Las casillas dadas se caen (el ring se encoge). Un robot que esté encima se cae con ellas.
 */
export function collapseTiles(state: MatchState, cells: readonly Cell[]): GameEvent[] {
  return removeTiles(state, cells, { type: 'collapse', cells: cells.map((c) => ({ x: c.x, y: c.y })) });
}

/**
 * Quita casillas del ring (orilla que se cae o casillas que se vuelven lava) y tira a quien esté
 * encima. `event` dice qué pasó, para el dibujo y el sonido.
 */
export function removeTiles(state: MatchState, cells: readonly Cell[], event: GameEvent): GameEvent[] {
  const events: GameEvent[] = [];
  if (state.phase === 'over' || cells.length === 0) return events;
  for (const c of cells) state.arena.tiles[c.y][c.x] = false;
  events.push(event);
  for (const r of state.robots) {
    if (r.mode === 'falling' || r.mode === 'out') continue;
    if (!isTile(state.arena, r.x, r.y)) fall(r, r.x, r.y, events);
  }
  checkRoundOver(state, events);
  return events;
}

/**
 * Algo le cae encima a los robots de esas casillas: se quedan aturdidos (sin moverse ni cargar).
 * Si estaba tambaleándose en la orilla, el golpe lo tira.
 */
export function stunRobotsAt(state: MatchState, cells: readonly Cell[], ticks: number): GameEvent[] {
  const events: GameEvent[] = [];
  if (state.phase === 'over') return events;
  for (const r of state.robots) {
    if (r.mode === 'falling' || r.mode === 'out') continue;
    if (!cells.some((c) => c.x === r.x && c.y === r.y)) continue;
    if (r.mode === 'teetering') {
      const out = ahead(r.x, r.y, r.teeterDir);
      fall(r, out.x, out.y, events);
      continue;
    }
    r.mode = 'stunned';
    r.timer = ticks;
    r.charge = 0;
    r.dashLeft = 0;
    r.motion = { kind: 'bump', fromX: r.x, fromY: r.y, toX: r.x, toY: r.y, total: TIMING.bumpTicks, elapsed: 0, dir: r.facing };
    events.push({ type: 'stunned', robot: r.id });
  }
  checkRoundOver(state, events);
  return events;
}

function cloneArena(arena: Arena): Arena {
  return { ...arena, tiles: arena.tiles.map((row) => row.slice()), starts: arena.starts.map((s) => ({ ...s })) };
}

// ---------------------------------------------------------------------------------------------
// Empuje: TODO empujón pasa por aquí. En el futuro, el "calor" del defensor se multiplica aquí.

export function pushCells(base: number, attacker: RobotStats, defender: RobotStats): number {
  return Math.max(1, Math.round((base * attacker.force) / defender.weight));
}

// ---------------------------------------------------------------------------------------------

function advanceTimers(state: MatchState, events: GameEvent[]): void {
  for (const r of state.robots) {
    if (r.motion.kind !== 'none' && r.motion.elapsed < r.motion.total) r.motion.elapsed++;
    switch (r.mode) {
      case 'rolling':
      case 'bumping':
      case 'pushed':
      case 'stunned':
      case 'recovering':
        if (--r.timer <= 0) r.mode = 'idle';
        break;
      case 'teetering':
        if (--r.timer <= 0) {
          r.mode = 'idle';
          events.push({ type: 'saved', robot: r.id });
        }
        break;
      case 'falling':
        if (--r.timer <= 0) r.mode = 'out';
        break;
      default:
        break;
    }
  }
}

interface MoveRequest {
  robot: RobotState;
  x: number;
  y: number;
  fromTeeter: boolean;
}

function readIntents(state: MatchState, intents: readonly Intent[], events: GameEvent[]): MoveRequest[] {
  const moves: MoveRequest[] = [];
  const { mode } = state;

  for (const r of state.robots) {
    const intent = intents[r.id] ?? NO_INTENT;
    const released = r.chargeHeld && !intent.charge;
    r.chargeHeld = intent.charge;

    if (r.mode === 'charging') {
      if (intent.move) r.facing = intent.move; // apuntar mientras carga
      const maxTicks = Math.round(r.stats.chargeMaxTicks * mode.chargeTimeMult);
      if (intent.charge) {
        r.charge = Math.min(r.charge + 1, maxTicks);
      } else if (released) {
        const minTicks = Math.round(r.stats.chargeMinTicks * mode.chargeTimeMult);
        if (r.charge >= minTicks) startDash(r, minTicks, maxTicks, mode, events);
        else {
          r.mode = 'idle';
          r.charge = 0;
        }
      }
      continue;
    }

    if (r.mode === 'idle' && slidingOn(state, r)) {
      // En el hielo no se frena: sigue de largo hacia donde venía, sin tambaleo en la orilla.
      const dir = r.motion.dir;
      r.facing = dir;
      const { x, y } = ahead(r.x, r.y, dir);
      events.push({ type: 'slide', robot: r.id });
      if (isTile(state.arena, x, y)) moves.push({ robot: r, x, y, fromTeeter: false });
      else fall(r, x, y, events);
      continue;
    }

    if (r.mode === 'idle') {
      if (intent.charge) {
        r.mode = 'charging';
        r.charge = 0;
        events.push({ type: 'chargeStart', robot: r.id });
        continue;
      }
      if (intent.move) {
        r.facing = intent.move;
        const { x, y } = ahead(r.x, r.y, intent.move);
        if (isTile(state.arena, x, y)) moves.push({ robot: r, x, y, fromTeeter: false });
        else if (mode.teeter) {
          r.mode = 'teetering';
          r.timer = mode.teeterTicks;
          r.teeterDir = intent.move;
          r.motion = stillMotion(r.x, r.y, intent.move);
          events.push({ type: 'teeter', robot: r.id });
        } else fall(r, x, y, events);
      }
      continue;
    }

    if (r.mode === 'teetering' && intent.movePressed && intent.move) {
      r.facing = intent.move;
      const { x, y } = ahead(r.x, r.y, intent.move);
      if (isTile(state.arena, x, y)) moves.push({ robot: r, x, y, fromTeeter: true });
      else fall(r, x, y, events);
    }
  }
  return moves;
}

/** ¿Acaba de llegar (rodando o empujado) a una casilla con hielo? Entonces se resbala. */
function slidingOn(state: MatchState, r: RobotState): boolean {
  if (!state.ice.length) return false;
  const m = r.motion;
  if ((m.kind !== 'roll' && m.kind !== 'push') || m.toX !== r.x || m.toY !== r.y) return false;
  if (m.fromX === r.x && m.fromY === r.y) return false;
  return state.ice.some((c) => c.x === r.x && c.y === r.y);
}

/**
 * Ráfaga de viento: cada robot en pie se mueve `cells` casillas hacia `dir` (si sale del ring, se
 * cae). El que está embistiendo no se mueve. Al que se tambalea solo lo tira si el viento sopla
 * hacia donde se asoma.
 */
export function blowRobots(state: MatchState, dir: Dir, cells: number): GameEvent[] {
  const events: GameEvent[] = [];
  if (state.phase === 'over') return events;
  const v = DIR_VECTORS[dir];
  // Primero el que va más adelante en el viento, para que no se estorben.
  const order = state.robots.slice().sort((a, b) => b.x * v.dx + b.y * v.dy - (a.x * v.dx + a.y * v.dy));
  for (const r of order) {
    if (r.mode === 'falling' || r.mode === 'out' || r.mode === 'dashing') continue;
    if (r.mode === 'teetering') {
      if (r.teeterDir === dir) {
        const out = ahead(r.x, r.y, dir);
        fall(r, out.x, out.y, events);
      }
      continue;
    }
    const tmp: GameEvent[] = [];
    push(state, r, dir, cells, -1, tmp);
    events.push(...tmp.filter((e) => e.type !== 'push')); // no es un golpe del rival
  }
  checkRoundOver(state, events);
  return events;
}

function startDash(r: RobotState, minTicks: number, maxTicks: number, mode: ModeConfig, events: GameEvent[]): void {
  const t = maxTicks > minTicks ? (r.charge - minTicks) / (maxTicks - minTicks) : 1;
  r.mode = 'dashing';
  r.dashPush = Math.round(TIMING.dashPushMin + (TIMING.dashPushMax - TIMING.dashPushMin) * t);
  r.dashLeft = r.stats.dashRange + mode.dashRangeExtra;
  r.dashHit = false;
  r.timer = 0; // el primer paso de la embestida ocurre en este mismo paso
  r.charge = 0;
  events.push({ type: 'dash', robot: r.id, dir: r.facing });
}

function stepDashes(state: MatchState, events: GameEvent[]): void {
  const stepping: RobotState[] = [];
  for (const r of state.robots) {
    if (r.mode !== 'dashing') continue;
    if (r.timer > 0) r.timer--;
    if (r.timer <= 0) stepping.push(r);
  }

  // Choque de frente: dos embestidas que se encuentran.
  const handled = new Set<RobotState>();
  for (let i = 0; i < stepping.length; i++) {
    for (let j = i + 1; j < stepping.length; j++) {
      const a = stepping[i];
      const b = stepping[j];
      if (handled.has(a) || handled.has(b)) continue;
      const na = ahead(a.x, a.y, a.facing);
      const nb = ahead(b.x, b.y, b.facing);
      const meet = (na.x === b.x && na.y === b.y && nb.x === a.x && nb.y === a.y) || (na.x === nb.x && na.y === nb.y);
      if (!meet) continue;
      handled.add(a);
      handled.add(b);
      events.push({ type: 'clash', robots: [a.id, b.id] });
      const pa = a.stats.force * a.dashPush;
      const pb = b.stats.force * b.dashPush;
      endDash(a);
      endDash(b);
      if (pa === pb) {
        push(state, a, OPPOSITE[a.facing], 1, a.id, events);
        push(state, b, OPPOSITE[b.facing], 1, b.id, events);
      } else {
        const [win, lose] = pa > pb ? [a, b] : [b, a];
        push(state, lose, win.facing, pushCells(win.dashPush, win.stats, lose.stats), win.id, events);
      }
    }
  }

  for (const r of stepping) {
    if (handled.has(r) || r.mode !== 'dashing') continue;
    const n = ahead(r.x, r.y, r.facing);
    if (!isTile(state.arena, n.x, n.y)) {
      fall(r, n.x, n.y, events); // la embestida no perdona: no hay tambaleo
      continue;
    }
    const target = robotAt(state, n.x, n.y, r);
    if (target) {
      r.dashHit = true;
      endDash(r);
      r.motion = { kind: 'bump', fromX: r.x, fromY: r.y, toX: n.x, toY: n.y, total: TIMING.bumpTicks, elapsed: 0, dir: r.facing };
      push(state, target, r.facing, pushCells(r.dashPush, r.stats, target.stats), r.id, events);
      continue;
    }
    r.motion = { kind: 'dash', fromX: r.x, fromY: r.y, toX: n.x, toY: n.y, total: TIMING.dashStepTicks, elapsed: 0, dir: r.facing };
    r.x = n.x;
    r.y = n.y;
    r.timer = TIMING.dashStepTicks;
    if (--r.dashLeft <= 0) endDash(r); // se pasó de largo: queda expuesto
  }
}

function endDash(r: RobotState): void {
  r.mode = 'recovering';
  r.timer = TIMING.recoverTicks;
  r.dashLeft = 0;
}

function resolveMoves(state: MatchState, moves: MoveRequest[], events: GameEvent[]): void {
  // Si lo empujaron en este mismo paso (por una embestida), ya no rueda.
  moves = moves.filter((h) => h.robot.mode === 'idle' || h.robot.mode === 'teetering');
  if (moves.length === 0) return;
  const pending = new Set(moves);

  // Dos robots ruedan a la misma casilla, o uno a la del otro al mismo tiempo: rebotan los dos.
  for (const a of moves) {
    for (const b of moves) {
      if (a === b || !pending.has(a) || !pending.has(b)) continue;
      const sameCell = a.x === b.x && a.y === b.y;
      const swap = a.x === b.robot.x && a.y === b.robot.y && b.x === a.robot.x && b.y === a.robot.y;
      if (sameCell || swap) {
        bounce(a, null, events);
        bounce(b, null, events);
        pending.delete(a);
        pending.delete(b);
      }
    }
  }

  // Los que ruedan a una casilla libre (o que se está quedando libre) se mueven primero.
  let moved = true;
  while (moved) {
    moved = false;
    for (const h of pending) {
      if (robotAt(state, h.x, h.y, h.robot)) continue;
      moveTo(h, events);
      pending.delete(h);
      moved = true;
    }
  }

  // El resto rueda hacia otro robot: lo empuja y se queda donde estaba.
  for (const h of pending) {
    const target = robotAt(state, h.x, h.y, h.robot);
    if (!target) {
      moveTo(h, events);
      continue;
    }
    bounce(h, target.id, events);
    push(state, target, h.robot.facing, pushCells(TIMING.bumpPushCells, h.robot.stats, target.stats), h.robot.id, events);
  }
}

function moveTo(h: MoveRequest, events: GameEvent[]): void {
  const r = h.robot;
  r.motion = { kind: 'roll', fromX: r.x, fromY: r.y, toX: h.x, toY: h.y, total: r.stats.moveTicks, elapsed: 0, dir: r.facing };
  r.x = h.x;
  r.y = h.y;
  r.mode = 'rolling';
  r.timer = r.stats.moveTicks;
  if (h.fromTeeter) events.push({ type: 'saved', robot: r.id });
  events.push({ type: 'roll', robot: r.id });
}

function bounce(h: MoveRequest, target: number | null, events: GameEvent[]): void {
  const r = h.robot;
  if (r.mode === 'falling' || r.mode === 'out') return;
  r.mode = 'bumping';
  r.timer = TIMING.bumpTicks;
  r.motion = { kind: 'bump', fromX: r.x, fromY: r.y, toX: h.x, toY: h.y, total: TIMING.bumpTicks, elapsed: 0, dir: r.facing };
  events.push({ type: 'bump', robot: r.id, target });
}

function push(state: MatchState, target: RobotState, dir: Dir, cells: number, attacker: number, events: GameEvent[]): void {
  if (target.mode === 'falling' || target.mode === 'out') return;
  events.push({ type: 'push', attacker, target: target.id, cells, dir });

  const startX = target.x;
  const startY = target.y;
  if (target.mode === 'teetering') {
    const n = ahead(target.x, target.y, dir);
    if (!isTile(state.arena, n.x, n.y)) {
      fall(target, n.x, n.y, events);
      return;
    }
    // Empujado hacia adentro mientras se tambalea: lo tocaron, se cae por donde se asomaba.
    const out = ahead(target.x, target.y, target.teeterDir);
    fall(target, out.x, out.y, events);
    return;
  }

  let movedCells = 0;
  for (let i = 0; i < cells; i++) {
    const n = ahead(target.x, target.y, dir);
    if (!isTile(state.arena, n.x, n.y)) {
      fall(target, n.x, n.y, events, startX, startY);
      return;
    }
    if (robotAt(state, n.x, n.y, target)) break;
    target.x = n.x;
    target.y = n.y;
    movedCells++;
  }
  const stun = TIMING.pushTicksPerCell * Math.max(1, movedCells);
  target.mode = 'pushed';
  target.timer = stun;
  target.charge = 0;
  target.dashLeft = 0;
  target.motion = { kind: 'push', fromX: startX, fromY: startY, toX: target.x, toY: target.y, total: stun, elapsed: 0, dir };
}

function fall(r: RobotState, x: number, y: number, events: GameEvent[], fromX = r.x, fromY = r.y): void {
  r.motion = { kind: 'fall', fromX, fromY, toX: x, toY: y, total: TIMING.fallTicks, elapsed: 0, dir: r.facing };
  r.x = x;
  r.y = y;
  r.mode = 'falling';
  r.timer = TIMING.fallTicks;
  r.charge = 0;
  r.dashLeft = 0;
  events.push({ type: 'fall', robot: r.id });
}

function checkRoundOver(state: MatchState, events: GameEvent[]): void {
  const standing = state.robots.filter((r) => r.mode !== 'falling' && r.mode !== 'out');
  if (standing.length === state.robots.length || standing.length > 1) return;
  state.phase = 'over';
  state.winner = standing.length === 1 ? standing[0].id : -1;
  events.push({ type: 'roundOver', winner: state.winner });
}

function robotAt(state: MatchState, x: number, y: number, except: RobotState): RobotState | undefined {
  return state.robots.find((o) => o !== except && o.x === x && o.y === y && o.mode !== 'falling' && o.mode !== 'out');
}

function ahead(x: number, y: number, dir: Dir): { x: number; y: number } {
  const v = DIR_VECTORS[dir];
  return { x: x + v.dx, y: y + v.dy };
}

function stillMotion(x: number, y: number, dir: Dir): Motion {
  return { kind: 'none', fromX: x, fromY: y, toX: x, toY: y, total: 1, elapsed: 1, dir };
}
