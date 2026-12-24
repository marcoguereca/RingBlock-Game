import type { Hazard } from '../data/environments';
import { BETWEEN_ROUNDS_TICKS, WINS_NEEDED } from '../data/modes';
import { isTile } from './arena';
import { createHazard, forgetCells, isGone, stepHazard, type HazardState } from './hazards';
import { collapseTiles, createMatch, step } from './match';
import { NO_INTENT, type Arena, type GameEvent, type Intent, type MatchState, type ModeConfig, type RobotStats } from './types';

// Partida completa (ARQUITECTURA.md §2.7): mejor de 3 asaltos, reloj, cuenta regresiva y ring que
// se encoge. Usa match.ts para cada asalto. Igual que el resto de rules/: sin 3D, sin reloj, sin
// azar sin semilla.

export type BoutPhase = 'countdown' | 'fighting' | 'roundOver' | 'matchOver';

export interface RoundResult {
  /** Índice del ganador del asalto, o -1 si se repite. */
  winner: number;
  reason: 'out' | 'draw' | 'time';
}

export interface BoutState {
  mode: ModeConfig;
  baseArena: Arena;
  stats: RobotStats[];
  /** undefined = salidas fijas del mapa (pruebas). */
  seed: number | undefined;
  round: number;
  /** Veces que se ha repetido el asalto actual (empate o tiempo). */
  repeats: number;
  wins: number[];
  /** Asaltos que hay que ganar (2 en la partida normal, 1 en el reto del día). */
  winsNeeded: number;
  phase: BoutPhase;
  /** Pasos que faltan de la cuenta regresiva o de la pausa entre asaltos. */
  phaseTicks: number;
  /** Pasos transcurridos del asalto en curso. */
  clock: number;
  /** Orilla que está a punto de caerse (parpadea). */
  warning: { x: number; y: number }[];
  nextShrinkAt: number;
  lastResult: RoundResult | null;
  matchWinner: number | null;
  match: MatchState;
  /** Peligro del ambiente tal como viene en los datos (se usa solo si el modo lo permite). */
  hazardDef: Hazard | null;
  /** Estado del peligro en el asalto actual. */
  hazard: HazardState;
}

export type BoutEvent =
  | GameEvent
  | { type: 'roundStart'; round: number; repeat: boolean }
  | { type: 'go' }
  | { type: 'shrinkWarning'; cells: number }
  | { type: 'roundResult'; result: RoundResult }
  | { type: 'matchOver'; winner: number };

export function createBout(arena: Arena, mode: ModeConfig, stats: RobotStats[], seed?: number, hazard: Hazard | null = null, winsNeeded = WINS_NEEDED): BoutState {
  const bout: BoutState = {
    mode,
    baseArena: arena,
    stats,
    seed,
    round: 1,
    repeats: 0,
    wins: stats.map(() => 0),
    winsNeeded,
    phase: 'countdown',
    phaseTicks: 0,
    clock: 0,
    warning: [],
    nextShrinkAt: 0,
    lastResult: null,
    matchWinner: null,
    match: undefined as unknown as MatchState,
    hazardDef: hazard,
    hazard: createHazard(null, 0),
  };
  startRound(bout, []);
  return bout;
}

/** Revancha: misma configuración, marcador en cero. */
export function rematch(bout: BoutState, seed?: number): BoutState {
  return createBout(bout.baseArena, bout.mode, bout.stats, seed, bout.hazardDef, bout.winsNeeded);
}

/** Segundos que le quedan al asalto (0 cuando se acabó). */
export function timeLeftTicks(bout: BoutState): number {
  return Math.max(0, bout.mode.roundTicks - bout.clock);
}

export function stepBout(bout: BoutState, intents: readonly Intent[]): BoutEvent[] {
  const events: BoutEvent[] = [];
  const idle = bout.stats.map(() => NO_INTENT);

  switch (bout.phase) {
    case 'countdown':
      events.push(...step(bout.match, idle));
      if (--bout.phaseTicks <= 0) {
        bout.phase = 'fighting';
        events.push({ type: 'go' });
      }
      break;

    case 'fighting': {
      bout.clock++;
      events.push(...step(bout.match, intents));
      if (bout.mode.shrink) shrink(bout, events);
      events.push(...stepHazard(bout.hazard, bout.match, bout.clock, bout.warning));
      if (bout.match.phase === 'over') endRound(bout, bout.match.winner === -1 ? { winner: -1, reason: 'draw' } : { winner: bout.match.winner!, reason: 'out' }, events);
      else if (!bout.mode.shrink && bout.clock >= bout.mode.roundTicks) endRound(bout, { winner: -1, reason: 'time' }, events);
      break;
    }

    case 'roundOver':
      events.push(...step(bout.match, idle)); // deja terminar la caída
      if (--bout.phaseTicks <= 0) {
        const r = bout.lastResult!;
        if (r.winner >= 0 && bout.wins[r.winner] >= bout.winsNeeded) {
          bout.phase = 'matchOver';
          bout.matchWinner = r.winner;
          events.push({ type: 'matchOver', winner: r.winner });
        } else {
          if (r.winner >= 0) {
            bout.round++;
            bout.repeats = 0;
          } else bout.repeats++;
          startRound(bout, events);
        }
      }
      break;

    case 'matchOver':
      events.push(...step(bout.match, idle));
      break;
  }
  return events;
}

function startRound(bout: BoutState, events: BoutEvent[]): void {
  const seed = bout.seed === undefined ? undefined : (bout.seed + bout.round * 7919 + bout.repeats * 104729) >>> 0;
  bout.match = createMatch(bout.baseArena, bout.mode, bout.stats, seed);
  // El peligro solo cuenta en los modos que lo permiten (Arcade). Su azar sale de la misma semilla.
  bout.hazard = createHazard(bout.mode.hazards ? bout.hazardDef : null, seed ?? bout.round * 31 + bout.repeats);
  bout.clock = 0;
  bout.warning = [];
  bout.nextShrinkAt = bout.mode.shrinkStartTicks + bout.mode.shrinkWarnTicks;
  bout.phaseTicks = bout.mode.countdownTicks;
  bout.phase = bout.mode.countdownTicks > 0 ? 'countdown' : 'fighting';
  events.push({ type: 'roundStart', round: bout.round, repeat: bout.repeats > 0 });
  if (bout.phase === 'fighting') events.push({ type: 'go' });
}

/** Arcade: la orilla parpadea y luego se cae, una capa a la vez, hasta que alguien caiga. */
function shrink(bout: BoutState, events: BoutEvent[]): void {
  const { mode, match } = bout;
  if (match.phase === 'over') return;
  if (bout.warning.length === 0 && bout.clock >= bout.nextShrinkAt - mode.shrinkWarnTicks) {
    bout.warning = edgeCells(match.arena, bout.hazard);
    if (bout.warning.length) events.push({ type: 'shrinkWarning', cells: bout.warning.length });
  }
  if (bout.warning.length && bout.clock >= bout.nextShrinkAt) {
    events.push(...collapseTiles(match, bout.warning));
    forgetCells(bout.hazard, bout.warning); // lava que estaba en la orilla: ya no vuelve
    bout.warning = [];
    bout.nextShrinkAt += mode.shrinkEveryTicks;
  }
}

/**
 * Orilla actual del ring. La lava que va a volver cuenta como casilla (sus vecinas no son orilla)
 * y, si está en la orilla, también se cae.
 */
function edgeCells(arena: Arena, hazard: HazardState): { x: number; y: number }[] {
  const has = (x: number, y: number) => isTile(arena, x, y) || isGone(hazard, x, y);
  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < arena.height; y++) {
    for (let x = 0; x < arena.width; x++) {
      if (!has(x, y)) continue;
      if (!has(x + 1, y) || !has(x - 1, y) || !has(x, y + 1) || !has(x, y - 1)) cells.push({ x, y });
    }
  }
  return cells;
}

function endRound(bout: BoutState, result: RoundResult, events: BoutEvent[]): void {
  bout.lastResult = result;
  if (result.winner >= 0) bout.wins[result.winner]++;
  bout.phase = 'roundOver';
  bout.phaseTicks = BETWEEN_ROUNDS_TICKS;
  bout.warning = [];
  events.push({ type: 'roundResult', result });
}
