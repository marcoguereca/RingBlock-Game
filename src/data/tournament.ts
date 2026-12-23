import type { AiKnobs } from '../ai/brain';
import type { Country, EnvironmentId } from './environments';
import type { PaintId } from './paints';
import type { RobotId } from './robots';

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
  id: string;
  name: string;
  robot: RobotId;
  /** Pintura con la que pelea y que ganas al vencerlo. */
  paint: PaintId;
  blurb: string;
  knobs: AiKnobs;
  /** Dónde se pelea contra este rival (y qué ambiente desbloquea para 1 y 2 jugadores). */
  environment: EnvironmentId;
  country: Country;
}

/** Fase del torneo: un país con 5 lugares. `planned` = rivales que tendrá al terminar la 1.1. */
export interface Phase {
  id: Country;
  name: string;
  /** Índice en RIVALS de su primer rival. */
  from: number;
  planned: number;
}

export const PHASES: readonly Phase[] = [
  { id: 'japon', name: 'Japón', from: 0, planned: 5 },
  { id: 'mexico', name: 'México', from: 5, planned: 5 },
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
    robot: 'speedy',
    paint: 'cobalto',
    blurb: 'Novato nervioso: reacciona lento y se equivoca seguido.',
    knobs: { reactionTicks: 15, aggression: 0.3, mistakeRate: 0.12, edgeCaution: 0.5, dodge: 0.15, chargeFill: 0.25 },
    environment: 'mar',
    country: 'japon',
  },
  {
    id: 'tanuki',
    name: 'Tanuki',
    robot: 'brick',
    paint: 'jade',
    blurb: 'Tímido: se queda en el centro y casi no ataca.',
    knobs: { reactionTicks: 11, aggression: 0.25, mistakeRate: 0.06, edgeCaution: 0.85, dodge: 0.35, chargeFill: 0.4 },
    environment: 'bambu',
    country: 'japon',
  },
  {
    id: 'kitsune',
    name: 'Kitsune',
    robot: 'speedy',
    paint: 'ceniza',
    blurb: 'Kamikaze: embiste todo el tiempo, aunque arriesgue.',
    knobs: { reactionTicks: 8, aggression: 0.9, mistakeRate: 0.05, edgeCaution: 0.6, dodge: 0.3, chargeFill: 0.3 },
    environment: 'azotea',
    country: 'japon',
  },
  {
    id: 'saru',
    name: 'Saru',
    robot: 'titan',
    paint: 'grana',
    blurb: 'Paciente: carga embestidas largas que te mandan lejos.',
    knobs: { reactionTicks: 6, aggression: 0.6, mistakeRate: 0.03, edgeCaution: 0.9, dodge: 0.6, chargeFill: 0.85 },
    environment: 'nevado',
    country: 'japon',
  },
  {
    id: 'ryu',
    blades: true,
    name: 'Ryu',
    robot: 'brick',
    paint: 'oro',
    blurb: 'El campeón: casi no falla y no se deja sacar.',
    knobs: { reactionTicks: 4, aggression: 0.7, mistakeRate: 0.01, edgeCaution: 1, dodge: 0.85, chargeFill: 0.7 },
    environment: 'volcan',
    country: 'japon',
  },
  // --- México (etapa 11): juegan mejor que los de Japón. ---
  {
    id: 'axolotl',
    boost: true,
    name: 'Axolotl',
    robot: 'titan',
    paint: 'rosa',
    blurb: 'Tranquilo y fuerte: espera su momento y te carga desde lejos.',
    knobs: { reactionTicks: 6, aggression: 0.55, mistakeRate: 0.03, edgeCaution: 0.9, dodge: 0.6, chargeFill: 0.85 },
    environment: 'trajinera',
    country: 'mexico',
  },
  {
    id: 'colibri',
    blades: true,
    name: 'Colibrí',
    robot: 'speedy',
    paint: 'turquesa',
    blurb: 'Rapidísimo: se quita a tiempo y pica por los lados.',
    knobs: { reactionTicks: 5, aggression: 0.75, mistakeRate: 0.02, edgeCaution: 0.85, dodge: 0.8, chargeFill: 0.35 },
    environment: 'mercado',
    country: 'mexico',
  },
  {
    id: 'coyote',
    boost: true,
    name: 'Coyote',
    robot: 'speedy',
    paint: 'arena',
    blurb: 'Astuto: espera a que cargues y te pega por donde no apuntas.',
    knobs: { reactionTicks: 4, aggression: 0.45, mistakeRate: 0.015, edgeCaution: 0.95, dodge: 0.75, chargeFill: 0.55, counter: 0.85 },
    environment: 'desierto',
    country: 'mexico',
  },
  {
    id: 'quetzal',
    blades: true,
    name: 'Quetzal',
    robot: 'titan',
    paint: 'quetzal',
    blurb: 'Elegante: cuida la orilla como nadie y casi no cae en trampas.',
    knobs: { reactionTicks: 4, aggression: 0.65, mistakeRate: 0.01, edgeCaution: 1, dodge: 0.85, chargeFill: 0.7 },
    environment: 'lluvia',
    country: 'mexico',
  },
  {
    id: 'jaguar',
    boost: true,
    name: 'Jaguar',
    robot: 'brick',
    paint: 'jaguar',
    blurb: 'El jefe de México: pesado, veloz para decidir y sabe contraatacar.',
    knobs: { reactionTicks: 3, aggression: 0.75, mistakeRate: 0.005, edgeCaution: 1, dodge: 0.9, chargeFill: 0.65, counter: 0.6 },
    environment: 'piramide',
    country: 'mexico',
  },
];
