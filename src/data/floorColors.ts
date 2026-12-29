import { bodyColor, PAINTS, paintSwatch, type PaintId } from './paints';
import { isOriginal, type PartSource } from './parts';
import type { RobotId } from './robots';

// De qué color deja el piso cada robot en «Pinta el piso»: el suyo, mientras se note en el ring.

const rgb = (c: number) => [c >> 16, (c >> 8) & 255, c & 255];
const apart = (a: number, b: number) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
/** Las casillas moradas y la orilla crema del ring en el patio (PLAY en render/arenaView.ts). */
const RING = [0x46325e, 0x523c6c, 0xfff1c9];
const shows = (c: number) => {
  const v = rgb(c);
  return Math.max(...v) - Math.min(...v) > 60 && RING.every((r) => apart(c, r) > 70);
};
/** Para los que son blancos o negros por completo. */
const FALLBACK = 0xff7a3c;

export function floorColor(source: PartSource, paint: PaintId): number {
  const colors = [bodyColor(source, paint)];
  if (isOriginal(source)) colors.push(paintSwatch(source as RobotId, paint).accent);
  return colors.find(shows) ?? FALLBACK;
}

/** Robots de la computadora: el que más se distinga del color de la persona. */
const RIVALS: { robot: RobotId; paint: PaintId }[] = [
  { robot: 'speedy', paint: 'cobalto' },
  { robot: 'titan', paint: 'oro' },
  { robot: 'speedy', paint: 'rosa' },
  { robot: 'titan', paint: 'turquesa' },
];

export function paintRival(mine: number): { robot: RobotId; paint: PaintId } {
  const far = (r: (typeof RIVALS)[number]) => apart(mine, PAINTS[r.paint].main!);
  return RIVALS.reduce((a, b) => (far(b) > far(a) ? b : a));
}
