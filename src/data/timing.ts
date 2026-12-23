// Tiempos comunes, en pasos de reglas (30 pasos = 1 segundo). Provisionales.

export const TICK_RATE = 30;

export const TIMING = {
  /** Rodar hacia el rival o rebote: el robot se queda en su casilla. */
  bumpTicks: 6,
  /** Aturdido por cada casilla que te empujan. */
  pushTicksPerCell: 4,
  /** Pasos por casilla durante la embestida. */
  dashStepTicks: 2,
  /** Pausa después de embestir (momento vulnerable). */
  recoverTicks: 10,
  /** Duración de la caída antes de declarar el asalto. */
  fallTicks: 24,
  /** Empujón base al rodar contra el rival. */
  bumpPushCells: 1,
  /** Empujón de la embestida: mínimo (carga mínima) y máximo (carga completa). */
  /** Vuelo del robot al que las cajas lanzan a una esquina. */
  launchTicks: 18,
  dashPushMin: 2,
  dashPushMax: 3,
} as const;
