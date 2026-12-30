import { describe, expect, it } from 'vitest';
import { AREAS, areaAt, CELLS, cellKey, SIGNS, STATIONS } from '../../src/data/street';
import { drive, pathTo, rollSpeed } from '../../src/rules/street';

// La calle del menú: se puede llegar a todo, sin salirse y sin esperar.

type Point = [number, number];
const GOALS: { name: string; at: Point }[] = [
  ...STATIONS.map((s) => ({ name: s.id, at: s.at })),
  ...AREAS.map((a) => ({ name: `área ${a.id}`, at: a.stop })),
  ...SIGNS.map((s) => ({ name: `cartel a ${s.to}`, at: AREAS.find((a) => a.id === s.to)!.stop })),
];

describe('calle del menú', () => {
  it('tiene las ocho opciones de siempre', () => {
    expect(STATIONS.map((s) => s.id).sort()).toEqual(['config', 'dos', 'garaje', 'referee', 'retos', 'royale', 'solo', 'torneo']);
  });

  it('de cualquier destino se llega a cualquier otro, casilla por casilla y sin tocar lo bloqueado', () => {
    for (const a of GOALS) {
      for (const b of GOALS) {
        const route = pathTo(a.at, b.at);
        if (String(a.at) === String(b.at)) continue;
        expect(route.at(-1), `${a.name} → ${b.name}`).toEqual(b.at);
        let prev = a.at;
        for (const cell of route) {
          expect(Math.abs(cell[0] - prev[0]) + Math.abs(cell[1] - prev[1])).toBe(1);
          expect(CELLS.get(cellKey(...cell))?.block, `${a.name} → ${b.name}: ${cell}`).toBe(false);
          prev = cell;
        }
      }
    }
  });

  it('desde cualquier casilla libre, ningún viaje tarda más de 1.6 segundos', () => {
    const stops = [...new Map(GOALS.map((g) => [String(g.at), g.at])).values()];
    const bad: string[] = [];
    for (const [k, c] of CELLS) {
      if (c.block) continue;
      for (const to of stops) {
        const n = pathTo(k.split(',').map(Number) as Point, to).length;
        if (n ? n / rollSpeed(n) > 1.6 : k !== String(to)) bad.push(`${k} → ${to}`);
      }
    }
    expect(bad).toEqual([]);
  }, 20_000);

  it('manejando a cualquier lado no se sale de la calle ni entra a lo bloqueado', () => {
    for (let turn = 0; turn < 16; turn++) {
      const a = (turn / 16) * Math.PI * 2;
      for (const s of STATIONS) {
        let pos = { x: s.at[0], z: s.at[1] };
        for (let i = 0; i < 700; i++) {
          pos = drive(pos, Math.cos(a), Math.sin(a), 0.33);
          expect(CELLS.get(cellKey(Math.round(pos.x), Math.round(pos.z)))?.block, `${s.id} hacia ${turn}`).toBe(false);
        }
      }
    }
  });

  it('cada área contiene su parada, sus opciones y un cartel que lleva a ella', () => {
    for (const area of AREAS) {
      expect(areaAt(area.stop[0]), area.id).toBe(area.id);
      expect(SIGNS.some((s) => s.to === area.id), area.id).toBe(true);
    }
    expect(STATIONS.map((s) => [s.id, areaAt(s.at[0])])).toEqual([
      ['config', 'taller'], ['garaje', 'taller'], ['solo', 'estadio'], ['royale', 'estadio'],
      ['torneo', 'estadio'], ['dos', 'online'], ['retos', 'festival'], ['referee', 'festival'],
    ]);
  });
});
