import type { Progress } from '../save/progress';
import { createFalling, stepFalling, type FallingState } from '../rules/fallingFloor';
import { createPaint, PAINT, paintScore, stepPaint, type PaintState } from '../rules/paintFloor';
import type { Cell, GameEvent, Intent, MatchState, RobotStats } from '../rules/types';

// La sala de espera del modo en línea: dos minijuegos que se turnan hasta que llegue un rival.
// Aquí va el orden, los tiempos y las marcas; dibujarlos es cosa del juego.

export const WAIT = {
  /** Para leer cómo se llama y qué hay que hacer. */
  readyTicks: 60,
  /** Para ver el resultado. */
  resultTicks: 75,
};

export type WaitGame = keyof Progress['waitBest'];

export interface WaitResult {
  /** Casillas o pasos. */
  value: number;
  /** Casillas de la computadora, solo en «Pinta el piso». */
  rival: number | null;
  /** Es marca nueva. */
  fresh: boolean;
}

export class WaitRoom {
  /** Minijuegos empezados, sin contar el primero. */
  round = 0;
  phase: 'ready' | 'play' | 'result' = 'ready';
  result: WaitResult | null = null;
  private ticks = 0;
  private stopped = false;
  private paint: PaintState | null = null;
  private falling: FallingState | null = null;
  private readonly best: Progress['waitBest'];

  constructor(
    private readonly stats: [RobotStats, RobotStats],
    best: Progress['waitBest'],
    private readonly save: (game: WaitGame, value: number) => void,
    private readonly seed: () => number,
  ) {
    this.best = { ...best };
    this.begin();
  }

  get game(): WaitGame {
    return this.round % 2 ? 'falling' : 'paint';
  }

  get match(): MatchState {
    return (this.paint ?? this.falling)!.match;
  }

  get warning(): Cell[] {
    return this.falling?.warning ?? [];
  }

  get owner(): PaintState['owner'] | null {
    return this.paint?.owner ?? null;
  }

  get score(): [number, number] | null {
    return this.paint && paintScore(this.paint);
  }

  /** Lo que cuenta para la marca: casillas pintadas o pasos aguantados. */
  get value(): number {
    return this.score?.[0] ?? this.falling!.clock;
  }

  /** Lo que enseña el reloj: lo que queda o lo que llevas. */
  get clock(): number {
    return this.paint?.left ?? this.falling!.clock;
  }

  /** Pasos jugados de este intento. */
  get sinceStart(): number {
    return this.paint ? PAINT.ticks - this.paint.left : (this.falling?.clock ?? 0);
  }

  bestOf(game: WaitGame): number {
    return this.best[game];
  }

  step(intent: Intent): GameEvent[] {
    if (this.stopped) return [];
    if (this.phase === 'ready') {
      if (--this.ticks <= 0) this.phase = 'play';
      return [];
    }
    // Con el resultado a la vista, la caída se termina de ver.
    const events = this.paint ? stepPaint(this.paint, intent) : stepFalling(this.falling!, intent);
    if (this.phase === 'result') {
      if (--this.ticks <= 0) {
        this.round++;
        this.begin();
      }
    } else if ((this.paint ?? this.falling)!.over) {
      this.phase = 'result';
      this.ticks = WAIT.resultTicks;
      const { value } = this;
      this.result = { value, rival: this.score?.[1] ?? null, fresh: value > this.best[this.game] };
      this.record();
    }
    return events;
  }

  /** El mismo minijuego desde el principio. */
  retry(): void {
    this.begin();
  }

  /** Llegó un rival o se salió: se guarda la marca de lo que se estaba jugando. */
  stop(): void {
    if (!this.stopped && this.phase === 'play') this.record();
    this.stopped = true;
  }

  private begin(): void {
    this.phase = 'ready';
    this.ticks = WAIT.readyTicks;
    this.result = null;
    const paint = this.game === 'paint';
    this.paint = paint ? createPaint(...this.stats, this.seed()) : null;
    this.falling = paint ? null : createFalling(this.stats[0], this.seed());
  }

  private record(): void {
    const { game, value } = this;
    if (value <= this.best[game]) return;
    this.best[game] = value;
    this.save(game, value);
  }
}
