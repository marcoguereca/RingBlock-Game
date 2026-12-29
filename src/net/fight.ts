import { RING_CLASICO } from '../data/arenas';
import { ENVIRONMENTS } from '../data/environments';
import { MODES } from '../data/modes';
import { buildParts } from '../data/parts';
import { parseArena } from '../rules/arena';
import { createBout, stepBout, type BoutEvent, type BoutState } from '../rules/bout';
import { step } from '../rules/match';
import { decodeInputs, decodeIntent } from '../rules/replay';
import { deriveStats } from '../rules/stats';
import { NO_INTENT, type Intent, type MatchState, type RobotState } from '../rules/types';
import { MAX_ONLINE_STEPS, type Side, type Start } from './protocol';

// La pelea en línea: el servidor y los dos juegos la repiten con las mismas órdenes.

const ring = parseArena(RING_CLASICO);

export function createOnlineBout(s: Pick<Start, 'semilla' | 'lugar' | 'jugadores'>): BoutState {
  const stats = s.jugadores.map((p) => deriveStats(buildParts(p.robot)));
  return createBout(ring, MODES.arcade, stats, s.semilla, ENVIRONMENTS[s.lugar].hazard);
}

/** Número corto que resume la pelea (FNV-1a): si no coincide, algo se repitió distinto. */
export function boutHash(b: BoutState): number {
  const m = b.match;
  const robots = m.robots.map((r) => [r.x, r.y, r.facing, r.mode, r.timer, r.charge, r.heat]);
  const text = JSON.stringify([b.round, b.repeats, b.wins, b.clock, b.phase, b.phaseTicks, m.arena.tiles, m.ice, m.blocks, robots]);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

const gone = (r: RobotState) => r.mode === 'falling' || r.mode === 'out';

export class OnlineFight {
  readonly bout: BoutState;
  readonly side: Side;
  private done = 0;
  private last: [Intent, Intent] = [NO_INTENT, NO_INTENT];

  constructor(start: Start) {
    this.bout = createOnlineBout(start);
    this.side = start.lado;
    const [a, b] = start.ordenes.map((text) => decodeInputs(text, MAX_ONLINE_STEPS) ?? []);
    for (let i = 0; i < Math.min(a.length, b.length); i++) this.advance([a[i], b[i]]);
  }

  /** Pasos confirmados por el servidor. */
  get steps(): number {
    return this.done;
  }

  /** 'falta' si no es el paso que sigue: hay que pedir la pelea otra vez. */
  apply(n: number, letters: string): BoutEvent[] | 'falta' {
    const a = decodeIntent(letters.charAt(0));
    const b = decodeIntent(letters.charAt(1));
    if (n !== this.done + 1 || !a || !b) return 'falta';
    return this.advance([a, b]);
  }

  matches(n: number, hash: number): boolean {
    return n === this.done && boutHash(this.bout) === hash;
  }

  /**
   * Cómo se vería la pelea en el paso `until` con mis órdenes y la última conocida del rival. Solo para
   * dibujar: caídas, peligros y la orilla salen de lo confirmado.
   */
  predict(own: ReadonlyMap<number, Intent>, until: number): MatchState {
    const { match, phase } = this.bout;
    if (phase !== 'fighting' || until <= this.done) return match;
    const rival = { ...this.last[1 - this.side], movePressed: false };
    const run = (to: number): [MatchState, number] => {
      const view = structuredClone(match);
      // Como en el servidor: lo que apreto sigue igual hasta que cambie.
      let mine = this.last[this.side];
      for (let n = this.done + 1; n <= to; n++) {
        mine = own.get(n) ?? mine;
        step(view, this.side === 0 ? [mine, rival] : [rival, mine]);
        if (view.robots.some((r, i) => gone(r) && !gone(match.robots[i]))) return [view, n];
      }
      return [view, 0];
    };
    const [view, fell] = run(until);
    return fell ? run(fell - 1)[0] : view;
  }

  private advance(intents: [Intent, Intent]): BoutEvent[] {
    this.last = intents;
    this.done++;
    return stepBout(this.bout, intents);
  }
}
