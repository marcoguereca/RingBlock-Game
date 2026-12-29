import { createBrain, think, type AiBrain } from '../ai/brain';
import { RING_CLASICO, RING_GRANDE } from '../data/arenas';
import { RIVALS } from '../data/tournament';
import { parseArena } from './arena';
import { stepBout, type BoutEvent, type BoutState } from './bout';
import { challengeBout, judge, ruleIntent, type Challenge, type Verdict } from './challenge';
import type { Dir, Intent, RobotStats } from './types';

// La pelea del reto del día, paso a paso (versión 1.14). La usan el juego y el servidor de récords:
// con las mismas órdenes sale la misma pelea, así que el servidor puede repetirla y comprobarla.

/** Súbelo cuando cambie cualquier cosa que cambie una pelea (la prueba de la huella avisa). */
export const RULES_VERSION = 1;
/** Tres minutos: ningún reto dura tanto. */
export const MAX_STEPS = 30 * 180;

const small = parseArena(RING_CLASICO);
const big = parseArena(RING_GRANDE);

export interface ReplayRun {
  c: Challenge;
  bout: BoutState;
  /** Los rivales: el primero es el robot 1. */
  brains: AiBrain[];
  dashes: number;
}

export function createRun(c: Challenge, player: RobotStats): ReplayRun {
  return {
    c,
    bout: challengeBout(c, c.rivals.length > 1 ? big : small, player),
    // En el reto, el mismo rival para todos: sus perillas y la semilla del día.
    brains: c.rivals.map((id, i) => createBrain(i + 1, RIVALS.find((r) => r.id === id)!.knobs, c.seed + i + 1)),
    dashes: 0,
  };
}

/** Un paso con lo que aprieta la persona. Los rivales piensan también durante la cuenta regresiva. */
export function stepRun(run: ReplayRun, player: Intent): BoutEvent[] {
  const rivals = run.brains.map((brain) => think(brain, run.bout.match));
  const events = stepBout(run.bout, [ruleIntent(run.c, run.dashes, player), ...rivals]);
  run.dashes += events.filter((e) => e.type === 'dash' && e.robot === 0).length;
  return events;
}

export function replay(c: Challenge, player: RobotStats, steps: readonly Intent[]): { verdict: Verdict | null; ticks: number } {
  const run = createRun(c, player);
  for (const intent of steps) {
    const verdict = judge(c, stepRun(run, intent));
    if (verdict) return { verdict, ticks: run.bout.clock };
  }
  return { verdict: null, ticks: run.bout.clock };
}

// Cada paso es una letra (de la «a» a la «t»: dirección, si se acaba de apretar y si carga) seguida de
// cuántas veces seguidas se repite.
const MOVES: (Dir | null)[] = [null, 'up', 'down', 'left', 'right'];

export const encodeIntent = (i: Intent): string => String.fromCharCode(97 + MOVES.indexOf(i.move) + (i.movePressed ? 5 : 0) + (i.charge ? 10 : 0));

export function decodeIntent(letter: string): Intent | null {
  if (!/^[a-t]$/.test(letter)) return null;
  const v = letter.charCodeAt(0) - 97;
  return { move: MOVES[v % 5], movePressed: v % 10 >= 5, charge: v >= 10 };
}

export function encodeInputs(steps: readonly Intent[]): string {
  let text = '';
  for (let i = 0; i < steps.length; ) {
    const code = encodeIntent(steps[i]);
    let n = 1;
    while (i + n < steps.length && encodeIntent(steps[i + n]) === code) n++;
    text += n === 1 ? code : code + n;
    i += n;
  }
  return text;
}

/** null si el texto está mal formado o pasa de `max` pasos. */
export function decodeInputs(text: string, max = MAX_STEPS): Intent[] | null {
  if (!/^(?:[a-t](?:[1-9]\d{0,3})?)*$/.test(text)) return null;
  const steps: Intent[] = [];
  for (const [, code, times] of text.matchAll(/([a-t])(\d*)/g)) {
    const n = times ? Number(times) : 1;
    if (steps.length + n > max) return null;
    const intent = decodeIntent(code)!;
    for (let i = 0; i < n; i++) steps.push(intent);
  }
  return steps;
}
