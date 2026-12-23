import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { RobotModel } from './kit';

// Robots por piezas (ARQUITECTURA.md §2.9). Cada pieza se arma en las mismas medidas, para que a
// futuro se puedan intercambiar: centro de la casilla en el piso, frente hacia +Z, ancho 0.66,
// ruedas atrás (z = -0.2) y la cuchilla central de z = 0.18 al frente.

export interface SideBlades {
  readonly root: THREE.Group;
  /** `down` = abajo. `danger[lado]` = se pone roja (lado 0 = +x). `ease` 1 = sin animación. */
  update(down: boolean, danger?: readonly boolean[], ease?: number): void;
}

export interface RobotKit {
  body(): THREE.Group;
  motors(): THREE.Group;
  /** Un grupo por rueda, centrado en su eje. */
  wheels(): THREE.Group[];
  centerBlade(): THREE.Group;
  sideBlades(): SideBlades;
}

/**
 * Junta en una sola malla las cajas que comparten material (menos llamadas de dibujo).
 * El grupo puede estar en cualquier lado: se juntan en sus propias coordenadas.
 */
export function bake(group: THREE.Group): THREE.Group {
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    geo.applyMatrix4(mesh.matrixWorld.clone().premultiply(inverse));
    const mat = mesh.material as THREE.Material;
    byMaterial.set(mat, [...(byMaterial.get(mat) ?? []), geo]);
    mesh.geometry.dispose();
  });
  group.clear();
  for (const [mat, geos] of byMaterial) {
    const merged = new THREE.Mesh(mergeGeometries(geos), mat);
    merged.castShadow = true;
    merged.receiveShadow = true;
    group.add(merged);
    for (const g of geos) g.dispose();
  }
  return group;
}

/** Arma un robot con sus piezas. Los materiales con `userData.glow` brillan al cargar. */
export function assemble(name: string, kit: RobotKit): RobotModel {
  const root = new THREE.Group();
  root.name = name;
  const body = bake(kit.body());
  const motors = bake(kit.motors());
  const wheels = kit.wheels().map(bake);
  const axle = new THREE.Group();
  axle.add(...wheels);
  const center = bake(kit.centerBlade());
  body.name = 'cuerpo';
  motors.name = 'motores';
  axle.name = 'ruedas';
  center.name = 'cuchilla-central';
  root.add(body, motors, axle, center);

  const glow = new Set<THREE.MeshStandardMaterial>();
  root.traverse((obj) => {
    const mat = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (mat?.userData.glow) glow.add(mat);
  });
  return {
    root,
    setGlow(v) {
      for (const m of glow) m.emissiveIntensity = (m.userData.glow as number) * v;
    },
    spinWheels(angle) {
      for (const w of wheels) w.rotation.x = angle;
    },
  };
}

const DANGER = 0xe0321f;

/**
 * Cuchillas laterales como las de los originales: cuelgan de un brazo que gira sobre una bisagra
 * al frente. Guardadas quedan paradas como dos torres; al bajar, se acuestan a los lados de la
 * central. `wing(lado, grupo)` dibuja la de un lado ya abajo, con coordenadas desde la bisagra.
 */
export class HingedBlades implements SideBlades {
  readonly root = new THREE.Group();
  private readonly sides: { pivot: THREE.Group; mats: THREE.MeshStandardMaterial[] }[] = [];
  private deploy = 0;

  constructor(hinge: { x: number; y: number }, wing: (side: 1 | -1, group: THREE.Group) => void) {
    // El lado 0 es la derecha del robot (+x): el mismo orden que bladeCells() en las reglas.
    for (const side of [1, -1] as const) {
      const pivot = new THREE.Group();
      wing(side, pivot);
      bake(pivot);
      pivot.position.set(side * hinge.x, hinge.y, 0);
      this.root.add(pivot);
      const mats = pivot.children.map((c) => (c as THREE.Mesh).material as THREE.MeshStandardMaterial);
      this.sides.push({ pivot, mats });
    }
    this.pose();
  }

  update(down: boolean, danger: readonly boolean[] = [], ease = 0.3): void {
    this.deploy += ((down ? 1 : 0) - this.deploy) * ease;
    this.pose();
    this.sides.forEach(({ mats }, i) => {
      const red = !!danger[i];
      for (const m of mats) {
        // Se guarda el color ya pintado, para devolverlo al pasar el peligro.
        const base = (m.userData.base ??= m.color.getHex()) as number;
        m.color.setHex(red ? DANGER : base);
        m.emissive.setHex(red ? 0x5a0800 : 0x000000);
      }
    });
  }

  private pose(): void {
    this.sides.forEach(({ pivot }, i) => {
      pivot.rotation.z = (i === 0 ? 1 : -1) * (1 - this.deploy) * (Math.PI / 2);
    });
  }
}
