import { CELLS, cellKey, type Point } from '../data/street';

// Cómo se rueda por la calle del menú. Sin dibujo: solo dice a dónde se puede ir.

/** Lo más alto que sube un robot de una casilla a otra (la orilla del ring). */
const STEP = 0.55;
/** Casillas por segundo al ir solo, si queda cerca. */
const SPEED = 8;
/** Lo más que dura un viaje automático, en segundos. */
const LONGEST = 1.5;
/** Lo que sobresale el robot de su centro. */
const REACH = 0.3;
const SIDES: readonly Point[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const at = (x: number, z: number) => CELLS.get(cellKey(Math.round(x), Math.round(z)));

/** ¿Se puede pasar de una casilla a otra que está junto? */
function canStep(fromX: number, fromZ: number, x: number, z: number): boolean {
  const from = at(fromX, fromZ);
  const to = at(x, z);
  return !!from && !!to && !to.block && Math.abs(to.y - from.y) <= STEP;
}

/** Alto del piso donde está el robot. */
export const floorY = (x: number, z: number): number => at(x, z)?.y ?? 0;

/** El camino más corto, casilla por casilla y sin la de salida. Vacío si ya está ahí o no se puede llegar. */
export function pathTo(from: Point, to: Point): Point[] {
  const start = cellKey(...from);
  const goal = cellKey(...to);
  const came = new Map<string, Point | null>([[start, null]]);
  const queue: Point[] = [from];
  for (let i = 0; i < queue.length && !came.has(goal); i++) {
    const [x, z] = queue[i];
    for (const [dx, dz] of SIDES) {
      const k = cellKey(x + dx, z + dz);
      if (came.has(k) || !canStep(x, z, x + dx, z + dz)) continue;
      came.set(k, queue[i]);
      queue.push([x + dx, z + dz]);
    }
  }
  if (start === goal || !came.has(goal)) return [];
  const out: Point[] = [];
  for (let p: Point | null = to; p && cellKey(...p) !== start; p = came.get(cellKey(...p))!) out.unshift(p);
  return out;
}

/** Velocidad de un viaje automático: si queda lejos, rueda más rápido. */
export const rollSpeed = (cells: number): number => Math.max(SPEED, cells / LONGEST);

/** Avanza `step` hacia (dx, dz). Si topa con algo, se desliza por la orilla. */
export function drive(pos: { x: number; z: number }, dx: number, dz: number, step: number): { x: number; z: number } {
  const len = Math.hypot(dx, dz);
  if (!len) return pos;
  let { x, z } = pos;
  const nx = x + (dx / len) * step;
  const nz = z + (dz / len) * step;
  if (dx && canStep(x, z, nx + Math.sign(dx) * REACH, z)) x = nx;
  if (dz && canStep(x, z, x, nz + Math.sign(dz) * REACH)) z = nz;
  return { x, z };
}
