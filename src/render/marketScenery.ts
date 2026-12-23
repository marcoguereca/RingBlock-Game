import * as THREE from 'three';
import { createSeededRandom } from '../rules/random';
import { BoxBatch } from './boxBatch';

// Mercado (etapa 11), inspirado en los mercados de México, sin copiar uno real. El ring está en medio
// de la plaza: alrededor hay puestos con toldos de rayas, cajas de fruta, ollas de barro, piñatas,
// papel picado y casas de colores atrás. No hay agua: "caer" es caer al piso (polvo).
// Solo decoración. La cámara mira hacia abajo desde enfrente: detrás del ring, cosas bajas.

const BRIGHT = [0xe4007c, 0xffd23f, 0x13a8a0, 0xf06a1a, 0x7a4fc9, 0x3f9a46];
const FRUIT = [0xf06a1a, 0xd3262e, 0x8fbf3f, 0xffd23f, 0x7a3f8a];
const WOOD = 0x8a5a34;
const CRATE = 0xc19159;

export class MarketScenery {
  readonly group = new THREE.Group();
  private readonly flags: THREE.InstancedMesh;
  private readonly flagData: { x: number; y: number; z: number; turn: number }[] = [];
  private readonly pinatas: { g: THREE.Group; phase: number }[] = [];
  private readonly dummy = new THREE.Object3D();

  constructor(waterY: number) {
    this.group.name = 'mercado';
    const r = createSeededRandom(67);
    const b = new BoxBatch();
    const y = waterY;

    // Piso de la plaza: baldosas de barro en dos tonos y una base debajo.
    for (let z = -12; z <= 9; z++)
      for (let x = -15; x <= 15; x++) {
        if (Math.abs(x) < 4.5 && Math.abs(z) < 4.5) continue; // debajo del ring
        const base = (x + z) % 2 ? 0xb8734e : 0xc27d56;
        b.add(0.97, 0.3, 0.97, x, y - 0.15, z, r() < 0.06 ? 0xa66848 : base);
      }
    b.add(31, 1.2, 22, 0, y - 0.9, -1.5, 0x7a4a34);

    // Puestos: atrás y a los lados.
    const stalls: [number, number, number, number, number][] = [
      // x, z, giro, color 1 del toldo, color 2
      [-7.2, -7.4, 0.15, 0xe4007c, 0xfaf3e6],
      [-2.4, -8.2, 0, 0x13a8a0, 0xffd23f],
      [2.4, -8.2, 0, 0xf06a1a, 0xfaf3e6],
      [7.2, -7.4, -0.15, 0x7a4fc9, 0xffd23f],
      [-8.8, -2.2, Math.PI / 2, 0x3f9a46, 0xfaf3e6],
      [-8.8, 2.6, Math.PI / 2, 0xffd23f, 0xe4007c],
      [8.8, -2.2, -Math.PI / 2, 0xd3262e, 0xfaf3e6],
      [8.8, 2.6, -Math.PI / 2, 0x13a8a0, 0xfaf3e6],
    ];
    stalls.forEach(([x, z, turn, c1, c2], i) => this.stall(b.at(x, y, z, turn), c1, c2, r, i));

    // Torres de cajas sueltas y ollas de barro en las esquinas.
    for (const [x, z, n] of [
      [-6.4, -5.6, 3],
      [6.3, -5.9, 2],
      [-7, 5.2, 2],
      [7.2, 5, 3],
    ]) {
      for (let k = 0; k < n; k++) {
        const off = (r() - 0.5) * 0.15;
        b.add(0.9, 0.5, 0.9, x + off, y + 0.26 + k * 0.52, z + off, k % 2 ? CRATE : 0xb0804a, r() * 0.2);
        for (let f = 0; f < 4; f++) b.add(0.24, 0.2, 0.24, x + off + ((f % 2) - 0.5) * 0.36, y + 0.6 + k * 0.52, z + off + (Math.floor(f / 2) - 0.5) * 0.36, FRUIT[(k + n) % FRUIT.length]);
      }
    }
    for (const [x, z] of [
      [-5.6, -6.4],
      [5.4, -6.6],
      [-10.8, 0.2],
      [10.8, 0.4],
    ]) {
      b.add(0.7, 0.5, 0.7, x, y + 0.25, z, 0x9a4f2e);
      b.add(0.9, 0.35, 0.9, x, y + 0.45, z, 0xb25c34);
      b.add(0.45, 0.25, 0.45, x, y + 0.75, z, 0x9a4f2e);
      b.add(0.6, 0.06, 0.6, x, y + 0.5, z, 0xf6ead0);
    }

    // Casas de colores atrás de la plaza, con puertas y ventanas.
    const houses = [0xe58fb4, 0x5fb3c4, 0xf2b34c, 0x9ac06a, 0xd9694a, 0x8f7fc4, 0xf2d86a];
    let hx = -15.5;
    for (let i = 0; hx < 15; i++) {
      const w = 3.2 + r() * 1.6;
      const h = 2.4 + r() * 1.6;
      const c = houses[i % houses.length];
      b.add(w, h, 1.6, hx + w / 2, y + h / 2, -12.2, c);
      b.add(w + 0.1, 0.18, 1.7, hx + w / 2, y + h + 0.09, -12.2, 0xf6ead0);
      b.add(0.7, 1.2, 0.08, hx + w * 0.3, y + 0.6, -11.38, 0x5a3e2b);
      b.add(0.7, 0.7, 0.08, hx + w * 0.72, y + 1.3, -11.38, 0x2c3a4f);
      b.add(0.85, 0.1, 0.14, hx + w * 0.72, y + 0.92, -11.36, 0xf6ead0);
      hx += w + 0.06;
    }

    // Cuerdas del papel picado (los banderines van aparte porque se mueven).
    const strings: [number, number, number, number, number][] = [
      // x, z, largo, a lo largo de x (0) o de z (1), altura
      [0, -6.1, 14, 0, 2.9],
      [-6.9, -1.8, 8.4, 1, 2.6],
      [6.9, -1.8, 8.4, 1, 2.6],
    ];
    for (const [x, z, len, alongZ, h] of strings) {
      b.add(alongZ ? 0.04 : len, 0.04, alongZ ? len : 0.04, x, y + h, z, 0x1d2330);
      for (const side of [-1, 1]) b.add(0.14, h, 0.14, x + (alongZ ? 0 : (side * len) / 2), y + h / 2, z + (alongZ ? (side * len) / 2 : 0), WOOD);
      const n = Math.floor(len / 0.55);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const along = (t - 0.5) * len;
        this.flagData.push({ x: x + (alongZ ? 0 : along), y: y + h - 0.24, z: z + (alongZ ? along : 0), turn: alongZ ? Math.PI / 2 : 0 });
      }
    }
    this.group.add(b.build(false));

    this.flags = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, 0.42, 0.03), new THREE.MeshStandardMaterial({ roughness: 0.8 }), this.flagData.length);
    const col = new THREE.Color();
    this.flagData.forEach((_, i) => this.flags.setColorAt(i, col.set(BRIGHT[i % BRIGHT.length])));
    this.flags.frustumCulled = false;
    this.group.add(this.flags);

    // Dos piñatas de picos colgando a los lados.
    for (const [x, z, c] of [
      [-6.4, -3.6, 0xe4007c],
      [6.4, -3.6, 0x13a8a0],
    ]) {
      const p = new BoxBatch();
      p.add(0.03, 0.9, 0.03, 0, -0.45, 0, 0x1d2330);
      p.add(0.6, 0.6, 0.6, 0, -1.15, 0, c, 0.6);
      for (const [dx, dy, dz, rz, rx] of [
        [0.5, 0, 0, -Math.PI / 2, 0],
        [-0.5, 0, 0, Math.PI / 2, 0],
        [0, -0.5, 0, Math.PI, 0],
        [0, 0, 0.5, 0, Math.PI / 2],
        [0, 0, -0.5, 0, -Math.PI / 2],
      ]) {
        p.add(0.24, 0.34, 0.24, dx * 0.85, -1.15 + dy * 0.85, dz * 0.85, 0xffd23f, 0, rz, rx);
        p.add(0.12, 0.24, 0.12, dx * 1.3, -1.15 + dy * 1.3, dz * 1.3, 0xfaf3e6, 0, rz, rx);
      }
      const g = new THREE.Group();
      g.add(p.build(false));
      g.position.set(x, y + 3.4, z);
      this.group.add(g);
      this.pinatas.push({ g, phase: x });
    }
    this.update(0);
  }

  /** Puesto: mesa, cuatro postes, toldo de rayas, cajas con fruta y quien vende. */
  private stall(add: ReturnType<BoxBatch['at']>, c1: number, c2: number, r: () => number, i: number): void {
    for (const x of [-1.5, 1.5]) for (const z of [-0.8, 0.8]) add(0.12, z < 0 ? 2.2 : 1.9, 0.12, x, z < 0 ? 1.1 : 0.95, z, WOOD);
    for (let k = 0; k < 7; k++) add(0.5, 0.1, 2.1, -1.5 + k * 0.5, 2.12, 0.05, k % 2 ? c2 : c1, 0, 0, 0.16);
    for (let k = 0; k < 7; k++) add(0.5, 0.24, 0.06, -1.5 + k * 0.5, 1.82, 1.08, k % 2 ? c2 : c1);
    add(3, 0.7, 0.9, 0, 0.35, 0.3, WOOD);
    add(3.1, 0.08, 1, 0, 0.74, 0.3, 0xf6ead0);
    for (let k = 0; k < 4; k++) {
      const x = -1.05 + k * 0.7;
      const color = FRUIT[(k + i) % FRUIT.length];
      add(0.6, 0.22, 0.7, x, 0.89, 0.35, CRATE, 0, 0, 0.14);
      // Montoncito de fruta.
      for (let f = 0; f < 5; f++) add(0.2, 0.18, 0.2, x + (r() - 0.5) * 0.3, 1.05 + (f === 4 ? 0.14 : 0), 0.35 + (r() - 0.5) * 0.35, color, r());
    }
    // Quien vende, detrás de la mesa.
    add(0.5, 0.7, 0.32, 0, 0.95, -0.45, BRIGHT[(i + 2) % BRIGHT.length]);
    add(0.34, 0.32, 0.3, 0, 1.47, -0.45, 0xc98a5e);
    add(0.38, 0.12, 0.34, 0, 1.68, -0.47, i % 2 ? 0x2a1e1a : 0xe8cf8a);
    add(0.36, 0.45, 0.04, 0, 0.9, -0.27, 0xfaf3e6);
  }

  update(time: number): void {
    this.flagData.forEach((f, i) => {
      this.dummy.position.set(f.x, f.y, f.z);
      this.dummy.rotation.set(Math.sin(time * 2.2 + i * 0.7) * 0.28, f.turn, 0, 'YXZ');
      this.dummy.updateMatrix();
      this.flags.setMatrixAt(i, this.dummy.matrix);
    });
    this.flags.instanceMatrix.needsUpdate = true;
    for (const p of this.pinatas) {
      p.g.rotation.z = Math.sin(time * 1.1 + p.phase) * 0.12;
      p.g.rotation.y = Math.sin(time * 0.4 + p.phase) * 0.8;
    }
  }
}
