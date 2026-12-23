import type { Dir, Intent } from '../rules/types';

// Teclado → intenciones. No toca el estado del juego.

export interface KeyBindings {
  up: string;
  down: string;
  left: string;
  right: string;
  charge: string;
}

export const PLAYER_KEYS: KeyBindings[] = [
  { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', charge: 'KeyF' },
  { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', charge: 'KeyL' },
];

/** Un toque rápido mientras rueda se recuerda este número de pasos. */
const BUFFER_TICKS = 6;

interface PlayerKeys {
  held: Dir[]; // en orden de pulsación: la última manda
  charge: boolean;
  pressed: Dir | null; // pulsación nueva aún no leída
  buffered: Dir | null;
  bufferLeft: number;
}

export class KeyboardInput {
  private readonly players: PlayerKeys[];
  private readonly codeMap = new Map<string, { player: number; action: Dir | 'charge' }>();
  private readonly listeners: Array<() => void> = [];

  constructor(
    target: Window,
    bindings: KeyBindings[] = PLAYER_KEYS,
    private readonly onKey: (code: string) => void = () => {},
  ) {
    this.players = bindings.map(() => ({ held: [], charge: false, pressed: null, buffered: null, bufferLeft: 0 }));
    bindings.forEach((b, player) => {
      for (const action of ['up', 'down', 'left', 'right', 'charge'] as const) {
        this.codeMap.set(b[action], { player, action });
      }
    });

    const down = (e: KeyboardEvent) => {
      const hit = this.codeMap.get(e.code);
      if (!hit) {
        if (!e.repeat) this.onKey(e.code);
        return;
      }
      e.preventDefault();
      if (e.repeat) return;
      this.press(hit.player, hit.action);
    };
    const up = (e: KeyboardEvent) => {
      const hit = this.codeMap.get(e.code);
      if (hit) this.release(hit.player, hit.action);
    };
    const blur = () => this.clear();

    target.addEventListener('keydown', down);
    target.addEventListener('keyup', up);
    target.addEventListener('blur', blur);
    this.listeners.push(
      () => target.removeEventListener('keydown', down),
      () => target.removeEventListener('keyup', up),
      () => target.removeEventListener('blur', blur),
    );
  }

  /** Aprieta una dirección o la embestida. Lo usan el teclado y los controles táctiles. */
  press(player: number, action: Dir | 'charge'): void {
    const p = this.players[player];
    if (!p) return;
    if (action === 'charge') p.charge = true;
    else {
      p.held = p.held.filter((d) => d !== action).concat(action);
      p.pressed = action;
      p.buffered = action;
      p.bufferLeft = BUFFER_TICKS;
    }
  }

  /** Suelta una dirección o la embestida. */
  release(player: number, action: Dir | 'charge'): void {
    const p = this.players[player];
    if (!p) return;
    if (action === 'charge') p.charge = false;
    else p.held = p.held.filter((d) => d !== action);
  }

  /**
   * Intención del jugador para este paso. `ready` = su robot puede actuar ahora; si es así, el
   * toque guardado se gasta y no provoca un segundo movimiento.
   */
  sample(player: number, ready: boolean): Intent {
    const p = this.players[player];
    const top = p.held.length ? p.held[p.held.length - 1] : null;
    const move = top ?? (p.bufferLeft > 0 ? p.buffered : null);
    const movePressed = p.pressed !== null;
    if (ready) {
      p.pressed = null;
      p.bufferLeft = 0;
    } else if (p.bufferLeft > 0) p.bufferLeft--;
    return { move, movePressed, charge: p.charge };
  }

  clear(): void {
    for (const p of this.players) Object.assign(p, { held: [], charge: false, pressed: null, buffered: null, bufferLeft: 0 });
  }

  dispose(): void {
    for (const off of this.listeners) off();
  }
}
