import { HEAT } from '../data/modes';
import { TIMING } from '../data/timing';
import { isTile } from './arena';
import { randomSpawns, shuffledStarts, type Spawn } from './spawn';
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
 * Crea un asalto. Con `seed`, salen al azar (juego normal): con 2, cada uno en su mitad del
 * ring; con 3 o 4, se sortean las salidas del mapa.
 * Sin `seed`, usa las salidas fijas del mapa (pruebas).
 */
export function createMatch(arena: Arena, mode: ModeConfig, robots: RobotStats[], seed?: number): MatchState {
  if (robots.length > arena.starts.length) {
    throw new Error(`La arena ${arena.id} tiene ${arena.starts.length} salidas y hay ${robots.length} robots.`);
  }
  const starts: Spawn[] = seed === undefined ? arena.starts : robots.length === 2 ? randomSpawns(arena, seed) : shuffledStarts(arena, seed);
  return {
    tick: 0,
    phase: 'fighting',
    winner: null,
    arena: cloneArena(arena), // cada asalto tiene su propia copia: la orilla se puede caer
    mode,
    danger: [],
    ice: [],
    blocks: [],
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
        heat: 0,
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
  checkBlades(state, events);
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
  state.blocks = state.blocks.filter((c) => isTile(state.arena, c.x, c.y)); // las cajas caen con la casilla
  events.push(event);
  for (const r of state.robots) {
    if (r.mode === 'falling' || r.mode === 'out') continue;
    if (!isTile(state.arena, r.x, r.y)) fall(r, r.x, r.y, events);
  }
  checkBlades(state, events);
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
    stun(r, ticks);
    events.push({ type: 'stunned', robot: r.id });
  }
  checkRoundOver(state, events);
  return events;
}

/**
 * Cajas del mercado: al que le caen encima sale volando a una esquina del ring (nunca fuera) y queda
 * aturdido al aterrizar. `pick(n)` elige una de n esquinas (azar con semilla de quien llama).
 */
export function launchRobotsAt(state: MatchState, cells: readonly Cell[], ticks: number, pick: (n: number) => number): GameEvent[] {
  const events: GameEvent[] = [];
  if (state.phase === 'over') return events;
  const hit = (p: Cell) => cells.some((c) => c.x === p.x && c.y === p.y);
  for (const r of state.robots) {
    if (!standing(r) || !hit(r)) continue;
    if (r.mode === 'teetering') {
      const out = ahead(r.x, r.y, r.teeterDir);
      fall(r, out.x, out.y, events);
      continue;
    }
    const free = corners(state.arena).filter((c) => !hit(c) && !isBlocked(state, c.x, c.y) && !robotAt(state, c.x, c.y, r));
    // Que el vuelo se note: de preferencia a una esquina que no le quede al lado.
    const far = free.filter((c) => Math.abs(c.x - r.x) + Math.abs(c.y - r.y) >= 3);
    const options = far.length ? far : free;
    if (!options.length) {
      stun(r, ticks);
      events.push({ type: 'stunned', robot: r.id });
      continue;
    }
    const to = options[pick(options.length)];
    stun(r, TIMING.launchTicks + ticks);
    r.motion = { kind: 'launch', fromX: r.x, fromY: r.y, toX: to.x, toY: to.y, total: TIMING.launchTicks, elapsed: 0, dir: r.facing };
    r.x = to.x;
    r.y = to.y;
    events.push({ type: 'launched', robot: r.id });
  }
  checkRoundOver(state, events);
  return events;
}

/** Las cuatro esquinas del ring como está ahora: la casilla más metida en cada diagonal. */
function corners(arena: Arena): Cell[] {
  const cx = (arena.width - 1) / 2;
  const cy = (arena.height - 1) / 2;
  const out: Cell[] = [];
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    let best: Cell | null = null;
    let bestScore = -Infinity;
    for (let y = 0; y < arena.height; y++)
      for (let x = 0; x < arena.width; x++) {
        if (!isTile(arena, x, y)) continue;
        // Primero lo más lejos en esa diagonal; entre iguales, lo más pegado a la diagonal.
        const score = 100 * (sx * x + sy * y) - Math.abs(Math.abs(x - cx) - Math.abs(y - cy));
        if (score > bestScore) {
          bestScore = score;
          best = { x, y };
        }
      }
    if (best && !out.some((c) => c.x === best!.x && c.y === best!.y)) out.push(best);
  }
  return out;
}

function stun(r: RobotState, ticks: number): void {
  r.mode = 'stunned';
  r.timer = ticks;
  r.charge = 0;
  r.dashLeft = 0;
  r.motion = { kind: 'bump', fromX: r.x, fromY: r.y, toX: r.x, toY: r.y, total: TIMING.bumpTicks, elapsed: 0, dir: r.facing };
}

export function isBlocked(state: MatchState, x: number, y: number): boolean {
  return state.blocks.some((c) => c.x === x && c.y === y);
}

function cloneArena(arena: Arena): Arena {
  return { ...arena, tiles: arena.tiles.map((row) => row.slice()), starts: arena.starts.map((s) => ({ ...s })) };
}

// ---------------------------------------------------------------------------------------------
// Cuchillas laterales (ARQUITECTURA.md §2.9.1): bajan al cargar la embestida y suben al terminarla.

export function bladesDown(r: RobotState): boolean {
  return !!r.stats.blades && (r.mode === 'charging' || r.mode === 'dashing');
}

/** Las dos casillas de las cuchillas: a los lados de (x, y) para un robot que mira hacia `facing`. */
export function bladeCells(x: number, y: number, facing: Dir): [Cell, Cell] {
  const v = DIR_VECTORS[facing];
  return [
    { x: x + v.dy, y: y - v.dx },
    { x: x - v.dy, y: y + v.dx },
  ];
}

/** La cuchilla que quedó fuera del ring, si hay alguna abajo. */
function bladeOut(state: MatchState, r: RobotState): Cell | undefined {
  if (!bladesDown(r)) return undefined;
  return bladeCells(r.x, r.y, r.facing).find((c) => !isTile(state.arena, c.x, c.y));
}

/** Con una cuchilla abajo fuera del ring se pierde, aunque el cuerpo siga adentro (sin tambaleo). */
function checkBlades(state: MatchState, events: GameEvent[]): void {
  for (const r of state.robots) {
    const out = bladeOut(state, r);
    if (out) fall(r, out.x, out.y, events);
  }
}

/** El rival al que le pega la embestida de `r` al avanzar a `n` (con cuchillas, 3 columnas). */
function dashTarget(state: MatchState, r: RobotState, n: Cell): RobotState | undefined {
  const front = robotAt(state, n.x, n.y, r);
  if (front || !bladesDown(r)) return front;
  for (const c of bladeCells(n.x, n.y, r.facing)) {
    const hit = robotAt(state, c.x, c.y, r);
    if (hit) return hit;
  }
  // Alguien que ya estaba pegado a un lado cuando empezó: también se lo lleva.
  const beside = bladeCells(r.x, r.y, r.facing);
  return state.robots.find((o) => o !== r && standing(o) && beside.some((c) => c.x === o.x && c.y === o.y));
}

/** ¿Dos embestidas se encuentran en este paso? */
function dashesMeet(a: RobotState, b: RobotState): boolean {
  const na = ahead(a.x, a.y, a.facing);
  const nb = ahead(b.x, b.y, b.facing);
  if (na.x === nb.x && na.y === nb.y) return true;
  if (b.facing !== OPPOSITE[a.facing]) return false;
  const v = DIR_VECTORS[a.facing];
  const along = (b.x - a.x) * v.dx + (b.y - a.y) * v.dy;
  const side = Math.abs((b.x - a.x) * v.dy - (b.y - a.y) * v.dx);
  return (along === 1 || along === 2) && side <= (a.stats.blades || b.stats.blades ? 1 : 0);
}

// ---------------------------------------------------------------------------------------------
// Empuje: todo golpe de un rival pasa por aquí. `heat` es el calor del que lo recibe.

export function pushCells(base: number, attacker: RobotStats, defender: RobotStats, heat = 0): number {
  const hot = 1 + HEAT.pushBonus * heat;
  return Math.max(1, Math.round(((base * attacker.force) / (defender.weight * (defender.traction ?? 1))) * hot));
}

// ---------------------------------------------------------------------------------------------

function advanceTimers(state: MatchState, events: GameEvent[]): void {
  for (const r of state.robots) {
    if (r.motion.kind !== 'none' && r.motion.elapsed < r.motion.total) r.motion.elapsed++;
    if (r.heat > 0) r.heat = Math.max(0, r.heat - HEAT.coolPerTick);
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

    const ahead1 = ahead(r.x, r.y, r.motion.dir);
    if (r.mode === 'idle' && slidingOn(state, r) && !isBlocked(state, ahead1.x, ahead1.y)) {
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
        if (isBlocked(state, x, y)) {
          // Contra las cajas solo se rebota (una vez por tecla, para no repetir el golpe).
          if (intent.movePressed) bounce({ robot: r, x, y, fromTeeter: false }, null, events);
        } else if (isTile(state.arena, x, y)) moves.push({ robot: r, x, y, fromTeeter: false });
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
      if (isBlocked(state, x, y)) continue;
      if (isTile(state.arena, x, y)) moves.push({ robot: r, x, y, fromTeeter: true });
      else fall(r, x, y, events);
    }
  }
  return moves;
}

/** ¿Acaba de llegar (rodando o empujado) a una casilla con hielo? Entonces se resbala. */
function slidingOn(state: MatchState, r: RobotState): boolean {
  if (!state.ice.length || r.stats.noSlide) return false;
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
    const blown = Math.round(cells * (r.stats.wind ?? 1));
    if (!blown) continue; // agarre alto: el viento no lo mueve
    if (r.mode === 'teetering') {
      if (r.teeterDir === dir) {
        const out = ahead(r.x, r.y, dir);
        fall(r, out.x, out.y, events);
      }
      continue;
    }
    const tmp: GameEvent[] = [];
    push(state, r, dir, blown, -1, tmp);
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
  if (mode.heat) r.heat = Math.min(1, r.heat + HEAT.perDash);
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
      if (!dashesMeet(a, b)) continue;
      handled.add(a);
      handled.add(b);
      events.push({ type: 'clash', robots: [a.id, b.id] });
      const pa = a.stats.force * a.dashPush;
      const pb = b.stats.force * b.dashPush;
      endDash(a);
      endDash(b);
      if (pa === pb) {
        push(state, a, OPPOSITE[a.facing], Math.round(1 + HEAT.pushBonus * a.heat), a.id, events);
        push(state, b, OPPOSITE[b.facing], Math.round(1 + HEAT.pushBonus * b.heat), b.id, events);
      } else {
        const [win, lose] = pa > pb ? [a, b] : [b, a];
        push(state, lose, win.facing, pushCells(win.dashPush, win.stats, lose.stats, lose.heat), win.id, events);
      }
    }
  }

  for (const r of stepping) {
    if (handled.has(r) || r.mode !== 'dashing') continue;
    const out = bladeOut(state, r); // volteó justo al soltar y una cuchilla quedó fuera
    if (out) {
      fall(r, out.x, out.y, events);
      continue;
    }
    const n = ahead(r.x, r.y, r.facing);
    if (!isTile(state.arena, n.x, n.y)) {
      fall(r, n.x, n.y, events); // la embestida no perdona: no hay tambaleo
      continue;
    }
    const target = dashTarget(state, r, n);
    if (target) {
      r.dashHit = true;
      endDash(r);
      r.motion = { kind: 'bump', fromX: r.x, fromY: r.y, toX: n.x, toY: n.y, total: TIMING.bumpTicks, elapsed: 0, dir: r.facing };
      push(state, target, r.facing, pushCells(r.dashPush, r.stats, target.stats, target.heat), r.id, events);
      continue;
    }
    const wall = bladesDown(r) ? [n, ...bladeCells(n.x, n.y, r.facing)] : [n];
    if (wall.some((c) => isBlocked(state, c.x, c.y))) {
      // Se estrella contra las cajas: se queda donde está, expuesto.
      endDash(r);
      r.motion = { kind: 'bump', fromX: r.x, fromY: r.y, toX: n.x, toY: n.y, total: TIMING.bumpTicks, elapsed: 0, dir: r.facing };
      events.push({ type: 'bump', robot: r.id, target: null });
      continue;
    }
    const fromX = r.x;
    const fromY = r.y;
    r.motion = { kind: 'dash', fromX, fromY, toX: n.x, toY: n.y, total: TIMING.dashStepTicks, elapsed: 0, dir: r.facing };
    r.x = n.x;
    r.y = n.y;
    const off = bladeOut(state, r); // avanzó y una cuchilla quedó en el vacío
    if (off) {
      fall(r, off.x, off.y, events, fromX, fromY);
      continue;
    }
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
    push(state, target, h.robot.facing, pushCells(TIMING.bumpPushCells, h.robot.stats, target.stats, target.heat), h.robot.id, events);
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
    if (robotAt(state, n.x, n.y, target) || isBlocked(state, n.x, n.y)) break;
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
  const left = state.robots.filter(standing);
  if (left.length === state.robots.length || left.length > 1) return;
  state.phase = 'over';
  state.winner = left.length === 1 ? left[0].id : -1;
  events.push({ type: 'roundOver', winner: state.winner });
}

function standing(r: RobotState): boolean {
  return r.mode !== 'falling' && r.mode !== 'out';
}

/** Quién ocupa la casilla: un robot ahí, o una de sus cuchillas si las tiene abajo. */
function robotAt(state: MatchState, x: number, y: number, except: RobotState): RobotState | undefined {
  return state.robots.find(
    (o) =>
      o !== except &&
      standing(o) &&
      ((o.x === x && o.y === y) || (bladesDown(o) && bladeCells(o.x, o.y, o.facing).some((c) => c.x === x && c.y === y))),
  );
}

function ahead(x: number, y: number, dir: Dir): { x: number; y: number } {
  const v = DIR_VECTORS[dir];
  return { x: x + v.dx, y: y + v.dy };
}

function stillMotion(x: number, y: number, dir: Dir): Motion {
  return { kind: 'none', fromX: x, fromY: y, toX: x, toY: y, total: 1, elapsed: 1, dir };
}
