import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bodyColor, PAINT_ORDER, PAINTS } from '../../src/data/paints';
import { buildParts, isOriginal, PART_SOURCES, SIDE_SOURCES, stockBuild, type Build } from '../../src/data/parts';
import { buildLook } from '../../src/render/models';
import { deriveStats } from '../../src/rules/stats';

const colors = (root: THREE.Object3D) => {
  const out: number[] = [];
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m?.color) out.push(m.color.getHex());
  });
  return out;
};
const wearing = (carcasa: Build['carcasa']): Build => ({ ...stockBuild(carcasa), laterales: 'estreno' });

describe('cuchillas de estreno', () => {
  it('no dan ventaja: son como las de Brick', () => {
    expect(deriveStats(buildParts(wearing('brick')))).toEqual(deriveStats(buildParts(stockBuild('brick', true))));
    expect(PART_SOURCES).not.toContain('estreno');
    expect(SIDE_SOURCES).toContain('estreno');
  });

  it.each(PART_SOURCES)('en %s son del color de su carcasa', (id) => {
    const look = buildLook(wearing(id));
    const main = bodyColor(id, 'original');
    expect(colors(look.root.getObjectByName('cuerpo')!)).toContain(main);
    const side = look.addSideBlades();
    expect(colors(side.root).filter((c) => c === main)).toHaveLength(2);
    side.update(true, [true, false]);
    expect(colors(side.root).filter((c) => c === main)).toHaveLength(1); // la del peligro, roja
    side.update(true, []);
    expect(colors(side.root).filter((c) => c === main)).toHaveLength(2);
  });

  it('siguen la pintura solo en los robots que se pintan', () => {
    for (const paint of PAINT_ORDER) {
      for (const id of ['brick', 'speedy', 'titan', 'koi'] as const) {
        const want = isOriginal(id) ? (PAINTS[paint].main ?? bodyColor(id, 'original')) : bodyColor('koi', 'original');
        expect(colors(buildLook(wearing(id), paint).addSideBlades().root), `${id} ${paint}`).toContain(want);
      }
    }
  });
});
