import * as THREE from 'three';
import type { RobotKit } from '../parts';

// Ayudas para los robots nuevos de Japón (diseño 1.3).

/** Las piezas de un robot nuevo: las cuchillas laterales solo las trae alguno. */
export type RivalKit = Omit<RobotKit, 'sideBlades'> & { sideBlades?: RobotKit['sideBlades'] };

type Pos = [number, number, number];

function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, m);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Cilindro de pocos lados (se ve "de bloque"), acostado sobre el eje que se pida. */
export function cyl(parent: THREE.Object3D, m: THREE.Material, radius: number, length: number, axis: 'x' | 'y' | 'z', pos: Pos, sides = 10, top = radius): THREE.Mesh {
  const mesh = add(parent, new THREE.CylinderGeometry(top, radius, length, sides), m);
  if (axis === 'x') mesh.rotation.z = -Math.PI / 2;
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  mesh.position.set(...pos);
  return mesh;
}

/** Pirámide de base cuadrada (orejas, colmillos, púas). */
export function spike(parent: THREE.Object3D, m: THREE.Material, radius: number, height: number, pos: Pos): THREE.Mesh {
  return cyl(parent, m, radius, height, 'y', pos, 4, 0);
}

/**
 * Lámina con la silueta que se pida. 'xy' = vista de frente (grosor hacia z, centrado en `at`);
 * 'xz' = vista desde arriba (puntos [x, z], con su base a la altura `at`).
 */
export function plate(parent: THREE.Object3D, m: THREE.Material, points: [number, number][], thickness: number, plane: 'xy' | 'xz', at: number): THREE.Mesh {
  const shape = new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  if (plane === 'xy') geo.translate(0, 0, at - thickness / 2);
  else {
    geo.rotateX(Math.PI / 2);
    geo.translate(0, at + thickness, 0);
  }
  geo.computeVertexNormals();
  return add(parent, geo, m);
}

/** Dos ruedas iguales, cada una en su grupo (para que giren sobre su eje). */
export function wheelPair(x: number, y: number, z: number, build: (g: THREE.Group, side: 1 | -1) => void): THREE.Group[] {
  return ([-1, 1] as const).map((s) => {
    const g = new THREE.Group();
    build(g, s);
    g.position.set(s * x, y, z);
    return g;
  });
}
