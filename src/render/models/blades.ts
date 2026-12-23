import * as THREE from 'three';
import { boxMaker, std } from './kit';

// Cuchillas laterales (ARQUITECTURA.md §2.9.1): dos hojas con dientes, una a cada lado. Guardadas
// quedan paradas; al cargar bajan y cubren la casilla de al lado. Sirven para los 3 robots.

const STEEL = 0xc9ced8;
const DANGER = 0xe0321f;
/** Largo de cada hoja: llega a media casilla de al lado y un poco más. */
const LENGTH = 0.95;
const FOLDED = Math.PI * 0.44;

/** Hoja vista desde arriba: punta al final y dientes hacia el frente. `s` = lado (+1 o -1). */
function bladeGeometry(s: number): THREE.BufferGeometry {
  const points: [number, number][] = [
    [0, -0.1],
    [LENGTH - 0.12, -0.1],
    [LENGTH, 0.04],
  ];
  const teeth = 4;
  const step = (LENGTH - 0.2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const x = LENGTH - 0.12 - i * step;
    points.push([x, 0.19], [x - step * 0.75, 0.09]);
  }
  points.push([0, 0.09]);
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x * s, z)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false });
  geo.rotateX(Math.PI / 2); // la hoja queda acostada: la "y" del dibujo pasa al frente (z)
  geo.translate(0, 0.035, 0);
  return geo;
}

export class Blades {
  readonly root = new THREE.Group();
  private readonly sides: { pivot: THREE.Group; mat: THREE.MeshStandardMaterial }[] = [];
  private deploy = 0;

  constructor() {
    const hinge = std(0x2a2d33, { roughness: 0.5, metalness: 0.4 });
    const box = boxMaker(this.root);
    // El lado 0 es la derecha del robot (+x): el mismo orden que bladeCells() en las reglas.
    for (const s of [1, -1]) {
      box(0.12, 0.14, 0.26, hinge, s * 0.42, 0.17, 0.08);
      const mat = std(STEEL, { metalness: 0.65, roughness: 0.32, flatShading: true });
      const pivot = new THREE.Group();
      pivot.position.set(s * 0.46, 0.18, 0.08);
      const blade = new THREE.Mesh(bladeGeometry(s), mat);
      blade.castShadow = true;
      pivot.add(blade);
      this.root.add(pivot);
      this.sides.push({ pivot, mat });
    }
    this.pose();
  }

  /**
   * `down` = abajo (cargando o embistiendo). `danger[lado]` = esa cuchilla está a una casilla de
   * salirse del ring: se pone roja. `ease` 1 = sin animación.
   */
  update(down: boolean, danger: readonly boolean[] = [], ease = 0.3): void {
    this.deploy += ((down ? 1 : 0) - this.deploy) * ease;
    this.pose();
    this.sides.forEach(({ mat }, i) => {
      const red = !!danger[i];
      mat.color.setHex(red ? DANGER : STEEL);
      mat.emissive.setHex(red ? 0x5a0800 : 0x000000);
    });
  }

  private pose(): void {
    this.sides.forEach(({ pivot }, i) => {
      pivot.rotation.z = (i === 0 ? 1 : -1) * (1 - this.deploy) * FOLDED;
    });
  }
}
