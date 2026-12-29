// Un jugador de mentira que juega el reto como lo haría el juego, anotando lo que aprieta.
import { createBrain, think, type AiKnobs } from '../../src/ai/brain';
import { buildParts, stockBuild } from '../../src/data/parts';
import { ROBOT_ORDER } from '../../src/data/robots';
import { judge, type Challenge, type Verdict } from '../../src/rules/challenge';
import { createRun, stepRun } from '../../src/rules/replay';
import { deriveStats } from '../../src/rules/stats';
import type { Intent } from '../../src/rules/types';

export const BOTS: AiKnobs[] = [
  { reactionTicks: 2, aggression: 0.75, mistakeRate: 0, edgeCaution: 1, dodge: 0.95, chargeFill: 0.7, counter: 0.6 },
  { reactionTicks: 3, aggression: 0.3, mistakeRate: 0.02, edgeCaution: 1, dodge: 0.9, chargeFill: 0.3, counter: 1 },
  { reactionTicks: 2, aggression: 1, mistakeRate: 0.02, edgeCaution: 0.9, dodge: 0.6, chargeFill: 0.1 },
];

export const STOCK = ROBOT_ORDER.map((id) => deriveStats(buildParts(stockBuild(id))));

export interface Played {
  verdict: Verdict | null;
  ticks: number;
  steps: Intent[];
  where: string;
}

export function play(c: Challenge, robot: number, knobs: AiKnobs, botSeed: number): Played {
  const run = createRun(c, STOCK[robot]);
  const me = createBrain(0, knobs, botSeed);
  const steps: Intent[] = [];
  let verdict: Verdict | null = null;
  while (!verdict && steps.length < 30 * 120) {
    // También durante la cuenta regresiva, como hace el juego con los botones apretados.
    const intent = think(me, run.bout.match);
    steps.push(intent);
    verdict = judge(c, stepRun(run, intent));
  }
  return { verdict, ticks: run.bout.clock, steps, where: run.bout.match.robots.map((r) => `${r.x},${r.y}`).join(' ') };
}

/** La primera partida ganada de ese reto entre varios jugadores de prueba. */
export function winning(c: Challenge): Played & { robot: number } {
  for (let n = 0; n < 60; n++) {
    const played = play(c, n % 3, BOTS[Math.floor(n / 3) % 3], c.seed + n * 31);
    if (played.verdict === 'won') return { ...played, robot: n % 3 };
  }
  throw new Error(`sin victoria: ${c.kind} ${c.rivals.join('+')}`);
}
