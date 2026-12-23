import { isTile } from './arena';
import { createSeededRandom } from './random';
import type { Arena, Dir } from './types';

// Salida al azar (ARQUITECTURA.md §2.1): cada robot en una casilla al azar de su mitad del ring,
// fuera de la orilla, con separación mínima, y los dos mirándose.

export const SPAWN_MIN_DISTANCE = 3; // provisional, en casillas (distancia por filas + columnas)

export type Spawn = { x: number; y: number; facing: Dir };

export function isEdge(arena: Arena, x: number, y: number): boolean {
  return !isTile(arena, x + 1, y) || !isTile(arena, x - 1, y) || !isTile(arena, x, y + 1) || !isTile(arena, x, y - 1);
}

/** Casillas interiores (no orilla) de la mitad izquierda (side 0) o derecha (side 1). */
export function spawnCells(arena: Arena, side: 0 | 1): { x: number; y: number }[] {
  const mid = (arena.width - 1) / 2;
  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < arena.height; y++) {
    for (let x = 0; x < arena.width; x++) {
      const inHalf = side === 0 ? x < mid : x > mid;
      if (inHalf && isTile(arena, x, y) && !isEdge(arena, x, y)) cells.push({ x, y });
    }
  }
  return cells;
}

/** Hacia dónde mirar para ver al rival: por el eje en que está más lejos (empate: horizontal). */
export function faceTowards(from: { x: number; y: number }, to: { x: number; y: number }): Dir {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'right' : 'left';
  return dy >= 0 ? 'down' : 'up';
}

/** Con 3 o 4 robots: las salidas del mapa, repartidas al azar. */
export function shuffledStarts(arena: Arena, seed: number): Spawn[] {
  const rand = createSeededRandom(seed);
  const starts = arena.starts.map((s) => ({ ...s }));
  for (let i = starts.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [starts[i], starts[j]] = [starts[j], starts[i]];
  }
  return starts;
}

export function randomSpawns(arena: Arena, seed: number): [Spawn, Spawn] {
  const rand = createSeededRandom(seed);
  const left = spawnCells(arena, 0);
  const right = spawnCells(arena, 1);
  const pairs: [{ x: number; y: number }, { x: number; y: number }][] = [];
  for (const a of left) for (const b of right) {
    if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) >= SPAWN_MIN_DISTANCE) pairs.push([a, b]);
  }
  if (pairs.length === 0) throw new Error(`La arena ${arena.id} no tiene salidas válidas.`);
  const [a, b] = pairs[Math.floor(rand() * pairs.length)];
  return [
    { ...a, facing: faceTowards(a, b) },
    { ...b, facing: faceTowards(b, a) },
  ];
}
