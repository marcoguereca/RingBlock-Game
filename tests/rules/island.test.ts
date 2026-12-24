import { describe, expect, it } from 'vitest';
import { routeBetween, STATIONS, stationInDirection } from '../../src/render/islandView';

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

  it('con las flechas se llega a cualquier estación en 1 o 2 pasos', () => {
    for (let from = 0; from < STATIONS.length; from++) {
      const one = new Set(DIRS.map(([dx, dz]) => stationInDirection(from, dx, dz)));
      const two = new Set([...one].flatMap((m) => DIRS.map(([dx, dz]) => stationInDirection(m, dx, dz))));
      const reach = new Set([from, ...one, ...two]);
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
