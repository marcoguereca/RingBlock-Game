import type { AiKnobs } from '../ai/brain';
import type { EnvironmentId } from './environments';
import type { PaintId } from './paints';
import type { RobotId } from './robots';

// Torneo de 5 rivales en escalera (ARQUITECTURA.md §2.10, decisiones 11 y 14). Cada rival es un
// piloto con su robot, su pintura y sus perillas. Al vencerlo por primera vez te quedas con su
// pintura. Nombres y números provisionales.

export interface Rival {
  id: string;
  name: string;
  robot: RobotId;
  /** Pintura con la que pelea y que ganas al vencerlo. */
  paint: PaintId;
  blurb: string;
  knobs: AiKnobs;
  /** Dónde se pelea contra este rival (y qué ambiente desbloquea para 1 y 2 jugadores). */
  environment: EnvironmentId;
  /** Lugar que ya se ve en el mapa pero todavía no se construye (hasta la etapa 10 pelean en el mar). */
  comingSoon?: string;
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
  },
  {
    id: 'tanuki',
    name: 'Tanuki',
    robot: 'brick',
    paint: 'jade',
    blurb: 'Tímido: se queda en el centro y casi no ataca.',
    knobs: { reactionTicks: 11, aggression: 0.25, mistakeRate: 0.06, edgeCaution: 0.85, dodge: 0.35, chargeFill: 0.4 },
    environment: 'bambu',
  },
  {
    id: 'kitsune',
    name: 'Kitsune',
    robot: 'speedy',
    paint: 'ceniza',
    blurb: 'Kamikaze: embiste todo el tiempo, aunque arriesgue.',
    knobs: { reactionTicks: 8, aggression: 0.9, mistakeRate: 0.05, edgeCaution: 0.6, dodge: 0.3, chargeFill: 0.3 },
    environment: 'mar', // etapa 10: azotea de la torre roja
    comingSoon: 'Azotea de la torre roja',
  },
  {
    id: 'saru',
    name: 'Saru',
    robot: 'titan',
    paint: 'grana',
    blurb: 'Paciente: carga embestidas largas que te mandan lejos.',
    knobs: { reactionTicks: 6, aggression: 0.6, mistakeRate: 0.03, edgeCaution: 0.9, dodge: 0.6, chargeFill: 0.85 },
    environment: 'mar', // etapa 10: monte nevado
    comingSoon: 'Monte nevado',
  },
  {
    id: 'ryu',
    name: 'Ryu',
    robot: 'brick',
    paint: 'oro',
    blurb: 'El campeón: casi no falla y no se deja sacar.',
    knobs: { reactionTicks: 4, aggression: 0.7, mistakeRate: 0.01, edgeCaution: 1, dodge: 0.85, chargeFill: 0.7 },
    environment: 'volcan',
  },
];
