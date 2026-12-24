// En qué momento está la pantalla del reto del día.

export type ChallengeStage = 'ready' | 'retry' | 'celebrate' | 'done';

/** `done`: hoy ya se cumplió. `result`: cómo fue la pelea de la que se vuelve, si se vuelve de una. */
export function stageOf(done: boolean, result: { won: boolean; fresh: boolean } | null): ChallengeStage {
  if (result?.fresh) return 'celebrate';
  if (done) return 'done';
  return result && !result.won ? 'retry' : 'ready';
}
