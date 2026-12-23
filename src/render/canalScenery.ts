import * as THREE from 'three';
import { createSeededRandom } from '../rules/random';
import { BoxBatch } from './boxBatch';

// Canales con trajineras (etapa 11), inspirados en los canales del sur de la capital de México, sin
// copiar un lugar real. El ring está en medio del canal (el agua verde la pone SeaView); alrededor:
// trajineras de colores que se mecen, chinampas (islitas de cultivo) con árboles altos y flores,
// lirios, patos y papel picado. Solo decoración. La cámara mira hacia abajo desde enfrente (z
// positivo): detrás del ring solo se ven las cosas bajas, así que nada muy alto ahí.

const BRIGHT = [0xe4007c, 0xffd23f, 0x13a8a0, 0xf06a1a, 0x7a4fc9, 0x3f9a46];

export class CanalScenery {
  readonly group = new THREE.Group();
  private readonly boats: { g: THREE.Group; phase: number }[] = [];
  private readonly ducks: { g: THREE.Group; x: number; z: number; phase: number }[] = [];

  constructor(private readonly waterY: number) {
    this.group.name = 'canal';
    const r = createSeededRandom(61);
    const b = new BoxBatch();

    // Chinampas: islitas de tierra con pasto, flores y árboles altos y delgados (atrás y a los lados).
    const chinampas: [number, number, number, number][] = [
      // x, z, ancho, fondo
      [-10, -10.5, 6, 2.6],
      [0, -11.5, 8, 2.4],
      [10.5, -10, 6, 2.6],
      [-12.8, -2, 2.6, 6],
      [13, 0.5, 2.6, 6],
    ];
    for (const [x, z, w, d] of chinampas) {
      b.add(w, 0.8, d, x, waterY, z, 0x6b4a33);
      b.add(w - 0.1, 0.18, d - 0.1, x, waterY + 0.48, z, 0x6fa34a);
      const flowers = Math.round(w * d * 1.1);
      for (let i = 0; i < flowers; i++) {
        const fx = x + (r() - 0.5) * (w - 0.6);
        const fz = z + (r() - 0.5) * (d - 0.6);
        b.add(0.08, 0.22, 0.08, fx, waterY + 0.68, fz, 0x3f7a3a);
        b.add(0.22, 0.14, 0.22, fx, waterY + 0.84, fz, BRIGHT[Math.floor(r() * 4)]);
      }
      // Árboles de la orilla (tronco café y copa alta).
      const trees = Math.round(Math.max(w, d) / 1.6);
      for (let i = 0; i < trees; i++) {
        const along = (i + 0.5) / trees - 0.5;
        const tx = x + (w > d ? along * w : (x < 0 ? -0.6 : 0.6));
        const tz = z + (w > d ? -d * 0.3 : along * d);
        const h = 1.6 + r() * 1.2;
        b.add(0.24, h, 0.24, tx, waterY + 0.5 + h / 2, tz, 0x5a3e2b);
        b.add(0.75, h * 0.8, 0.75, tx, waterY + 0.5 + h, tz, i % 2 ? 0x3f7a3a : 0x55903f);
        b.add(0.45, h * 0.35, 0.45, tx, waterY + 0.5 + h * 1.5, tz, 0x6aa14a);
      }
    }

    // Lirios con flor alrededor del ring.
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2;
      const d = 6.4 + r() * 3.4;
      const x = Math.cos(a) * d * 1.15;
      const z = Math.sin(a) * d * 0.9;
      if (z > 4.5) continue;
      const s = 0.45 + r() * 0.35;
      b.add(s, 0.06, s, x, waterY + 0.1, z, 0x4f8a3f, r() * 2);
      if (r() < 0.4) b.add(0.18, 0.16, 0.18, x, waterY + 0.2, z, r() < 0.5 ? 0xf49ac1 : 0xfaf3e6);
    }

    // Papel picado entre dos postes, detrás del ring.
    for (const x of [-6.6, 6.6]) b.add(0.16, 2.8, 0.16, x, waterY + 1.4, -6.6, 0x6b4423);
    b.add(13.2, 0.04, 0.04, 0, waterY + 2.75, -6.6, 0x1d2330);
    for (let i = 0; i < 24; i++) b.add(0.42, 0.42, 0.04, -6.1 + i * 0.53, waterY + 2.5 - Math.sin((i / 23) * Math.PI) * 0.25, -6.6, BRIGHT[i % BRIGHT.length]);

    this.group.add(b.build(false));

    // Trajineras: dos atrás, una a cada lado y dos en las esquinas de enfrente.
    const boats: [number, number, number, number, number][] = [
      // x, z, giro, color del casco, color del techo
      [-4.2, -8.2, 0.08, 0xe4007c, 0xffd23f],
      [4.6, -8.6, -0.1, 0x13a8a0, 0xf06a1a],
      [-8.6, -2.6, Math.PI / 2 + 0.12, 0xffd23f, 0x7a4fc9],
      [8.8, -1.2, Math.PI / 2 - 0.1, 0x3f9a46, 0xe4007c],
      [-9.6, 3.8, 0.5, 0x7a4fc9, 0x13a8a0],
      [9.6, 4, -0.45, 0xf06a1a, 0xffd23f],
    ];
    boats.forEach(([x, z, turn, hull, roof], i) => {
      const g = this.boat(hull, roof, i);
      g.position.set(x, waterY, z);
      g.rotation.y = turn;
      this.group.add(g);
      this.boats.push({ g, phase: i * 1.7 });
    });

    // Patos.
    for (const [x, z] of [
      [-6.4, 2.4],
      [6.6, 2.8],
      [2.2, -6.2],
    ]) {
      const d = new BoxBatch();
      d.add(0.5, 0.26, 0.34, 0, 0.18, 0, 0xfaf3e6);
      d.add(0.22, 0.22, 0.22, 0.24, 0.42, 0, 0xfaf3e6);
      d.add(0.14, 0.08, 0.14, 0.4, 0.4, 0, 0xf08a1e);
      d.add(0.04, 0.05, 0.24, 0.33, 0.47, 0, 0x1d2330);
      d.add(0.12, 0.16, 0.2, -0.28, 0.3, 0, 0xfaf3e6, 0, 0.5);
      const g = new THREE.Group();
      g.add(d.build(false));
      g.position.set(x, waterY, z);
      this.group.add(g);
      this.ducks.push({ g, x, z, phase: x });
    }
  }

  /** Trajinera de bloques: casco de colores, techo, arco al frente adornado y quien la empuja. */
  private boat(hull: number, roof: number, seed: number): THREE.Group {
    const b = new BoxBatch();
    const wood = 0x8a5a34;
    b.add(4.2, 0.35, 1.5, 0, 0.2, 0, wood);
    b.add(4.3, 0.28, 0.16, 0, 0.45, 0.76, hull);
    b.add(4.3, 0.28, 0.16, 0, 0.45, -0.76, hull);
    for (const side of [-1, 1]) {
      b.add(0.55, 0.3, 1.2, side * 2.3, 0.4, 0, hull, 0, side * 0.35); // puntas levantadas
      for (const z of [-0.65, 0.65]) b.add(0.09, 1.05, 0.09, side * 1.35, 0.9, z, wood);
    }
    b.add(3.1, 0.12, 1.55, 0, 1.45, 0, roof);
    b.add(3.1, 0.14, 0.1, 0, 1.36, 0.76, hull);
    // Arco del frente con cuadros de colores (como un letrero, sin letras).
    b.add(0.14, 0.55, 1.55, 1.62, 1.6, 0, hull);
    for (let k = 0; k < 5; k++) b.add(0.18, 0.2, 0.2, 1.63, 1.98 + (k === 2 ? 0.08 : 0), -0.62 + k * 0.31, BRIGHT[(k + seed) % BRIGHT.length]);
    // Flores a lo largo del borde del techo.
    for (let k = 0; k < 9; k++) b.add(0.16, 0.16, 0.16, -1.4 + k * 0.35, 1.56, 0.74, BRIGHT[(k + seed * 2) % 4]);
    // Mesa larga con mantel y banquitos.
    b.add(2.2, 0.1, 0.5, 0, 0.72, 0, 0xf6ead0);
    b.add(2.0, 0.28, 0.4, 0, 0.53, 0, wood);
    for (let k = 0; k < 4; k++) for (const z of [-0.5, 0.5]) b.add(0.28, 0.26, 0.24, -0.9 + k * 0.6, 0.5, z, BRIGHT[(k + seed + 1) % BRIGHT.length]);
    // Quien la empuja con su palo, atrás.
    b.add(0.34, 0.55, 0.28, -1.85, 0.8, 0, BRIGHT[(seed + 3) % BRIGHT.length]);
    b.add(0.28, 0.26, 0.26, -1.85, 1.22, 0, 0xc98a5e);
    b.add(0.6, 0.08, 0.6, -1.85, 1.39, 0, 0xe8cf8a);
    b.add(0.3, 0.12, 0.3, -1.85, 1.48, 0, 0xd9b96a);
    b.add(0.07, 2.2, 0.07, -2.15, 0.8, 0.45, wood, 0, -0.3);
    const g = new THREE.Group();
    g.add(b.build(false));
    return g;
  }

  update(time: number): void {
    for (const { g, phase } of this.boats) {
      g.position.y = this.waterY + Math.sin(time * 1.3 + phase) * 0.06;
      g.rotation.z = Math.sin(time * 0.9 + phase) * 0.02;
    }
    for (const d of this.ducks) {
      d.g.position.x = d.x + Math.sin(time * 0.35 + d.phase) * 0.9;
      d.g.position.y = this.waterY + Math.sin(time * 2 + d.phase) * 0.03;
      d.g.rotation.y = Math.cos(time * 0.35 + d.phase) > 0 ? 0 : Math.PI;
    }
  }
}
