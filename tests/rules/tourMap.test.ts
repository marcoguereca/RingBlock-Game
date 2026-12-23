import { describe, expect, it } from 'vitest';
import { RIVALS } from '../../src/data/tournament';
import { isJapanLand, isLand, japanCells, MAPS, mapCells, SPOTS } from '../../src/render/tourView';

// Mapas del torneo: cada rival tiene su parada en el lugar correcto.

describe('mapa de Japón del torneo', () => {
  it('hay una parada por rival, con su lugar en el orden decidido', () => {
    expect(SPOTS).toHaveLength(RIVALS.filter((r) => r.country === 'japon').length);
    expect(SPOTS.map((s) => s.biome)).toEqual(['mar', 'bambu', 'azotea', 'nevado', 'volcan']);
  });

  it('el mar con torii está en el agua y los demás lugares en tierra', () => {
    for (const s of SPOTS) expect(isJapanLand(s.x, s.z), s.biome).toBe(s.biome !== 'mar');
  });

  it('las paradas no se enciman (cada una tiene lugar para su miniatura)', () => {
    for (let i = 0; i < SPOTS.length; i++)
      for (let j = i + 1; j < SPOTS.length; j++) expect(Math.hypot(SPOTS[i].x - SPOTS[j].x, SPOTS[i].z - SPOTS[j].z)).toBeGreaterThanOrEqual(3.5);
  });

  it('ruta corta: va del suroeste al este y luego a las montañas del centro', () => {
    const [mar, bambu, azotea, nevado, volcan] = SPOTS;
    expect(mar.x).toBeLessThan(bambu.x);
    expect(bambu.x).toBeLessThan(azotea.x);
    expect(nevado.z).toBeLessThan(volcan.z); // las montañas al norte del volcán
    expect(japanCells().length).toBeGreaterThan(80);
  });
});

describe('mapa de México del torneo', () => {
  const map = MAPS.mexico;

  it('tiene 5 paradas en el orden decidido, todas en tierra', () => {
    expect(map.spots.map((s) => s.biome)).toEqual(['trajinera', 'mercado', 'desierto', 'lluvia', 'piramide']);
    for (const s of map.spots) expect(isLand(map, s.x, s.z), s.biome).toBe(true);
    expect(mapCells(map).length).toBeGreaterThan(80);
  });

  it('las paradas no se enciman', () => {
    const s = map.spots;
    for (let i = 0; i < s.length; i++)
      for (let j = i + 1; j < s.length; j++) expect(Math.hypot(s[i].x - s[j].x, s[i].z - s[j].z), `${s[i].biome}-${s[j].biome}`).toBeGreaterThanOrEqual(3.5);
  });

  it('cada rival de México está en la parada de su ambiente', () => {
    const mexico = RIVALS.filter((r) => r.country === 'mexico');
    expect(mexico).toHaveLength(map.spots.length);
    mexico.forEach((r, k) => expect(map.spots[k].biome).toBe(r.environment));
  });
});
