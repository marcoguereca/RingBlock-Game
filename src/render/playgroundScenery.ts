import * as THREE from 'three';
import { createSeededRandom } from '../rules/random';
import { BoxBatch } from './boxBatch';

// Patio de juegos (1.16): el lugar de los minijuegos mientras llega un rival. De día y con colores
// vivos, para que no se confunda con una pelea. Quien se cae, cae a la alberca de pelotas.
// Solo decoración. La cámara mira desde enfrente: atrás y a los lados lo alto, enfrente lo bajo.

const COLORS = [0xff5d5d, 0xffd23f, 0x35b6e6, 0x53c66b, 0xff8fc0, 0xa678e8];
const [RED, YELLOW, BLUE, GREEN, PINK, PURPLE] = COLORS;
const CREAM = 0xfff6e0;

export class PlaygroundScenery {
  readonly group = new THREE.Group();
  private readonly swings: THREE.Group[] = [];
  private readonly seesaw = new THREE.Group();
  private readonly spinner = new THREE.Group();
  private readonly balloons: THREE.Group[] = [];

  constructor(waterY: number) {
    this.group.name = 'patio';
    const y = waterY;
    const r = createSeededRandom(37);
    const b = new BoxBatch();

    // Pasto y piso de hule de colores alrededor de la alberca.
    b.add(80, 1, 60, 0, y - 0.62, -6, 0x7cc466);
    for (let i = 0; i < 90; i++) b.add(1.2, 0.08, 1.2, -24 + r() * 48, y - 0.1, -20 + r() * 34, r() < 0.5 ? 0x8ed277 : 0x6fb85b);
    for (let x = -11; x <= 11; x += 2)
      for (let z = -9; z <= 9; z += 2) {
        if (Math.abs(x) < 6 && Math.abs(z) < 6) continue;
        b.add(1.96, 0.16, 1.96, x, y - 0.02, z, (x + z) % 4 ? 0xffd98a : 0xffb88a);
      }

    // Alberca de pelotas, con su barda acolchada.
    b.add(12, 0.3, 12, 0, y - 0.15, 0, 0x2b7fb0);
    for (let i = 0; i < 24; i++) {
      const at = -5.75 + (i % 12) * 1.045;
      const side = i < 12 ? -1 : 1;
      b.add(1.03, 1, 0.7, at, y + 0.5, side * 6.1, COLORS[i % 6]);
      b.add(0.7, 1, 1.03, side * 6.1, y + 0.5, at, COLORS[(i + 2) % 6]);
    }
    for (let i = 0; i < 620; i++) b.add(0.42, 0.42, 0.42, -5.5 + r() * 11, y + 0.22 + r() * 0.35, -5.5 + r() * 11, COLORS[Math.floor(r() * 6)], r() * 3, r() * 2);

    // Resbaladilla con torre, a la izquierda.
    const s = b.at(-9.6, y, -5.2, 0.5, 1.25);
    for (const dx of [-0.8, 0.8]) for (const dz of [-0.8, 0.8]) s(0.2, 3.6, 0.2, dx, 1.8, dz, RED);
    s(1.9, 0.2, 1.9, 0, 1.9, 0, YELLOW);
    for (let i = 0; i < 4; i++) s(2.3 - i * 0.55, 0.3, 2.3 - i * 0.55, 0, 3.7 + i * 0.3, 0, i % 2 ? CREAM : BLUE);
    for (let i = 0; i < 6; i++) s(1.1, 0.14, 0.62, 0, 1.75 - i * 0.3, 1.2 + i * 0.5, GREEN, 0, 0, 0.5);
    for (const dx of [-0.6, 0.6]) for (let i = 0; i < 6; i++) s(0.14, 0.36, 0.62, dx, 1.9 - i * 0.3, 1.2 + i * 0.5, 0x3aa654, 0, 0, 0.5);
    for (let i = 0; i < 5; i++) s(0.9, 0.12, 0.12, 0, 0.3 + i * 0.36, -1, CREAM);

    // Columpios, atrás.
    for (const x of [-4.6, -0.2]) for (const dz of [-0.7, 0.7]) b.add(0.18, 3.9, 0.18, x, y + 1.85, -8.6 + dz, PURPLE, 0, 0, dz * -0.35);
    b.add(4.7, 0.2, 0.2, -2.4, y + 3.7, -8.6, PURPLE);
    // Pasamanos en arco, atrás a la derecha.
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI;
      for (const dz of [-0.6, 0.6]) b.add(0.62, 0.18, 0.18, 5.2 + Math.cos(a) * 1.9, y + Math.sin(a) * 2.3 + 0.1, -8.8 + dz, i % 2 ? YELLOW : BLUE, 0, a + Math.PI / 2);
      b.add(0.12, 0.12, 1.2, 5.2 + Math.cos(a) * 1.9, y + Math.sin(a) * 2.3 + 0.1, -8.8, CREAM);
    }
    // Arenero con cubeta, a la derecha.
    b.add(4, 0.5, 3.4, 9.7, y + 0.2, 3.2, RED);
    b.add(3.5, 0.1, 2.9, 9.7, y + 0.45, 3.2, 0xf0d79a);
    b.add(1.1, 0.6, 1.1, 9.2, y + 0.75, 2.8, 0xe4c67f);
    b.add(0.6, 0.5, 0.6, 9.2, y + 1.3, 2.8, 0xf0d79a);
    b.add(0.6, 0.6, 0.6, 10.6, y + 0.8, 3.8, BLUE);
    b.add(0.72, 0.1, 0.72, 10.6, y + 1.1, 3.8, YELLOW);
    // Avioncito (rayuela) pintado en el piso y gises, a la izquierda.
    [[0], [0], [-0.5, 0.5], [0], [-0.5, 0.5], [0]].forEach((row, i) => row.forEach((dx, k) => b.add(0.92, 0.04, 0.92, -9.6 + dx * 1.9, y + 0.09, 6.4 - i * 0.98, COLORS[(i + k) % 6])));
    for (let i = 0; i < 3; i++) b.add(0.14, 0.14, 0.7, -7.4, y + 0.15, 5.6 - i * 0.7, COLORS[i + 1], 0.5 + i);

    // Barda de lápices, árboles y la escuela al fondo.
    for (let i = 0; i < 40; i++) {
      const x = -19.5 + i;
      b.add(0.72, 2, 0.4, x, y + 1, -12.4, COLORS[i % 6]);
      b.add(0.5, 0.34, 0.36, x, y + 2.15, -12.4, 0xf2cf9c);
      b.add(0.2, 0.22, 0.3, x, y + 2.42, -12.4, COLORS[i % 6]);
    }
    for (const [x, z] of [[-13, -9.4], [12.6, -9.6], [-14, 0.4], [14, -2.4], [-13.4, 7]]) {
      b.add(0.6, 2.2, 0.6, x, y + 1.1, z, 0x8a5c34);
      b.add(2.8, 1.6, 2.6, x, y + 2.8, z, 0x55a850);
      b.add(1.9, 1.1, 1.8, x + 0.2, y + 4, z, 0x66bb5e);
      for (let i = 0; i < 4; i++) b.add(0.3, 0.3, 0.3, x - 1 + i * 0.65, y + 2.5 + (i % 2) * 0.8, z + 1.35, RED);
    }
    b.add(17, 5, 3, 0, y + 2.4, -17, 0xffc27a);
    b.add(18, 0.5, 3.6, 0, y + 5.1, -17, RED);
    for (let i = 0; i < 7; i++) b.add(1.3, 1.5, 0.1, -6.9 + i * 2.3, y + 3.2, -15.45, 0xbfeaff);
    this.group.add(b.build(false));

    // Lo que se mueve: columpios, sube y baja, y rueda giratoria.
    [RED, GREEN].forEach((color, i) => {
      const w = new BoxBatch();
      for (const dx of [-0.4, 0.4]) w.add(0.06, 2.6, 0.06, dx, -1.3, 0, CREAM);
      w.add(1, 0.14, 0.5, 0, -2.6, 0, color);
      const g = new THREE.Group();
      g.position.set(-3.5 + i * 2.2, y + 3.65, -8.6);
      g.add(w.build(false));
      this.swings.push(g);
    });
    const w = new BoxBatch();
    w.add(4.6, 0.18, 0.5, 0, 0, 0, YELLOW);
    for (const dx of [-1, 1]) { w.add(0.6, 0.12, 0.62, dx * 1.9, 0.14, 0, RED); w.add(0.1, 0.5, 0.6, dx * 1.45, 0.32, 0, BLUE); }
    this.seesaw.position.set(9.6, y + 0.85, -3.4);
    this.seesaw.rotation.y = 1.1;
    this.seesaw.add(w.build(false));
    const base = new BoxBatch().add(0.8, 0.8, 0.8, 9.6, y + 0.4, -3.4, PURPLE);
    const d = new BoxBatch();
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; d.add(1.3, 0.2, 1.25, Math.cos(a) * 0.85, i * 0.012, Math.sin(a) * 0.85, COLORS[i], -a); d.add(0.1, 0.8, 0.1, Math.cos(a) * 1.25, 0.5, Math.sin(a) * 1.25, CREAM); }
    d.add(0.3, 1, 0.3, 0, 0.5, 0, CREAM);
    this.spinner.position.set(-9.8, y + 0.3, -0.2);
    this.spinner.add(d.build(false));
    this.group.add(...this.swings, this.seesaw, base.build(false), this.spinner);

    // Globos amarrados a la barda de la alberca.
    [[-5.9, -5.9, RED], [5.9, -5.9, YELLOW], [-3.2, -6.1, BLUE], [3.2, -6.1, PINK]].forEach(([x, z, color]) => {
      const k = new BoxBatch();
      k.add(0.03, 1.9, 0.03, 0, 0.95, 0, CREAM);
      k.add(0.66, 0.8, 0.66, 0, 2.25, 0, color);
      k.add(0.44, 0.96, 0.44, 0, 2.23, 0, color);
      const g = new THREE.Group();
      g.position.set(x, y + 1, z);
      g.add(k.build(false));
      this.balloons.push(g);
      this.group.add(g);
    });
    this.update(0);
  }

  update(time: number): void {
    this.swings.forEach((g, i) => (g.rotation.x = Math.sin(time * 1.9 + i * 1.6) * 0.55));
    this.seesaw.rotation.z = Math.sin(time * 1.3) * 0.26;
    this.spinner.rotation.y = time * 0.7;
    this.balloons.forEach((g, i) => { g.rotation.z = Math.sin(time * 0.9 + i) * 0.12; g.rotation.x = Math.cos(time * 0.7 + i * 2) * 0.08; });
  }
}
