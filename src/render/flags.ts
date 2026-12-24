import * as THREE from 'three';
import { BoxBatch } from './boxBatch';

// Banderas de bloques en mástiles, al fondo de la pista (delante de las gradas, para que siempre se vean). México y Japón, que ya tienen torneo, van al
// centro con marco dorado; las demás son los países que pueden llegar en actualizaciones.

/** Rectángulo de una bandera de 12 × 8: [columna, fila (desde arriba), ancho, alto, color]. */
type Rect = [number, number, number, number, number];

const W = 0xf4f4f0;
const RED = 0xd0262e;
const GREEN = 0x1f8a4c;
const BLUE = 0x1f3f9a;
const YELLOW = 0xffcf2e;
const BLACK = 0x17171c;
const SKY = 0x74b7ea;

const full = (color: number): Rect => [0, 0, 12, 8, color];
const columns = (a: number, b: number, c: number): Rect[] => [[0, 0, 4, 8, a], [4, 0, 4, 8, b], [8, 0, 4, 8, c]];

const FLAGS: Record<string, Rect[]> = {
  brasil: [full(GREEN), [4, 1, 4, 6, YELLOW], [2, 3, 8, 2, YELLOW], [3, 2, 6, 4, YELLOW], [5, 3, 2, 2, BLUE]],
  usa: [full(W), [0, 0, 12, 1, RED], [0, 2, 12, 1, RED], [0, 4, 12, 1, RED], [0, 6, 12, 1, RED], [0, 0, 6, 4, BLUE], [1, 1, 1, 1, W], [3, 1, 1, 1, W], [2, 2, 1, 1, W], [4, 2, 1, 1, W]],
  espana: [full(RED), [0, 2, 12, 4, YELLOW], [3, 3, 2, 2, RED]],
  francia: columns(BLUE, W, RED),
  mexico: [...columns(GREEN, W, RED), [5, 3, 2, 2, 0x8a5a2c], [5, 5, 2, 1, GREEN]],
  japon: [full(W), [5, 2, 2, 4, RED], [4, 3, 4, 2, RED]],
  italia: columns(GREEN, W, RED),
  alemania: [[0, 0, 12, 3, BLACK], [0, 3, 12, 2, RED], [0, 5, 12, 3, YELLOW]],
  argentina: [full(W), [0, 0, 12, 3, SKY], [0, 5, 12, 3, SKY], [5, 3, 2, 2, YELLOW]],
  china: [full(RED), [1, 1, 3, 3, YELLOW], [5, 0, 1, 1, YELLOW], [6, 2, 1, 1, YELLOW], [6, 4, 1, 1, YELLOW], [5, 5, 1, 1, YELLOW]],
};

const ORDER = ['brasil', 'usa', 'espana', 'francia', 'mexico', 'japon', 'italia', 'alemania', 'argentina', 'china'];
const CELL = 0.115;

export function buildFlags(z: number): THREE.InstancedMesh {
  const b = new BoxBatch();
  ORDER.forEach((name, n) => {
    const x0 = -7.65 + n * 1.7 - 6 * CELL;
    const top = 1.85;
    b.add(0.08, top, 0.08, x0 - 0.12, top / 2, z, 0xc9ced6);
    const played = name === 'mexico' || name === 'japon';
    b.add(12 * CELL + 0.14, 8 * CELL + 0.14, 0.04, x0 + 6 * CELL, top - 4 * CELL, z, played ? 0xe5b53a : 0x3a4160);
    // Cada capa un poco más al frente, para que no parpadeen al encimarse.
    FLAGS[name].forEach(([col, row, w, h, color], layer) =>
      b.add(w * CELL, h * CELL, 0.06, x0 + (col + w / 2) * CELL, top - (row + h / 2) * CELL, z + 0.02 + layer * 0.004, color),
    );
  });
  return b.build(false, new THREE.MeshStandardMaterial({ roughness: 0.75 }));
}
