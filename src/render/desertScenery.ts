import * as THREE from 'three';
import { createSeededRandom } from '../rules/random';
import { BoxBatch } from './boxBatch';

// Desierto con nopales (etapa 11), inspirado en el norte de México, sin copiar un lugar real. El ring
// está sobre la arena: sahuaros, nopales con tunas, magueyes, rocas, mesetas rojizas atrás y bolas de
// ramas que ruedan. No hay agua: "caer" es caer a la arena (polvo).
// Solo decoración. La cámara mira hacia abajo desde enfrente: detrás del ring, cosas bajas.

export class DesertScenery {
  readonly group = new THREE.Group();
  private readonly weeds: { g: THREE.Group; z: number; speed: number; phase: number }[] = [];

  constructor(private readonly waterY: number) {
    this.group.name = 'desierto';
    const r = createSeededRandom(71);
    const b = new BoxBatch();
    const y = waterY;

    // Arena: baldosas grandes en tonos cercanos y montículos.
    for (let z = -14; z <= 10; z += 1.5)
      for (let x = -18; x <= 18; x += 1.5) {
        if (Math.abs(x) < 4.2 && Math.abs(z) < 4.2) continue; // debajo del ring
        const c = [0xe2c38c, 0xdcbb82, 0xe6c995][Math.floor(r() * 3)];
        b.add(1.5, 0.4, 1.5, x, y - 0.2 + (r() < 0.12 ? 0.12 : 0), z, c);
      }
    b.add(39, 1.2, 26, 0, y - 1.0, -2, 0xb8905c);
    b.add(9, 0.3, 9, 0, y - 0.35, 0, 0xd2ae74); // arena bajo el ring

    // Mesetas rojizas atrás, en capas.
    for (const [x, z, w, h] of [
      [-12, -11.5, 6, 2.6],
      [-3.5, -12.5, 5, 1.6],
      [6, -12, 7, 2.2],
      [15, -9, 4, 3],
      [-16, -3, 3.5, 3.2],
    ]) {
      const layers = Math.round(h / 0.5);
      for (let k = 0; k < layers; k++) {
        const width = w - k * 0.25 + (k === layers - 1 ? 0.3 : 0);
        b.add(width, 0.5, 2.6 - k * 0.1, x, y + 0.25 + k * 0.5, z, k % 2 ? 0xb5653a : 0xa5562f);
      }
      b.add(w - layers * 0.25, 0.14, 1.8, x, y + layers * 0.5 + 0.07, z, 0xd08a55);
    }

    // Sahuaros.
    for (const [x, z, h] of [
      [-7.6, -7, 3.2],
      [3.4, -8.4, 2.4],
      [8.4, -6.4, 3.4],
      [-10.4, -0.8, 3],
      [10.6, 1.4, 2.8],
      [-8.8, 4.6, 1.8],
      [-1.6, -9, 2],
    ]) this.saguaro(b.at(x, y, z, (r() - 0.5) * 0.6), h);

    // Nopales con tunas.
    for (const [x, z] of [
      [-5.6, -6.2],
      [6, -5.8],
      [-7.4, 0.8],
      [7.6, -1.6],
      [7.2, 3.8],
      [-6.4, -3.6],
    ]) this.nopal(b.at(x, y, z, (r() - 0.5) * 1.2, 0.9 + r() * 0.4));

    // Magueyes (hojas en punta) y rocas.
    for (const [x, z] of [
      [-6.8, 3],
      [6.4, 1.4],
      [1.4, -6.8],
      [-3.2, -6.6],
      [9.6, -3.8],
    ]) {
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        b.add(0.14, 0.9, 0.22, x + Math.cos(a) * 0.3, y + 0.34, z + Math.sin(a) * 0.3, k % 2 ? 0x6f9a7a : 0x5d8a6a, -a, -0.75);
      }
      b.add(0.18, 0.8, 0.18, x, y + 0.4, z, 0x7aa886);
    }
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2;
      const d = 6 + r() * 7;
      const x = Math.cos(a) * d * 1.15;
      const z = Math.sin(a) * d * 0.8;
      if (Math.abs(x) < 5 && Math.abs(z) < 5) continue;
      const s = 0.2 + r() * 0.5;
      b.add(s, s * 0.6, s * 0.8, x, y + s * 0.25, z, r() < 0.5 ? 0xa8765a : 0x9a8578, r() * 3);
    }
    this.group.add(b.build(false));

    // Bolas de ramas secas que ruedan de un lado a otro, por detrás y por enfrente.
    for (const [z, speed, phase] of [
      [-6.9, 1.6, 0],
      [-5.6, 1.1, 14],
      [5.6, 1.9, 25],
    ]) {
      const w = new BoxBatch();
      for (let i = 0; i < 26; i++) w.add(0.05, 0.62, 0.05, (r() - 0.5) * 0.3, (r() - 0.5) * 0.3, (r() - 0.5) * 0.3, r() < 0.5 ? 0x9a7a48 : 0x7a5c34, r() * 3, r() * 3, r() * 3);
      const g = new THREE.Group();
      g.add(w.build(false));
      this.group.add(g);
      this.weeds.push({ g, z, speed, phase });
    }
    this.update(0);
  }

  private saguaro(add: ReturnType<BoxBatch['at']>, h: number): void {
    const green = 0x4f8a4a;
    const dark = 0x3f7440;
    add(0.55, h, 0.55, 0, h / 2, 0, green);
    add(0.12, h, 0.58, 0, h / 2, 0, dark);
    add(0.45, 0.2, 0.45, 0, h + 0.1, 0, green);
    // Dos brazos en L.
    add(0.6, 0.3, 0.34, 0.5, h * 0.45, 0, green);
    add(0.34, h * 0.35, 0.34, 0.78, h * 0.6, 0, green);
    add(0.6, 0.3, 0.34, -0.5, h * 0.58, 0, green);
    add(0.34, h * 0.28, 0.34, -0.78, h * 0.7, 0, green);
    add(0.16, 0.12, 0.16, 0.78, h * 0.79, 0, 0xfaf3e6);
  }

  private nopal(add: ReturnType<BoxBatch['at']>): void {
    add(0.8, 0.9, 0.16, 0, 0.45, 0, 0x5f9a3a);
    add(0.62, 0.75, 0.15, -0.42, 1.15, 0.02, 0x6fae44, 0, 0.45);
    add(0.62, 0.75, 0.15, 0.4, 1.12, -0.02, 0x6fae44, 0, -0.45);
    add(0.45, 0.55, 0.14, 0.05, 1.75, 0, 0x7cbc50, 0.3);
    for (const [x, y] of [
      [-0.66, 1.52],
      [0.62, 1.48],
      [0.05, 2.08],
      [0.3, 1.55],
    ]) add(0.16, 0.2, 0.16, x, y, 0, 0xd8346a);
  }

  update(time: number): void {
    for (const w of this.weeds) {
      const x = ((time * w.speed + w.phase) % 34) - 17;
      w.g.position.set(x, this.waterY + 0.36 + Math.abs(Math.sin(time * 3 + w.phase)) * 0.18, w.z);
      w.g.rotation.z = -time * w.speed * 2.6;
    }
  }
}
