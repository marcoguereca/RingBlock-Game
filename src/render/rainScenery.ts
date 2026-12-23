import * as THREE from 'three';
import { createSeededRandom } from '../rules/random';
import { BoxBatch } from './boxBatch';

// Azotea de la capital bajo la lluvia (etapa 12), inspirada en las azoteas de la Ciudad de México,
// sin copiar ningún edificio real. El ring está en la azotea: tinacos, ropa tendida, tanques de gas,
// macetas, un perro resguardado, charcos, lluvia que cae y casas de colores más abajo. No hay agua:
// "caer" es caer al piso de la azotea (salpicón).
// Solo decoración. La cámara mira hacia abajo desde enfrente: detrás del ring, cosas bajas.

const DECK_X = 11;
const DECK_Z = 9;
const RAIN = 260;
const RIPPLES = 40;

export class RainScenery {
  readonly group = new THREE.Group();
  private readonly drops: THREE.InstancedMesh;
  private readonly dropData: { x: number; y: number; z: number; v: number }[] = [];
  private readonly ripples: THREE.InstancedMesh;
  private readonly rippleData: { x: number; z: number; t: number }[] = [];
  private readonly dummy = new THREE.Object3D();
  private readonly rng = createSeededRandom(79);

  constructor(private readonly waterY: number) {
    this.group.name = 'lluvia';
    const r = createSeededRandom(73);
    const b = new BoxBatch();
    const y = waterY;

    // Piso mojado en dos tonos, con charcos, y el cuerpo del edificio debajo.
    for (let z = -DECK_Z; z <= DECK_Z; z++)
      for (let x = -DECK_X; x <= DECK_X; x++) {
        if (Math.abs(x) < 4.5 && Math.abs(z) < 4.5) continue; // debajo del ring
        const puddle = r() < 0.07;
        b.add(puddle ? 1 : 0.97, 0.3, puddle ? 1 : 0.97, x, y - 0.15 - (puddle ? 0.03 : 0), z, puddle ? 0x7f9ab8 : (x + z) % 2 ? 0x8a5a4e : 0x94625a);
      }
    b.add(DECK_X * 2 + 1, 6, DECK_Z * 2 + 1, 0, y - 3.3, 0, 0xc9a27a);
    // Pretil (la barda bajita de la azotea).
    b.add(DECK_X * 2 + 1.5, 0.9, 0.5, 0, y + 0.45, -DECK_Z - 0.5, 0xe0b88a);
    b.add(0.5, 0.7, DECK_Z * 2 + 1, -DECK_X - 0.5, y + 0.35, 0, 0xe0b88a);
    b.add(0.5, 0.7, DECK_Z * 2 + 1, DECK_X + 0.5, y + 0.35, 0, 0xe0b88a);
    b.add(DECK_X * 2 + 1.5, 0.35, 0.4, 0, y + 0.17, DECK_Z + 0.5, 0xe0b88a);

    // Tinacos (negros y azules) sobre bases de ladrillo.
    for (const [x, z, c] of [
      [-8.6, -6.6, 0x23252b],
      [-6.4, -7.2, 0x2f6fb3],
      [8.4, -6.8, 0x23252b],
    ]) {
      b.add(1.6, 0.5, 1.6, x, y + 0.25, z, 0xa85a3a);
      b.add(1.4, 1.3, 1.4, x, y + 1.15, z, c);
      b.add(1.55, 0.14, 1.55, x, y + 0.85, z, c);
      b.add(1.55, 0.14, 1.55, x, y + 1.45, z, c);
      b.add(1.0, 0.25, 1.0, x, y + 1.92, z, c);
    }

    // Tendederos con ropa.
    const clothes = [0xe4007c, 0xffd23f, 0x13a8a0, 0xfaf3e6, 0x2f6fb3, 0xd3262e];
    for (const [z, x0] of [
      [-6.4, -4],
      [-7.6, -2.5],
    ]) {
      for (const x of [x0, x0 + 7]) b.add(0.14, 1.8, 0.14, x, y + 0.9, z, 0x6b6f78);
      b.add(7, 0.03, 0.03, x0 + 3.5, y + 1.75, z, 0xd8d4cc);
      for (let i = 0; i < 8; i++) {
        const w = 0.45 + r() * 0.3;
        const h = 0.45 + r() * 0.45;
        b.add(w, h, 0.06, x0 + 0.6 + i * 0.82, y + 1.72 - h / 2, z, clothes[Math.floor(r() * clothes.length)]);
      }
    }

    // Tanques de gas, macetas con plantas y una escalera.
    for (const [x, z] of [
      [7.4, -2.6],
      [7.4, -1.4],
    ]) {
      b.add(0.75, 1.1, 0.75, x, y + 0.55, z, 0xd8d8d2);
      b.add(0.3, 0.2, 0.3, x, y + 1.2, z, 0x8a8f9a);
    }
    for (const [x, z] of [
      [-6.6, -2],
      [-7.4, -0.6],
      [-6.4, 0.6],
      [-6.8, 3.4],
      [6.8, 2.8],
      [7.8, 4],
      [-5.4, 6.4],
      [5.6, 6.6],
    ]) {
      b.add(0.7, 0.55, 0.7, x, y + 0.28, z, 0xb25c34);
      b.add(0.9, 0.5, 0.9, x, y + 0.78, z, 0x3f7a3a, r());
      b.add(0.55, 0.45, 0.55, x + 0.1, y + 1.2, z, 0x55903f, r());
      if (r() < 0.6) b.add(0.2, 0.2, 0.2, x - 0.2, y + 1.3, z + 0.3, 0xe4007c);
    }

    // Un perro de azotea bajo un techito de lámina.
    b.add(0.1, 1, 0.1, -9.6, y + 0.5, 1.6, 0x6b6f78);
    b.add(0.1, 1, 0.1, -8.2, y + 0.5, 1.6, 0x6b6f78);
    b.add(1.9, 0.1, 1.6, -8.9, y + 1.08, 2.1, 0x9aa8b4, 0, 0, -0.1);
    b.add(0.9, 0.45, 0.5, -8.9, y + 0.45, 2.2, 0xc08a52);
    b.add(0.4, 0.4, 0.42, -8.4, y + 0.82, 2.2, 0xc08a52);
    b.add(0.2, 0.16, 0.22, -8.12, y + 0.76, 2.2, 0xf0d9b5);
    for (const dz of [-0.16, 0.16]) b.add(0.14, 0.22, 0.08, -8.5, y + 1.1, 2.2 + dz, 0x6b4423);
    b.add(0.3, 0.1, 0.1, -9.45, y + 0.6, 2.2, 0xc08a52, 0, 0.6);

    // Casas de colores alrededor, más abajo que la azotea.
    const paints = [0xe58fb4, 0x5fb3c4, 0xf2b34c, 0x9ac06a, 0xd9694a, 0x8f7fc4, 0xf2d86a, 0xf0e6d2];
    for (let i = 0; i < 80; i++) {
      const a = r() * Math.PI * 2;
      const d = 14 + r() * 16;
      const x = Math.cos(a) * d * 1.2;
      const z = Math.sin(a) * d;
      if (z > 9 || (Math.abs(x) < DECK_X + 2.5 && Math.abs(z) < DECK_Z + 2.5)) continue;
      const w = 2.4 + r() * 2.4;
      const top = y - 0.8 - r() * 4;
      const c = paints[Math.floor(r() * paints.length)];
      b.add(w, 6, w, x, top - 3, z, c);
      b.add(w + 0.2, 0.2, w + 0.2, x, top + 0.1, z, 0xd8c8b0);
      if (r() < 0.5) b.add(0.8, 0.8, 0.8, x + (r() - 0.5), top + 0.6, z, r() < 0.5 ? 0x23252b : 0x2f6fb3);
      b.add(0.5, 0.6, 0.06, x, top - 1, z + w / 2 + 0.02, 0xffe2a0);
    }
    this.group.add(b.build(false));

    // Lluvia: rayitas que caen un poco inclinadas.
    this.drops = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.025, 0.42, 0.025),
      new THREE.MeshBasicMaterial({ color: 0xdbe9ff, transparent: true, opacity: 0.55, depthWrite: false }),
      RAIN,
    );
    this.drops.frustumCulled = false;
    for (let i = 0; i < RAIN; i++) this.dropData.push(this.newDrop(true));
    // Ondas en el piso donde pegan las gotas.
    const ring = new THREE.RingGeometry(0.12, 0.17, 8);
    ring.rotateX(-Math.PI / 2);
    this.ripples = new THREE.InstancedMesh(ring, new THREE.MeshBasicMaterial({ color: 0xdbe9ff, transparent: true, opacity: 0.45, depthWrite: false }), RIPPLES);
    this.ripples.frustumCulled = false;
    for (let i = 0; i < RIPPLES; i++) this.rippleData.push({ ...this.ripplePos(), t: this.rng() });
    this.group.add(this.drops, this.ripples);
    this.update(0, 0);
  }

  private newDrop(spread = false): { x: number; y: number; z: number; v: number } {
    const r = this.rng;
    return { x: (r() - 0.5) * 30, y: this.waterY + (spread ? r() * 11 : 11), z: -13 + r() * 21, v: 9 + r() * 4 };
  }

  private ripplePos(): { x: number; z: number } {
    const r = this.rng;
    for (;;) {
      const x = (r() - 0.5) * DECK_X * 2;
      const z = (r() - 0.5) * DECK_Z * 2;
      if (Math.abs(x) > 4.7 || Math.abs(z) > 4.7) return { x, z };
    }
  }

  update(dt: number, _time: number): void {
    this.dropData.forEach((d, i) => {
      d.y -= d.v * dt;
      d.x -= d.v * dt * 0.12;
      if (d.y < this.waterY) Object.assign(d, this.newDrop());
      this.dummy.position.set(d.x, d.y, d.z);
      this.dummy.rotation.set(0, 0, -0.12);
      this.dummy.scale.setScalar(1);
      this.dummy.updateMatrix();
      this.drops.setMatrixAt(i, this.dummy.matrix);
    });
    this.rippleData.forEach((p, i) => {
      p.t += dt * 1.6;
      if (p.t >= 1) Object.assign(p, this.ripplePos(), { t: 0 });
      this.dummy.position.set(p.x, this.waterY + 0.03, p.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.setScalar(0.4 + p.t * 1.8);
      this.dummy.updateMatrix();
      this.ripples.setMatrixAt(i, this.dummy.matrix);
    });
    this.drops.instanceMatrix.needsUpdate = true;
    this.ripples.instanceMatrix.needsUpdate = true;
  }
}
