import type { AiKnobs } from '../ai/brain';
import type { Country, EnvironmentId } from './environments';
import type { PaintId } from './paints';
import type { RivalId } from './parts';

// Torneo en escalera por países (ARQUITECTURA.md §2.10, decisiones 11 y 14; fases desde la 1.1).
// Cada rival es un piloto con su robot, su pintura y sus perillas. Al vencerlo por primera vez te
// quedas con su pintura. Los rivales van en una sola fila: Japón (0 a 4) y luego México (5 en
// adelante). Así el guardado solo cuenta cuántos llevas y uno de la 1.0 sigue sirviendo.
// Nombres y números provisionales.

export interface Rival {
  /** Pelea con las cuchillas laterales. */
  blades?: boolean;
  /** Sin cuchillas, pero con un robot mejorado (más rápido, pesado y fuerte). */
  boost?: boolean;
  id: RivalId;
  name: string;
  /** Pintura con la que pelea y que ganas al vencerlo. */
  paint: PaintId;
  knobs: AiKnobs;
  /**
   * Más suave la primera vez que se pelea en el torneo, para que la dificultad suba de a poco.
   * Aparte de `knobs` a propósito: el reto del día y el servidor de récords repiten con `knobs`.
   */
  first?: Partial<AiKnobs>;
  /** Dónde se pelea contra este rival (y qué ambiente desbloquea para 1 y 2 jugadores). */
  environment: EnvironmentId;
  country: Country;
}

/** Con tantas victorias el rival ya pelea con toda su fuerza (`knobs`). */
const FULL_AT = 2;

/** De `first` a `knobs`, según cuántas veces lo has vencido. */
function warmKnobs({ knobs, first }: Rival, wins: number): AiKnobs {
  const out = { ...knobs };
  const p = Math.min(1, wins / FULL_AT);
  for (const [k, v] of Object.entries(first ?? {}) as [keyof AiKnobs, number][]) out[k] = v + ((knobs[k] ?? 0) - v) * p;
  out.reactionTicks = Math.round(out.reactionTicks);
  return out;
}

/**
 * El rival en el torneo. La primera vez va más suave; en su revancha, con cada victoria anterior reacciona antes, se equivoca menos y esquiva
 * más. `wins` = cuántas veces lo has vencido.
 */
export function rivalKnobs(rival: Rival, wins: number): AiKnobs {
  const k = warmKnobs(rival, Math.max(0, wins));
  if (wins <= 0) return k;
  return {
    ...k,
    reactionTicks: Math.max(2, k.reactionTicks - wins),
    mistakeRate: k.mistakeRate * 0.6 ** wins,
    dodge: Math.max(k.dodge, Math.min(0.95, k.dodge + 0.08 * wins)),
    edgeCaution: Math.min(1, k.edgeCaution + 0.05 * wins),
  };
}

/** Fase del torneo: un país con 5 lugares. `planned` = rivales que tendrá al terminar la 1.1. */
export interface Phase {
  id: Country;
  /** Índice en RIVALS de su primer rival. */
  from: number;
  planned: number;
}

export const PHASES: readonly Phase[] = [
  { id: 'japon', from: 0, planned: 5 },
  { id: 'mexico', from: 5, planned: 5 },
];

/** Fase de un rival (por su índice en RIVALS). */
export function phaseOf(index: number): Phase {
  for (let i = PHASES.length - 1; i >= 0; i--) if (index >= PHASES[i].from) return PHASES[i];
  return PHASES[0];
}

/** Rivales que ya existen en una fase (nunca más que `planned`). */
export function phaseRivals(phase: Phase): number[] {
  const out: number[] = [];
  for (let i = phase.from; i < Math.min(RIVALS.length, phase.from + phase.planned); i++) out.push(i);
  return out;
}

export const RIVALS: readonly Rival[] = [
  {
    id: 'koi',
    name: 'Koi',
    paint: 'cobalto',
    knobs: { reactionTicks: 15, aggression: 0.3, mistakeRate: 0.12, edgeCaution: 0.5, dodge: 0.15, chargeFill: 0.25 },
    environment: 'mar',
    country: 'japon',
  },
  {
    id: 'tanuki',
    name: 'Tanuki',
    paint: 'jade',
    knobs: { reactionTicks: 13, aggression: 0.25, mistakeRate: 0.09, edgeCaution: 0.85, dodge: 0.2, chargeFill: 0.4 },
    first: { reactionTicks: 24, aggression: 0.2, mistakeRate: 0.12, dodge: 0.05 },
    environment: 'bambu',
    country: 'japon',
  },
  {
    id: 'kitsune',
    name: 'Kitsune',
    paint: 'ceniza',
    knobs: { reactionTicks: 8, aggression: 0.9, mistakeRate: 0.05, edgeCaution: 0.6, dodge: 0.3, chargeFill: 0.3 },
    first: { reactionTicks: 11, mistakeRate: 0.12, dodge: 0.26 },
    environment: 'azotea',
    country: 'japon',
  },
  {
    id: 'saru',
    name: 'Saru',
    paint: 'grana',
    knobs: { reactionTicks: 8, aggression: 0.6, mistakeRate: 0.05, edgeCaution: 0.9, dodge: 0.4, chargeFill: 0.85 },
    first: { reactionTicks: 13, mistakeRate: 0.12, dodge: 0.28 },
    environment: 'nevado',
    country: 'japon',
  },
  {
    id: 'ryu',
    blades: true,
    name: 'Ryu',
    paint: 'oro',
    knobs: { reactionTicks: 6, aggression: 0.7, mistakeRate: 0.03, edgeCaution: 0.95, dodge: 0.6, chargeFill: 0.7 },
    first: { reactionTicks: 12, mistakeRate: 0.05, dodge: 0.42 },
    environment: 'volcan',
    country: 'japon',
  },
  // --- México (etapa 11): juegan mejor que los de Japón. ---
  {
    id: 'axolotl',
    boost: true,
    name: 'Axolotl',
    paint: 'rosa',
    knobs: { reactionTicks: 7, aggression: 0.55, mistakeRate: 0.04, edgeCaution: 0.9, dodge: 0.45, chargeFill: 0.85 },
    environment: 'trajinera',
    country: 'mexico',
  },
  {
    id: 'colibri',
    blades: true,
    name: 'Colibrí',
    paint: 'turquesa',
    knobs: { reactionTicks: 5, aggression: 0.75, mistakeRate: 0.02, edgeCaution: 0.85, dodge: 0.8, chargeFill: 0.35 },
    environment: 'mercado',
    country: 'mexico',
  },
  {
    id: 'coyote',
    boost: true,
    name: 'Coyote',
    paint: 'arena',
    knobs: { reactionTicks: 5, aggression: 0.45, mistakeRate: 0.04, edgeCaution: 0.95, dodge: 0.5, chargeFill: 0.55, counter: 0.25 },
    environment: 'desierto',
    country: 'mexico',
  },
  {
    id: 'quetzal',
    blades: true,
    name: 'Quetzal',
    paint: 'quetzal',
    knobs: { reactionTicks: 4, aggression: 0.65, mistakeRate: 0.03, edgeCaution: 0.95, dodge: 0.65, chargeFill: 0.7 },
    environment: 'lluvia',
    country: 'mexico',
  },
  {
    id: 'jaguar',
    boost: true,
    name: 'Jaguar',
    paint: 'jaguar',
    knobs: { reactionTicks: 3, aggression: 0.75, mistakeRate: 0.005, edgeCaution: 1, dodge: 0.9, chargeFill: 0.65, counter: 0.6 },
    environment: 'piramide',
    country: 'mexico',
  },
];
