import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { gamepad, pathBetween, routeBetween, STATIONS, stationInDirection } from '../../src/render/islandView';

// Taller-isla (etapa 8): las flechas y el camino deben llevar a todas las estaciones.

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

describe('taller-isla', () => {
  it('la tienda del torneo es una estación más, dentro de la arena', () => {
    const shop = STATIONS.find((s) => s.id === 'retos')!;
    expect(shop).toBeTruthy();
    expect(Math.abs(shop.prop[0]) <= 8 && Math.abs(shop.prop[1]) <= 6).toBe(true);
  });

  it('con las flechas se llega a cualquier estación en 3 pasos o menos', () => {
    for (let from = 0; from < STATIONS.length; from++) {
      let reach = new Set([from]);
      for (let step = 0; step < 3; step++) reach = new Set([...reach, ...[...reach].flatMap((m) => DIRS.map(([dx, dz]) => stationInDirection(m, dx, dz)))]);
      expect(reach.size, `desde ${STATIONS[from].id}`).toBe(STATIONS.length);
    }
  });

  it('cada flecha lleva hacia su lado (o no mueve)', () => {
    for (let from = 0; from < STATIONS.length; from++) {
      for (const [dx, dz] of DIRS) {
        const to = stationInDirection(from, dx, dz);
        if (to === from) continue;
        const vx = STATIONS[to].at[0] - STATIONS[from].at[0];
        const vz = STATIONS[to].at[1] - STATIONS[from].at[1];
        expect(vx * dx + vz * dz).toBeGreaterThan(0);
      }
    }
  });

  it('el robot no se sale del camino pintado, ni de ida ni de regreso', () => {
    const painted = new Set(STATIONS.flatMap((s, i) => [s.at, ...pathBetween(s.at, STATIONS[(i + 1) % STATIONS.length].at)].map(String)));
    for (let a = 0; a < STATIONS.length; a++) {
      for (let b = 0; b < STATIONS.length; b++) {
        const off = routeBetween(a, b).filter((cell) => !painted.has(String(cell)));
        expect(off, `${STATIONS[a].id} → ${STATIONS[b].id}`).toEqual([]);
      }
    }
  });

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

  it('el camino entre dos estaciones va casilla por casilla, dentro de la isla, y termina en la meta', () => {
    for (let a = 0; a < STATIONS.length; a++) {
      for (let b = 0; b < STATIONS.length; b++) {
        if (a === b) continue;
        const route = routeBetween(a, b);
        let prev = STATIONS[a].at;
        for (const cell of route) {
          expect(Math.abs(cell[0] - prev[0]) + Math.abs(cell[1] - prev[1])).toBe(1);
          expect(Math.abs(cell[0]) <= 8 && Math.abs(cell[1]) <= 6, `fuera de la arena: ${cell}`).toBe(true);
          prev = cell;
        }
        expect(route[route.length - 1]).toEqual(STATIONS[b].at);
      }
    }
  });
});
