import * as THREE from 'three';
import { createSeededRandom } from '../rules/random';
import { BoxBatch } from './boxBatch';

// Pirámide en la selva (etapa 12), inspirada en las pirámides del sureste de México, sin copiar una
// real. El ring es la cima de una plataforma de piedra: alrededor hay losas con musgo, pirámides
// escalonadas atrás, árboles grandes, helechos, dos estatuas de jaguar y tucanes que cruzan.
// No hay agua: "caer" es caer al piso (polvo). Solo decoración.
// La cámara mira hacia abajo desde enfrente: detrás del ring, cosas bajas.

export class JungleScenery {
  readonly group = new THREE.Group();
  private readonly birds: { g: THREE.Group; z: number; y: number; speed: number; phase: number; wings: THREE.Group }[] = [];

  constructor(private readonly waterY: number) {
    this.group.name = 'piramide';
    const r = createSeededRandom(83);
    const b = new BoxBatch();
    const y = waterY;

    // Suelo: losas de piedra cerca del ring y tierra con pasto más lejos.
    for (let z = -14; z <= 10; z++)
      for (let x = -17; x <= 17; x++) {
        if (Math.abs(x) < 4.5 && Math.abs(z) < 4.5) continue; // debajo del ring: el hueco de las losas
        const stone = Math.abs(x) <= 7 && z >= -7 && z <= 7;
        const moss = r() < (stone ? 0.18 : 0.5);
        const c = stone ? (moss ? 0x7f8f62 : (x + z) % 2 ? 0xa59c86 : 0x998f7a) : moss ? 0x4f7a36 : 0x5f8a3e;
        b.add(stone ? 0.97 : 1, 0.3, stone ? 0.97 : 1, x, y - 0.15 + (stone ? 0 : r() * 0.1), z, c);
      }
    b.add(35, 1.2, 25, 0, y - 1.3, -2, 0x3a3022);
    b.add(9, 0.2, 9, 0, y - 0.6, 0, 0x1c1810); // el fondo del hueco bajo el ring

    // Dos pirámides escalonadas atrás.
    this.pyramid(b, -8.5, -11.5, 7, 5);
    this.pyramid(b, 7.5, -12, 9, 6);

    // Árboles grandes a los lados y al fondo (copas en capas).
    for (const [x, z, s] of [
      [-11.5, -6, 1.2],
      [-12.5, -0.5, 1.0],
      [-11, 4.5, 0.85],
      [12, -5.5, 1.1],
      [12.5, 0.5, 1.25],
      [11, 5, 0.8],
      [-15, -10, 1.3],
      [-1, -12.5, 0.9],
      [15, -11, 1.3],
      [-14, 7, 0.9],
      [14.5, 7.5, 0.9],
    ]) {
      b.add(0.5 * s, 2.2 * s, 0.5 * s, x, y + 1.1 * s, z, 0x6b4a2e);
      b.add(2.8 * s, 0.9 * s, 2.8 * s, x, y + 2.4 * s, z, 0x2f6a32, r());
      b.add(2.1 * s, 0.8 * s, 2.1 * s, x + 0.3, y + 3.1 * s, z - 0.2, 0x3f8038, r());
      b.add(1.2 * s, 0.6 * s, 1.2 * s, x - 0.2, y + 3.7 * s, z, 0x57973f, r());
      for (let k = 0; k < 3; k++) b.add(0.08, 1.2 * s, 0.08, x + (r() - 0.5) * 2 * s, y + 1.6 * s, z + 1.2 * s, 0x4f8a3a);
    }

    // Helechos y flores en la orilla de la plaza.
    for (let i = 0; i < 38; i++) {
      const side = i % 3;
      const x = side === 0 ? -8.2 - r() * 2 : side === 1 ? 8.2 + r() * 2 : (r() - 0.5) * 18;
      const z = side === 2 ? -8 - r() * 1.5 : -7 + r() * 13;
      for (let k = 0; k < 4; k++) b.add(0.95, 0.08, 0.26, x, y + 0.3 + k * 0.03, z, k % 2 ? 0x4e8a34 : 0x6aa84a, (k / 4) * Math.PI + r(), 0.35);
      if (r() < 0.3) b.add(0.24, 0.24, 0.24, x, y + 0.6, z, r() < 0.5 ? 0xe4007c : 0xf06a1a);
    }

    // Dos estatuas de jaguar de piedra, de cara a la cámara y un poco hacia el ring.
    for (const side of [-1, 1]) {
      const add = b.at(side * 7, y, 1.4, -Math.PI / 2 - side * 0.35, 1.15);
      add(1.8, 0.4, 1.3, 0, 0.2, 0, 0x8a826e);
      add(1.1, 0.6, 0.7, -0.15, 0.75, 0, 0xc9b27a);
      add(0.65, 0.65, 0.7, 0.55, 1.25, 0, 0xc9b27a);
      add(0.2, 0.22, 0.4, 0.95, 1.13, 0, 0xdccb9c);
      for (const z of [-0.24, 0.24]) {
        add(0.18, 0.2, 0.16, 0.45, 1.66, z, 0x9a8450);
        add(0.05, 0.12, 0.12, 0.89, 1.38, z * 0.8, 0x2f7a3a);
        add(0.5, 0.2, 0.2, 0.55, 0.5, z, 0xb89f68);
      }
      for (const [dx, dy, dz] of [
        [-0.45, 1.08, 0.2],
        [-0.1, 1.08, -0.18],
        [0.2, 1.08, 0.1],
      ]) add(0.16, 0.05, 0.16, dx, dy, dz, 0x6a5530);
    }

    // Piedras con grecas sueltas.
    for (const [x, z] of [
      [-5.8, -5.8],
      [5.8, -6],
      [-6.2, 5.6],
      [6.4, 5.4],
    ]) {
      b.add(1, 0.6, 1, x, y + 0.3, z, 0x9a917c, r() * 0.5);
      b.add(0.6, 0.2, 0.6, x, y + 0.7, z, 0xb8ae96, r() * 0.5);
      b.add(0.5, 0.12, 0.08, x, y + 0.35, z + 0.52, 0x6a624e);
    }
    this.group.add(b.build(false));

    // Tucanes que cruzan.
    for (const [z, height, speed, phase] of [
      [-6.5, 2.6, 1.7, 0],
      [-8, 3.2, 1.2, 17],
    ]) {
      const body = new BoxBatch();
      body.add(0.5, 0.26, 0.26, 0, 0, 0, 0x1d2330);
      body.add(0.24, 0.24, 0.24, 0.3, 0.12, 0, 0x1d2330);
      body.add(0.14, 0.16, 0.25, 0.3, 0.02, 0, 0xffe27a);
      body.add(0.38, 0.12, 0.12, 0.58, 0.14, 0, 0xf29a1f);
      body.add(0.12, 0.1, 0.1, 0.82, 0.12, 0, 0xd3262e);
      body.add(0.3, 0.08, 0.16, -0.36, -0.02, 0, 0x1d2330);
      const wing = new BoxBatch();
      wing.add(0.3, 0.05, 0.9, 0, 0.1, 0, 0x2a3350);
      const g = new THREE.Group();
      const wings = new THREE.Group();
      wings.add(wing.build(false));
      g.add(body.build(false), wings);
      this.group.add(g);
      this.birds.push({ g, z, y: height, speed, phase, wings });
    }
    this.update(0);
  }

  private pyramid(b: BoxBatch, x: number, z: number, base: number, steps: number): void {
    const y = this.waterY;
    for (let k = 0; k < steps; k++) {
      const w = base * (1 - k / (steps + 1.5));
      b.add(w, 0.55, w * 0.7, x, y + 0.27 + k * 0.55, z, k % 2 ? 0xa59c86 : 0xb8ae96);
      b.add(w + 0.1, 0.08, w * 0.7 + 0.1, x, y + 0.55 + k * 0.55, z, 0x8a826e);
      b.add(1.1, 0.55, 0.2, x, y + 0.27 + k * 0.55, z + (w * 0.7) / 2 + 0.08, 0xc9bfa6); // escalera
    }
    b.add(1.5, 0.9, 1.1, x, y + steps * 0.55 + 0.45, z, 0x8a7f6a);
    b.add(0.5, 0.6, 0.1, x, y + steps * 0.55 + 0.32, z + 0.56, 0x1d1a14);
    b.add(1.8, 0.2, 1.3, x, y + steps * 0.55 + 1.0, z, 0xb8ae96);
  }

  update(time: number): void {
    for (const bird of this.birds) {
      const x = ((time * bird.speed + bird.phase) % 40) - 20;
      bird.g.position.set(x, this.waterY + bird.y + Math.sin(time * 1.5 + bird.phase) * 0.2, bird.z);
      bird.wings.rotation.x = Math.sin(time * 9 + bird.phase) * 0.5;
    }
  }
}
