import type { ModeConfig } from '../rules/types';

// Tabla de modos (ARQUITECTURA.md §2.8). Todos los tiempos en pasos (30 = 1 s). Provisionales.

const ROUND = 45 * 30;

export const MODES: Record<ModeConfig['id'], ModeConfig> = {
  arcade: {
    id: 'arcade',
    teeter: true,
    teeterTicks: 15, // 0.5 s
    chargeTimeMult: 1,
    dashRangeExtra: 0,
    countdownTicks: 0, // inmediato
    roundTicks: ROUND,
    shrink: true,
    shrinkStartTicks: 30 * 30, // a los 30 s empieza a parpadear la orilla
    shrinkEveryTicks: 3 * 30, // una capa cada 3 s
    shrinkWarnTicks: 30, // parpadea 1 s antes de caer
    hazards: true, // cada ambiente trae su peligro
  },
  pro: {
    id: 'pro',
    teeter: false,
    teeterTicks: 0,
    chargeTimeMult: 1.5,
    dashRangeExtra: 1,
    countdownTicks: 5 * 30, // cuenta de 5 s
    roundTicks: ROUND,
    shrink: false,
    shrinkStartTicks: 0,
    shrinkEveryTicks: 0,
    shrinkWarnTicks: 0,
    hazards: false, // en Clásico solo cambia el paisaje
  },
};

/** Asaltos que hay que ganar para llevarse la partida (mejor de 3). */
export const WINS_NEEDED = 2;
/** Pausa entre asaltos para ver la caída y el resultado. */
export const BETWEEN_ROUNDS_TICKS = 75;
