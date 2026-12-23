import { ROBOT_ORDER, ROBOTS, withBlades, type RobotId } from '../data/robots';
import { boostStats, deriveStats } from '../rules/stats';

// Barras de características de la pantalla de elegir robot y del garaje: cada una comparada con el
// mejor de los tres robots sin cuchillas.

type Stats = ReturnType<typeof deriveStats>;

const BARS: [string, (s: Stats) => number][] = [
  ['Velocidad', (s) => 1 / s.moveTicks],
  ['Peso', (s) => s.weight],
  ['Empuje', (s) => s.force],
  ['Carga rápida', (s) => 1 / s.chargeMaxTicks],
];

const BEST = BARS.map(([, f]) => Math.max(...ROBOT_ORDER.map((id) => f(deriveStats(ROBOTS[id].parts)))));

export const BAR_LABELS = BARS.map(([label]) => label);

/** Valores de 0 a 1, en el orden de BAR_LABELS. */
export function barValues(id: RobotId, blades = false, boost = false): number[] {
  const base = deriveStats(withBlades(ROBOTS[id].parts, blades));
  const s = boost ? boostStats(base) : base;
  return BARS.map(([, f], i) => Math.min(1, f(s) / BEST[i]));
}
