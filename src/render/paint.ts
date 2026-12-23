import * as THREE from 'three';
import { PAINTS, ROBOT_BASE_COLORS, type PaintId } from '../data/paints';
import type { RobotId } from '../data/robots';

// Aplica una pintura a un modelo ya armado: cambia el color principal y el de detalle del robot
// por los de la pintura. Los demás colores (ruedas, cuña de acero, ventanas, placa) no cambian.

const same = (a: THREE.Color, hex: number) => a.getHex() === new THREE.Color(hex).getHex();

export function applyPaint(root: THREE.Object3D, robot: RobotId, paint: PaintId): void {
  const p = PAINTS[paint];
  if (!p || (p.main === null && p.accent === null)) return;
  const base = ROBOT_BASE_COLORS[robot];
  const done = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (done.has(m)) continue;
      done.add(m);
      const color = (m as THREE.MeshStandardMaterial).color;
      if (!color) continue;
      if (p.main !== null && same(color, base.main)) color.setHex(p.main);
      else if (p.accent !== null && same(color, base.accent)) color.setHex(p.accent);
    }
  });
}
