import { createBrain, think, type AiBrain, type AiKnobs } from '../ai/brain';
import { MODES } from '../data/modes';
import { createBout, stepBout, type BoutEvent, type BoutState } from './bout';
import { NO_INTENT, type Arena, type Dir, type Intent, type ModeConfig, type RobotStats } from './types';

// Las lecciones de la pelea del tutorial (versión 1.15): dónde empieza cada robot, qué se puede apretar
// y cuándo se cumplió. Sin dibujo ni página, para poder probarlas solas.

export type LessonId = 'goal' | 'move' | 'dash' | 'push' | 'out' | 'heat' | 'edge' | 'round' | 'sideHold' | 'sidePush' | 'sideEdge';

interface Spot {
  x: number;
  y: number;
  facing: Dir;
}

interface LessonDef {
  /** Solo se lee: el juego queda congelado hasta tocar «Seguir». */
  read?: boolean;
  me: Spot;
  rival: Spot;
  /** Controles que responden. */
  move?: boolean;
  charge?: boolean;
  /** Veces que hay que hacerlo. */
  goal: number;
}

const at = (x: number, y: number, facing: Dir): Spot => ({ x, y, facing });
const START = at(2, 4, 'right');
const FAR = at(6, 4, 'left');

export const LESSONS: Record<LessonId, LessonDef> = {
  goal: { read: true, me: START, rival: FAR, goal: 0 },
  move: { me: START, rival: FAR, move: true, goal: 3 },
  dash: { me: START, rival: at(6, 1, 'left'), charge: true, goal: 1 },
  push: { me: START, rival: at(4, 4, 'left'), move: true, charge: true, goal: 1 },
  out: { me: at(5, 4, 'right'), rival: at(7, 4, 'left'), move: true, charge: true, goal: 1 },
  heat: { read: true, me: START, rival: FAR, goal: 0 },
  edge: { read: true, me: START, rival: FAR, goal: 0 },
  round: { me: START, rival: FAR, move: true, charge: true, goal: 1 },
  sideHold: { me: START, rival: FAR, charge: true, goal: 1 },
  // El rival está en la fila de al lado: solo le pega el golpe ancho.
  sidePush: { me: START, rival: at(4, 3, 'left'), charge: true, goal: 1 },
  // Pegado a la orilla de arriba: esa cuchilla queda en la última casilla.
  sideEdge: { read: true, me: at(4, 1, 'right'), rival: at(6, 5, 'left'), goal: 0 },
};

/** Mantener esto (1 s) basta para ver bajar las cuchillas. */
const HOLD_TICKS = 30;
/** Un momento para ver lo que pasó antes de seguir (o de volver a poner a los robots). */
export const AFTER_TICKS = 45;

/** El rival del asalto final: casi no se mueve y se distrae mucho. */
const EASY: AiKnobs = { reactionTicks: 40, aggression: 0.05, mistakeRate: 0.1, edgeCaution: 1, dodge: 0, chargeFill: 0 };

/** En las lecciones no hay prisa: ni reloj ni ring que se encoge ni calor. */
const CALM: ModeConfig = { ...MODES.arcade, shrink: false, roundTicks: Number.MAX_SAFE_INTEGER, heat: false, hazards: false };

export interface Lesson {
  id: LessonId;
  bout: BoutState;
  count: number;
  /** Espera a que se use el control pedido. */
  frozen: boolean;
  done: boolean;
  /** Se soltó la carga antes de tiempo. */
  early: boolean;
  /** Pasos desde que se cumplió o alguien cayó; null = sigue. */
  after: number | null;
  /** Hay que soltar el botón antes de empezar: venía apretado de la lección anterior. */
  armed: boolean;
  readonly arena: Arena;
  readonly stats: [RobotStats, RobotStats];
  seed: number;
  brain: AiBrain;
}

export function createLesson(id: LessonId, arena: Arena, player: RobotStats, rival: RobotStats, seed: number): Lesson {
  const lesson: Lesson = {
    id,
    bout: undefined as unknown as BoutState,
    count: 0,
    frozen: true,
    done: false,
    early: false,
    after: null,
    armed: false,
    arena,
    stats: [player, rival],
    seed,
    brain: undefined as unknown as AiBrain,
  };
  place(lesson);
  return lesson;
}

/** Pone a los dos robots en su lugar, sin perder lo que ya se cumplió. */
function place(l: Lesson): void {
  const { me, rival } = LESSONS[l.id];
  l.bout = createBout({ ...l.arena, starts: [me, rival] }, l.id === 'round' ? { ...MODES.arcade, hazards: false } : { ...CALM, heat: l.id === 'heat' }, l.stats, undefined, null, 1);
  l.brain = createBrain(1, EASY, l.seed++);
  l.after = null;
  const robot = l.bout.match.robots[0];
  // Lo que se lee se enseña en el ring: el robot caliente, la orilla por caerse, la cuchilla en peligro.
  if (l.id === 'heat') robot.heat = 1;
  if (l.id === 'edge') l.bout.warning = rim(l.arena);
  if (l.id === 'sideEdge') robot.mode = 'charging';
}

function rim(arena: Arena): { x: number; y: number }[] {
  const has = (x: number, y: number) => !!arena.tiles[y]?.[x];
  return arena.tiles.flatMap((row, y) => row.flatMap((on, x) => (on && !(has(x + 1, y) && has(x - 1, y) && has(x, y + 1) && has(x, y - 1)) ? [{ x, y }] : [])));
}

/** Avanza un paso con lo que aprieta la persona. */
export function stepLesson(l: Lesson, raw: Intent): BoutEvent[] {
  const def = LESSONS[l.id];
  if (def.read || (l.done && l.after === null)) return [];
  // Un botón que venía apretado no cuenta como respuesta.
  if (!raw.charge && !raw.move) l.armed = true;
  if (!l.armed) return [];
  const intent: Intent = { move: def.move ? raw.move : null, movePressed: !!def.move && raw.movePressed, charge: !!def.charge && raw.charge };
  if (l.frozen) {
    if (!intent.charge && !intent.move) return [];
    l.frozen = false;
  }
  const before = l.bout.match.robots[0].mode;
  l.brain.quiet = 0; // sin impaciencia: nunca se vuelve bravo
  const events = stepBout(l.bout, [intent, l.id === 'round' ? think(l.brain, l.bout.match) : NO_INTENT]);
  const me = l.bout.match.robots[0];
  const dashed = events.some((e) => e.type === 'dash' && e.robot === 0);
  if (dashed) l.early = false;
  else if (before === 'charging' && me.mode === 'idle') l.early = true;

  if (!l.done) {
    l.count += hits(l, events);
    if (l.count >= def.goal) l.done = true;
  }
  const fell = l.bout.phase !== 'fighting';
  if (l.after !== null) l.after++;
  else if (l.done || fell) l.after = 0;
  if (l.after !== null && l.after >= AFTER_TICKS && !l.done) place(l);
  return events;
}

/** ¿Ya se vio lo que pasó y se puede pasar a lo que sigue? */
export const isOver = (l: Lesson): boolean => l.done && l.after !== null && l.after >= AFTER_TICKS;

function hits(l: Lesson, events: readonly BoutEvent[]): number {
  const me = l.bout.match.robots[0];
  switch (l.id) {
    case 'move':
      return events.filter((e) => e.type === 'roll' && e.robot === 0).length;
    case 'dash':
      return events.some((e) => e.type === 'dash' && e.robot === 0) ? 1 : 0;
    case 'push':
    case 'sidePush':
      return events.some((e) => e.type === 'push' && e.attacker === 0) ? 1 : 0;
    case 'out':
    case 'round':
      return events.some((e) => e.type === 'roundResult' && e.result.winner === 0) ? 1 : 0;
    case 'sideHold':
      return me.mode === 'charging' && me.charge >= HOLD_TICKS ? 1 : 0;
    default:
      return 0;
  }
}
