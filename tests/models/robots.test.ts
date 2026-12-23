import { Box3, Color, Mesh, MeshStandardMaterial, Raycaster, Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { buildRobotModel } from '../../src/render/models';

const bounds = (o: Object3D) => new Box3().setFromObject(o);
const meshes = (o: Object3D) => {
  const out: Mesh[] = [];
  o.traverse((c) => (c as Mesh).isMesh && out.push(c as Mesh));
  return out;
};
const colors = (o: Object3D) => meshes(o).map((m) => (m.material as MeshStandardMaterial).color.getHex());

describe.each(['brick', 'speedy', 'titan'] as const)('%s por piezas', (robot) => {
  it('se arma con cuerpo, motores, ruedas y cuchilla central', () => {
    const { root } = buildRobotModel(robot, 'b');
    expect(root.children.map((c) => c.name)).toEqual(['cuerpo', 'motores', 'ruedas', 'cuchilla-central']);
  });

  it('la cuchilla central termina pareja, sin topes que sobresalgan', () => {
    const center = buildRobotModel(robot, 'b').root.getObjectByName('cuchilla-central')!;
    center.updateMatrixWorld(true);
    const front = [-0.27, -0.19, -0.1, 0, 0.1, 0.19, 0.27].map((x) => {
      const ray = new Raycaster(new Vector3(x, 0.008, 2), new Vector3(0, 0, -1));
      return ray.intersectObject(center, true)[0].point.z;
    });
    expect(Math.max(...front) - Math.min(...front)).toBeLessThan(0.005);
  });

  it('lleva llantas grandes atrás, que se ven por los lados', () => {
    const wheels = buildRobotModel(robot, 'b').root.getObjectByName('ruedas')!;
    const b = bounds(wheels);
    expect(b.max.y).toBeGreaterThan(0.27);
    expect(b.max.z).toBeLessThan(0);
    expect(b.max.x).toBeGreaterThan(0.3);
  });

  it('las cuchillas laterales empiezan verticales, como dos torres', () => {
    const side = buildRobotModel(robot, 'b').addSideBlades();
    side.update(false, [], 1);
    const b = bounds(side.root);
    expect(b.max.y).toBeGreaterThan(0.95);
    expect(Math.max(b.max.x, -b.min.x)).toBeLessThan(0.36);
  });

  it('bajan a horizontal y llegan a las casillas de al lado', () => {
    const side = buildRobotModel(robot, 'b').addSideBlades();
    side.update(true, [], 1);
    const b = bounds(side.root);
    expect(b.max.y).toBeLessThan(0.35);
    expect(b.max.x).toBeGreaterThan(0.95);
    expect(b.min.x).toBeLessThan(-0.95);
  });

  it('solo se pone roja la del lado en peligro, y luego recupera su color', () => {
    const side = buildRobotModel(robot, 'b').addSideBlades();
    const before = colors(side.root);
    side.update(true, [true, false], 1);
    for (const m of meshes(side.root)) {
      const b = bounds(m);
      const right = b.min.x + b.max.x > 0;
      expect((m.material as MeshStandardMaterial).color.equals(new Color(0xe0321f))).toBe(right);
    }
    side.update(true, [false, false], 1);
    expect(colors(side.root)).toEqual(before);
  });

  it('la pintura cambia también las cuchillas laterales', () => {
    const side = buildRobotModel(robot, 'b', 'cobalto').addSideBlades();
    expect(colors(side.root)).toContain(0x1e4fa3);
  });

  it('usa pocas piezas de dibujo (las cajas del mismo color van juntas)', () => {
    const model = buildRobotModel(robot, 'b');
    model.addSideBlades();
    expect(meshes(model.root).length).toBeLessThanOrEqual(32);
  });
});
