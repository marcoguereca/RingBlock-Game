import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { gamepad } from '../../src/render/stationProps';

describe('objetos de las opciones del menú', () => {
  it('en el control, las piezas de distinto color no comparten cara (parpadearían al moverse)', () => {
    const parts = gamepad(0xffffff, 0x0000ff).children.map((o) => {
      const mesh = o as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
      mesh.updateMatrix();
      mesh.geometry.computeBoundingBox();
      return { color: mesh.material.color.getHex(), box: mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrix) };
    });
    const overlap = (a: THREE.Box3, b: THREE.Box3) => (['x', 'y'] as const).every((k) => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) > 1e-6);
    for (const [i, a] of parts.entries()) {
      for (const b of parts.slice(i + 1)) {
        if (a.color === b.color || !overlap(a.box, b.box)) continue;
        expect(Math.abs(a.box.max.z - b.box.max.z), 'cara de enfrente').toBeGreaterThan(0.005);
        expect(Math.abs(a.box.min.z - b.box.min.z), 'cara de atrás').toBeGreaterThan(0.005);
      }
    }
  });
});
