import type { AiKnobs } from '../ai/brain';

// Perillas de la computadora (ARQUITECTURA.md §2, decisión 14). Provisionales.
// Los 5 rivales del torneo (etapa 6) serán combinaciones de estas mismas perillas.

export type AiLevelId = 'facil' | 'normal' | 'dificil';

export interface AiLevel {
  /** Pelea con las cuchillas laterales. */
  blades?: boolean;
  id: AiLevelId;
  name: string;
  knobs: AiKnobs;
}

export const AI_LEVELS: Record<AiLevelId, AiLevel> = {
  facil: {
    id: 'facil',
    name: 'Fácil',
    knobs: { reactionTicks: 14, aggression: 0.35, mistakeRate: 0.1, edgeCaution: 0.55, dodge: 0.2, chargeFill: 0.25 },
  },
  normal: {
    id: 'normal',
    name: 'Normal',
    knobs: { reactionTicks: 8, aggression: 0.55, mistakeRate: 0.04, edgeCaution: 0.85, dodge: 0.5, chargeFill: 0.5 },
  },
  dificil: {
    id: 'dificil',
    name: 'Difícil',
    blades: true,
    knobs: { reactionTicks: 4, aggression: 0.75, mistakeRate: 0.01, edgeCaution: 1, dodge: 0.85, chargeFill: 0.75 },
  },
};

export const AI_LEVEL_ORDER: AiLevelId[] = ['facil', 'normal', 'dificil'];
