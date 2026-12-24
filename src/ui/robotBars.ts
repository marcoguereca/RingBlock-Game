import { buildParts, PART_SOURCES, stockBuild, type Build } from '../data/parts';
import { boostStats, deriveStats } from '../rules/stats';
import { t, type TextKey } from '../i18n';

// Barras de características (elegir robot y taller): cada una comparada con el mejor robot completo
// del catálogo, para que se note lo que da cada pieza.

type Stats = ReturnType<typeof deriveStats>;

const BARS: [TextKey, (s: Stats) => number][] = [
  ['bar.speed', (s) => 1 / s.moveTicks],
  ['bar.weight', (s) => s.weight],
  ['bar.push', (s) => s.force],
  ['bar.charge', (s) => 1 / s.chargeMaxTicks],
  ['bar.grip', (s) => (s.traction ?? 1) - 0.7],
];

const BEST = BARS.map(([, f]) => Math.max(...PART_SOURCES.map((id) => f(deriveStats(buildParts(stockBuild(id)))))));

export const barLabels = () => BARS.map(([key]) => t(key));

/** Valores de 0 a 1, en el orden de barLabels(). */
export function barValues(build: Build, boost = false): number[] {
  const base = deriveStats(buildParts(build));
  const s = boost ? boostStats(base) : base;
  return BARS.map(([, f], i) => Math.min(1, f(s) / BEST[i]));
}
