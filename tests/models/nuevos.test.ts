import { Box3, type Mesh, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { buildRivalModel, RIVAL_MODEL_IDS } from '../../src/render/models/nuevos';

const bounds = (o: Object3D) => new Box3().setFromObject(o);
const meshCount = (o: Object3D) => {
  let n = 0;
  o.traverse((c) => (c as Mesh).isMesh && n++);
  return n;
};

describe.each(RIVAL_MODEL_IDS)('robot nuevo: %s', (id) => {
  it('se arma con las mismas piezas que los demás', () => {
    const { root } = buildRivalModel(id);
    expect(root.children.map((c) => c.name)).toEqual(['cuerpo', 'motores', 'ruedas', 'cuchilla-central']);
  });

  it('cabe en su casilla', () => {
    const b = bounds(buildRivalModel(id).root);
    expect(b.max.x - b.min.x).toBeLessThanOrEqual(0.8);
    expect(b.max.z).toBeLessThanOrEqual(0.5);
    expect(b.min.z).toBeGreaterThanOrEqual(-0.51);
    expect(b.max.y).toBeLessThanOrEqual(0.75);
    expect(b.min.y).toBeGreaterThanOrEqual(-0.02);
  });

  it('lleva las llantas atrás y la cuchilla central al frente, a lo ancho', () => {
    const { root } = buildRivalModel(id);
    const wheels = bounds(root.getObjectByName('ruedas')!);
    expect(wheels.max.z).toBeLessThan(0.02);
    expect(wheels.max.x).toBeGreaterThan(0.3);
    const blade = bounds(root.getObjectByName('cuchilla-central')!);
    expect(blade.max.z).toBeGreaterThan(0.44);
    expect(blade.max.x - blade.min.x).toBeGreaterThan(0.6);
  });

  it('no usa demasiadas piezas de dibujo', () => {
    expect(meshCount(buildRivalModel(id).root)).toBeLessThanOrEqual(45);
  });
});

describe('cuchillas laterales de los robots nuevos', () => {
  const bladed = RIVAL_MODEL_IDS.filter((id) => buildRivalModel(id).addSideBlades);

  it('las traen Ryu, Colibrí y Quetzal', () => {
    expect(bladed).toEqual(['ryu', 'colibri', 'quetzal']);
  });

  it.each(['ryu', 'colibri', 'quetzal'] as const)('%s: empiezan levantadas y bajan a las casillas de al lado', (id) => {
    const side = buildRivalModel(id).addSideBlades!();
    side.update(false, [], 1);
    let b = bounds(side.root);
    expect(b.max.y).toBeGreaterThan(0.95);
    expect(Math.max(b.max.x, -b.min.x)).toBeLessThan(0.36);
    side.update(true, [], 1);
    b = bounds(side.root);
    expect(b.max.y).toBeLessThan(0.35);
    expect(b.max.x).toBeGreaterThan(0.95);
    expect(b.min.x).toBeLessThan(-0.95);
  });
});
