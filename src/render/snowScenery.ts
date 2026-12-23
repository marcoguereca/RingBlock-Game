import * as THREE from 'three';
import { createSeededRandom } from '../rules/random';

// Monte nevado con aguas termales (etapa 10), inspirado en los Alpes del centro de Japón, sin
// copiar un lugar real. El ring está en medio de un estanque de agua caliente (el agua la pone
// SeaView con su color turquesa); alrededor: orillas de nieve con rocas, pinos nevados, picos
// blancos atrás, vapor que sube, nieve que cae y dos monos de las nieves bañándose.
// Solo decoración. Lo alto va atrás: la cámara mira hacia abajo desde enfrente.

export class SnowScenery {
  readonly group = new THREE.Group();
  private readonly flakes: THREE.InstancedMesh;
  private readonly flakeData: { x: number; y: number; z: number; v: number; s: number }[] = [];
  private readonly steam: { mesh: THREE.Mesh; t: number; x: number; z: number; speed: number }[] = [];
  private readonly monkeys: THREE.Group[] = [];
  private readonly dummy = new THREE.Object3D();

  constructor(private readonly waterY: number) {
    this.group.name = 'nevado';
    const r = createSeededRandom(53);
    const m = new THREE.Matrix4();
    const col = new THREE.Color();

    // Orilla de nieve y rocas: un anillo de bloques alrededor del estanque (más alto atrás).
    const banks: { p: THREE.Vector3; s: THREE.Vector3; c: number }[] = [];
    for (let ring = 0; ring < 3; ring++) {
      const radius = 9 + ring * 1.7;
      const count = Math.round(radius * 3.4);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + ring * 0.5;
        const x = Math.cos(a) * radius * 1.2;
        const z = Math.sin(a) * radius;
        const back = (1 - Math.sin(a)) / 2;
        const top = waterY + 0.3 + ring * (0.5 + back * 0.9) + r() * 0.5;
        const h = top - (waterY - 1.5);
        const rock = r() < 0.22;
        banks.push({
          p: new THREE.Vector3(x, waterY - 1.5 + h / 2, z),
          s: new THREE.Vector3(1.8 + r(), h, 1.8 + r()),
          c: rock ? 0x6e7378 : [0xf4f8fb, 0xe6eef4, 0xffffff][Math.floor(r() * 3)],
        });
      }
    }
    const bank = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.95 }), banks.length);
    banks.forEach((b, i) => {
      bank.setMatrixAt(i, m.compose(b.p, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 0.4, 0)), b.s));
      bank.setColorAt(i, col.set(b.c));
    });
    bank.receiveShadow = true;
    this.group.add(bank);

    // Pinos nevados: pisos verdes con gorro blanco (instancias: 2 dibujos para todo el bosque).
    const greens: THREE.Matrix4[] = [];
    const caps: THREE.Matrix4[] = [];
    const trunks: THREE.Matrix4[] = [];
    for (let i = 0; i < 34; i++) {
      const a = Math.PI * (0.95 + r() * 1.1);
      const d = 12.5 + r() * 7;
      const x = Math.cos(a) * d * 1.2;
      const z = Math.sin(a) * d;
      const base = waterY + 1.6 + (1 - Math.sin(a)) * 0.8;
      const s = 0.8 + r() * 0.6;
      trunks.push(m.clone().compose(new THREE.Vector3(x, base + 0.4 * s, z), new THREE.Quaternion(), new THREE.Vector3(0.4 * s, 0.8 * s, 0.4 * s)));
      for (let k = 0; k < 3; k++) {
        const w = (2.2 - k * 0.6) * s;
        const y = base + (0.9 + k * 0.85) * s;
        greens.push(m.clone().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(w, 0.7 * s, w)));
        caps.push(m.clone().compose(new THREE.Vector3(x, y + 0.38 * s, z), new THREE.Quaternion(), new THREE.Vector3(w * 0.85, 0.16 * s, w * 0.85)));
      }
    }
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const inst = (list: THREE.Matrix4[], color: number) => {
      const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.9 }), list.length);
      list.forEach((mm, i) => mesh.setMatrixAt(i, mm));
      mesh.castShadow = true;
      this.group.add(mesh);
    };
    inst(trunks, 0x5a3e2b);
    inst(greens, 0x2f5a3c);
    inst(caps, 0xffffff);

    // Picos blancos atrás, en escalones.
    for (const [x, z, w, layers] of [
      [-11, -20, 9, 6],
      [3, -24, 12, 8],
      [15, -19, 8, 5],
    ] as const) {
      for (let k = 0; k < layers; k++) {
        const width = w * (1 - k / (layers + 1));
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(width, 1.6, width * 0.7),
          new THREE.MeshStandardMaterial({ color: k < layers / 2 ? 0x8b97a3 : 0xf6f9fb, roughness: 0.9 }),
        );
        block.position.set(x, waterY + 0.8 + k * 1.6, z);
        this.group.add(block);
      }
    }

    // Vapor que sube del agua caliente, alrededor del ring.
    const steamMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.28, depthWrite: false });
    for (let i = 0; i < 14; i++) {
      const a = r() * Math.PI * 2;
      const d = 6.4 + r() * 2.4;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), steamMat);
      this.group.add(mesh);
      this.steam.push({ mesh, t: r(), x: Math.cos(a) * d * 1.15, z: Math.sin(a) * d, speed: 0.15 + r() * 0.1 });
    }

    // Dos monos de las nieves bañándose a los lados (solo asoman la cabeza y los hombros).
    this.monkeys.push(this.monkey(-6.6, 1.5, 0.6), this.monkey(6.8, -1, -0.5));

    // Nieve que cae.
    const count = 90;
    this.flakes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xffffff }), count);
    this.flakes.frustumCulled = false;
    for (let i = 0; i < count; i++) this.flakeData.push(this.newFlake(r, true));
    this.group.add(this.flakes);
  }

  /** Mono de las nieves de bloques: pelo gris, cara roja, con un poco de nieve en la cabeza. */
  private monkey(x: number, z: number, turn: number): THREE.Group {
    const g = new THREE.Group();
    const fur = new THREE.MeshStandardMaterial({ color: 0xa9a39a, roughness: 1 });
    const face = new THREE.MeshStandardMaterial({ color: 0xd9776d, roughness: 0.8 });
    const eye = new THREE.MeshStandardMaterial({ color: 0x2a1e1a });
    const snow = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    const box = (w: number, h: number, d: number, px: number, py: number, pz: number, mat: THREE.Material) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      b.position.set(px, py, pz);
      g.add(b);
    };
    box(1.1, 0.6, 0.8, 0, 0.1, 0, fur); // hombros
    box(0.8, 0.7, 0.7, 0, 0.7, 0, fur); // cabeza
    box(0.55, 0.45, 0.1, 0, 0.62, 0.36, face);
    box(0.1, 0.1, 0.05, -0.13, 0.7, 0.42, eye);
    box(0.1, 0.1, 0.05, 0.13, 0.7, 0.42, eye);
    box(0.6, 0.12, 0.5, 0, 1.1, 0, snow);
    g.position.set(x, this.waterY - 0.1, z);
    g.rotation.y = turn;
    this.group.add(g);
    return g;
  }

  private newFlake(r: () => number = Math.random, spread = false): { x: number; y: number; z: number; v: number; s: number } {
    return { x: (r() - 0.5) * 30, y: this.waterY + (spread ? r() * 12 : 12), z: -14 + r() * 22, v: 0.7 + r() * 0.8, s: r() * 6 };
  }

  update(dt: number, time: number): void {
    for (const s of this.steam) {
      s.t = (s.t + dt * s.speed) % 1;
      s.mesh.position.set(s.x + Math.sin(s.t * 5) * 0.3, this.waterY + 0.2 + s.t * 3, s.z);
      s.mesh.scale.setScalar(0.4 + s.t * 1.1);
    }
    this.monkeys.forEach((g, i) => (g.position.y = this.waterY - 0.1 + Math.sin(time * 1.1 + i * 2) * 0.05));
    this.flakeData.forEach((f, i) => {
      f.y -= f.v * dt;
      f.s += dt;
      if (f.y < this.waterY) Object.assign(f, this.newFlake());
      this.dummy.position.set(f.x + Math.sin(f.s * 1.3) * 0.3, f.y, f.z);
      this.dummy.updateMatrix();
      this.flakes.setMatrixAt(i, this.dummy.matrix);
    });
    this.flakes.instanceMatrix.needsUpdate = true;
  }
}
