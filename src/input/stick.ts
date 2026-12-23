import type { Dir } from '../rules/types';

// La palanca (joystick) del celular. El robot solo se mueve en 4 direcciones, así que la inclinación
// se convierte en una de ellas. dx y dy van en radios de la base (1 = en la orilla; +y es abajo).

/** Inclinación mínima para que cuente. */
const DEAD_ZONE = 0.28;
/** En la diagonal, la otra dirección tiene que ganar por este margen: así no brinca entre las dos. */
const SWITCH = 1.25;

export function stickDir(dx: number, dy: number, current: Dir | null): Dir | null {
  if (Math.hypot(dx, dy) < DEAD_ZONE) return null;
  const x = Math.abs(dx);
  const y = Math.abs(dy);
  const holdX = current === 'left' || current === 'right' ? SWITCH : 1;
  const holdY = current === 'up' || current === 'down' ? SWITCH : 1;
  return x * holdX > y * holdY ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
}

/** Dónde va la perilla: sigue al dedo sin salirse de la base. */
export function knobOffset(dx: number, dy: number): { x: number; y: number } {
  const d = Math.hypot(dx, dy);
  return d <= 1 ? { x: dx, y: dy } : { x: dx / d, y: dy / d };
}
