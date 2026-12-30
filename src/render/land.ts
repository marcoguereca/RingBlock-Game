import * as THREE from 'three';
import { WATER_Y } from './arenaView';

const STONE = new THREE.MeshStandardMaterial({ color: 0x8f8574, roughness: 0.8, metalness: 0.05 });

/**
 * Terreno de bloques: una casilla por celda (color de arriba a elegir) y debajo una columna de
 * piedra hasta el agua. Todo con instancias: 2 dibujos sin importar cuántas casillas haya.
 */
export function buildLand(cells: { x: number; z: number; color: number }[], topY = 0): THREE.Group {
  const g = new THREE.Group();
  const topH = 0.5;
  const tops = new THREE.InstancedMesh(new THREE.BoxGeometry(0.98, topH, 0.98), new THREE.MeshStandardMaterial({ roughness: 0.85 }), cells.length);
  const colH = topY - topH - WATER_Y + 1.2;
  const cols = new THREE.InstancedMesh(new THREE.BoxGeometry(1, colH, 1), STONE, cells.length);
  const m = new THREE.Matrix4();
  const color = new THREE.Color();
  cells.forEach((c, i) => {
    tops.setMatrixAt(i, m.makeTranslation(c.x, topY - topH / 2, c.z));
    tops.setColorAt(i, color.setHex(c.color));
    cols.setMatrixAt(i, m.makeTranslation(c.x, topY - topH - colH / 2, c.z));
  });
  tops.receiveShadow = true;
  cols.receiveShadow = true;
  g.add(tops, cols);
  return g;
}
