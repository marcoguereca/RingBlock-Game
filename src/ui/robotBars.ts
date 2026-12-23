import { buildParts, PART_SOURCES, stockBuild, type Build } from '../data/parts';
import { boostStats, deriveStats } from '../rules/stats';

// Barras de características (elegir robot y taller): cada una comparada con el mejor robot completo
// del catálogo, para que se note lo que da cada pieza.

type Stats = ReturnType<typeof deriveStats>;

const BARS: [string, (s: Stats) => number][] = [
  ['Velocidad', (s) => 1 / s.moveTicks],
  ['Peso', (s) => s.weight],
  ['Empuje', (s) => s.force],
  ['Carga rápida', (s) => 1 / s.chargeMaxTicks],
  ['Agarre', (s) => (s.traction ?? 1) - 0.7],
];

const BEST = BARS.map(([, f]) => Math.max(...PART_SOURCES.map((id) => f(deriveStats(buildParts(stockBuild(id)))))));

export const BAR_LABELS = BARS.map(([label]) => label);

/** Valores de 0 a 1, en el orden de BAR_LABELS. */
export function barValues(build: Build, boost = false): number[] {
  const base = deriveStats(buildParts(build));
  const s = boost ? boostStats(base) : base;
  return BARS.map(([, f], i) => Math.min(1, f(s) / BEST[i]));
}
