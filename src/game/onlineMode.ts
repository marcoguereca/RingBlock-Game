import type { Online, OnlineState } from '../net/online';
import type { Start } from '../net/protocol';
import type { BoutEvent } from '../rules/bout';
import type { WaitRoom } from './waitRoom';

// El modo en línea de principio a fin: la sala de espera, el rival que llega y la pelea. Dibujar y
// sonar es cosa del juego.

export type How = { kind: 'buscar' } | { kind: 'invitar' } | { kind: 'entrar'; codigo: string; pase?: string };

export interface OnlineHooks {
  onState(state: OnlineState): void;
  onEvents(events: BoutEvent[]): void;
}

export class OnlineMode {
  readonly net: Online;
  /** Los minijuegos, mientras no hay rival. */
  wait: WaitRoom | null;
  /** La pelea en curso o la que acaba de terminar. */
  start: Start | null = null;
  private left = false;

  constructor(
    readonly how: How,
    room: WaitRoom,
    connect: (hooks: OnlineHooks) => Online,
    private readonly hooks: OnlineHooks,
  ) {
    this.wait = room;
    this.net = connect({
      onState: (s) => this.changed(s),
      onEvents: (e) => {
        if (!this.left) hooks.onEvents(e);
      },
    });
  }

  /** Aparte del constructor: el primer aviso llega de inmediato. */
  begin(): void {
    if (this.how.kind === 'buscar') this.net.search();
    else if (this.how.kind === 'entrar') this.net.join(this.how.codigo, this.how.pase);
    else void this.net.invite();
  }

  get fighting(): boolean {
    return !!this.start;
  }

  /** Ya hay un final a la vista: por el resultado o porque se perdió la sala. */
  get over(): boolean {
    return this.fighting && (this.net.state.s === 'fin' || this.net.state.s === 'adios');
  }

  leave(): void {
    if (this.left) return;
    this.left = true;
    this.wait?.stop();
    this.wait = null;
    this.net.close();
  }

  private changed(state: OnlineState): void {
    if (this.left) return;
    if (state.s === 'encontrado') {
      // Guarda la marca del minijuego que se estaba jugando.
      this.wait?.stop();
      this.wait = null;
      this.start = state.inicio;
    }
    this.hooks.onState(state);
  }
}
