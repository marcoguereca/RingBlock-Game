import * as THREE from 'three';
import { createSeededRandom } from '../rules/random';

// Azotea de la torre roja (etapa 10), inspirada en una ciudad japonesa al atardecer, sin copiar
// ningún edificio real. El ring es un escenario sobre la azotea: alrededor hay piso de concreto,
// barda, aire acondicionado, tinaco, cerezos en macetas y pétalos que vuelan; más allá de la barda,
// la ciudad muy abajo con ventanas encendidas y la torre roja y blanca de celosía a un lado.
// Solo decoración. La cámara mira hacia abajo desde enfrente (z positivo): lo alto va atrás.

const DECK_HALF_X = 11.5;
const DECK_HALF_Z = 9.5;

export class RooftopScenery {
  readonly group = new THREE.Group();
  private readonly petals: THREE.InstancedMesh;
  private readonly petalData: { x: number; y: number; z: number; v: number; s: number }[] = [];
  private readonly dummy = new THREE.Object3D();
  private readonly beacon: THREE.MeshStandardMaterial;
  /** Hacia dónde empuja el viento a los pétalos (x, z); lo cambia la ráfaga. */
  private wind = new THREE.Vector2(1, 0.2);
  private gust = 0;

  constructor(private readonly waterY: number) {
    this.group.name = 'azotea';
    const r = createSeededRandom(41);
    const m = new THREE.Matrix4();
    const col = new THREE.Color();

    // Piso de la azotea: losas de concreto en dos tonos (un solo dibujo).
    const slabs: { x: number; z: number; c: number }[] = [];
    for (let z = -DECK_HALF_Z; z <= DECK_HALF_Z; z++)
      for (let x = -DECK_HALF_X; x <= DECK_HALF_X; x++) {
        if (Math.abs(x) < 4.5 && Math.abs(z) < 4.5) continue; // debajo del ring
        slabs.push({ x, z, c: (x + z) % 2 ? 0x8d929b : 0x979ca5 });
      }
    const deck = new THREE.InstancedMesh(new THREE.BoxGeometry(0.97, 0.3, 0.97), new THREE.MeshStandardMaterial({ roughness: 0.95 }), slabs.length);
    slabs.forEach((s, i) => {
      deck.setMatrixAt(i, m.makeTranslation(s.x, waterY - 0.15, s.z));
      deck.setColorAt(i, col.set(s.c + Math.floor(r() * 3) * 0x010101));
    });
    deck.receiveShadow = true;
    const under = new THREE.Mesh(new THREE.BoxGeometry(DECK_HALF_X * 2 + 1, 1.2, DECK_HALF_Z * 2 + 1), new THREE.MeshStandardMaterial({ color: 0x5b5f68, roughness: 1 }));
    under.position.y = waterY - 0.9;
    this.group.add(deck, under);

    // Barda alrededor (más baja enfrente, para no tapar), con franja roja.
    const wall = new THREE.MeshStandardMaterial({ color: 0xc9c5bd, roughness: 0.9 });
    const stripe = new THREE.MeshStandardMaterial({ color: 0xc8352b, roughness: 0.7 });
    const side = (w: number, d: number, x: number, z: number, h: number) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wall);
      b.position.set(x, waterY + h / 2, z);
      b.castShadow = b.receiveShadow = true;
      const s = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.12, d + 0.02), stripe);
      s.position.set(x, waterY + h - 0.06, z);
      this.group.add(b, s);
    };
    side(DECK_HALF_X * 2 + 1, 0.5, 0, -DECK_HALF_Z - 0.5, 1.2);
    side(0.5, DECK_HALF_Z * 2 + 1, -DECK_HALF_X - 0.5, 0, 1.0);
    side(0.5, DECK_HALF_Z * 2 + 1, DECK_HALF_X + 0.5, 0, 1.0);
    side(DECK_HALF_X * 2 + 1, 0.4, 0, DECK_HALF_Z + 0.5, 0.5);

    // Cosas de azotea: aparatos de aire, tinaco y una antena con foco rojo.
    const metal = new THREE.MeshStandardMaterial({ color: 0xb7bcc4, roughness: 0.5, metalness: 0.3 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x3b3f48, roughness: 0.8 });
    for (const [x, z] of [
      [-8.5, -7],
      [-6.8, -7.2],
      [8.8, -3.5],
    ]) {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 0.9), metal);
      ac.position.set(x, waterY + 0.45, z);
      ac.castShadow = true;
      const fan = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.7), dark);
      fan.position.set(x, waterY + 0.92, z);
      this.group.add(ac, fan);
    }
    const tank = new THREE.Group();
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x5d7fa8, roughness: 0.6 });
    for (const [x, z] of [
      [-0.6, -0.6],
      [0.6, -0.6],
      [-0.6, 0.6],
      [0.6, 0.6],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.2, 0.15), dark);
      leg.position.set(x, 0.6, z);
      tank.add(leg);
    }
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 1.8), tankMat);
    body.position.y = 2;
    body.castShadow = true;
    tank.add(body);
    tank.position.set(7.5, waterY, -7.2);
    this.group.add(tank);
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.5, 0.12), dark);
    mast.position.set(-3.5, waterY + 1.75, -8.4);
    this.beacon = new THREE.MeshStandardMaterial({ color: 0xff3a2a, emissive: 0xff2a1a, emissiveIntensity: 1.2 });
    const light = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), this.beacon);
    light.position.set(-3.5, waterY + 3.6, -8.4);
    this.group.add(mast, light);

    // Cerezos en macetas (las esquinas y los lados).
    for (const [x, z, s] of [
      [-9.5, -4, 1.1],
      [-9.8, 3.5, 0.9],
      [9.8, 1.5, 1],
      [4.5, -8, 0.95],
      [-6.2, 7.6, 0.75],
      [7.6, 7.5, 0.75],
    ]) this.cherry(x, z, s);

    // Torre roja y blanca de celosía, a un lado (se ve la parte de abajo; la punta sale del cuadro).
    this.tower(-17, -15);

    // La ciudad, muy abajo, detrás de la barda: edificios con ventanas encendidas.
    const groundY = waterY - 16;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshBasicMaterial({ color: 0x2a2433 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = groundY;
    this.group.add(ground);
    const blocks: { x: number; z: number; w: number; d: number; top: number; c: number }[] = [];
    const palette = [0x6f6a7a, 0x8a7f86, 0x5c6273, 0x9a8f8a, 0x7b8496];
    for (let i = 0; i < 90; i++) {
      const a = r() * Math.PI * 2;
      const d = 15 + r() * 26;
      const x = Math.cos(a) * d * 1.2;
      const z = Math.sin(a) * d;
      if (z > 8) continue; // nada enfrente de la cámara
      blocks.push({ x, z, w: 2 + r() * 3, d: 2 + r() * 3, top: waterY - 2.5 - r() * 9, c: palette[Math.floor(r() * palette.length)] });
    }
    const bmesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9 }), blocks.length);
    const windows: THREE.Matrix4[] = [];
    blocks.forEach((b, i) => {
      const h = b.top - groundY;
      bmesh.setMatrixAt(i, m.compose(new THREE.Vector3(b.x, groundY + h / 2, b.z), new THREE.Quaternion(), new THREE.Vector3(b.w, h, b.d)));
      bmesh.setColorAt(i, col.set(b.c));
      // Ventanas encendidas en la cara que mira al centro (unas cuantas por edificio).
      const toCenter = new THREE.Vector2(-b.x, -b.z).normalize();
      const faceX = Math.abs(toCenter.x) > Math.abs(toCenter.y);
      for (let k = 0; k < 6; k++) {
        if (r() < 0.45) continue;
        const wy = b.top - 0.8 - Math.floor(r() * 5) * 1.1;
        const along = (r() - 0.5) * (faceX ? b.d : b.w) * 0.7;
        const p = faceX
          ? new THREE.Vector3(b.x + Math.sign(toCenter.x) * (b.w / 2 + 0.02), wy, b.z + along)
          : new THREE.Vector3(b.x + along, wy, b.z + Math.sign(toCenter.y) * (b.d / 2 + 0.02));
        windows.push(m.clone().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, faceX ? Math.PI / 2 : 0, 0)), new THREE.Vector3(0.5, 0.45, 0.05)));
      }
    });
    const wmesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffd98a }), windows.length);
    windows.forEach((w, i) => wmesh.setMatrixAt(i, w));
    this.group.add(bmesh, wmesh);

    // Pétalos de cerezo que vuelan con el viento.
    const count = 70;
    this.petals = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.03, 0.09), new THREE.MeshStandardMaterial({ color: 0xf8bfd0, roughness: 0.8 }), count);
    this.petals.frustumCulled = false;
    for (let i = 0; i < count; i++) this.petalData.push(this.newPetal(r, true));
    this.group.add(this.petals);
  }

  /** Cerezo de bloques en maceta de concreto. */
  private cherry(x: number, z: number, s: number): void {
    const g = new THREE.Group();
    const pot = new THREE.MeshStandardMaterial({ color: 0x6b6f78, roughness: 0.9 });
    const trunk = new THREE.MeshStandardMaterial({ color: 0x5a3e2b, roughness: 0.9 });
    const pink = new THREE.MeshStandardMaterial({ color: 0xf4b6c8, roughness: 0.85 });
    const pale = new THREE.MeshStandardMaterial({ color: 0xfad3df, roughness: 0.85 });
    const box = (w: number, h: number, d: number, px: number, py: number, pz: number, mat: THREE.Material) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      b.position.set(px, py, pz);
      b.castShadow = true;
      g.add(b);
    };
    box(1.6, 0.7, 1.6, 0, 0.35, 0, pot);
    box(0.35, 1.8, 0.35, 0, 1.6, 0, trunk);
    box(0.25, 0.9, 0.25, 0.45, 2.3, 0.1, trunk);
    box(2.4, 1.1, 2.2, 0, 2.8, 0, pink);
    box(1.6, 0.8, 1.6, 0.4, 3.6, -0.2, pale);
    box(1.4, 0.7, 1.2, -0.7, 3.3, 0.5, pale);
    g.position.set(x, this.waterY, z);
    g.scale.setScalar(s);
    this.group.add(g);
  }

  /** Torre de celosía roja y blanca, por niveles (patas en las esquinas y vigas). Dos dibujos en total. */
  private tower(x: number, z: number): void {
    const parts: Record<'red' | 'white', THREE.Matrix4[]> = { red: [], white: [] };
    const add = (c: 'red' | 'white', w: number, h: number, d: number, px: number, py: number, pz: number) =>
      parts[c].push(new THREE.Matrix4().compose(new THREE.Vector3(x + px, this.waterY - 16 + py, z + pz), new THREE.Quaternion(), new THREE.Vector3(w, h, d)));
    const levels = 12;
    let y = 0;
    for (let i = 0; i < levels; i++) {
      const w = 6 * (1 - i / (levels + 2));
      const h = 2.4;
      const c = Math.floor(i / 2) % 2 ? 'white' : 'red';
      for (const [sx, sz] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) add(c, 0.35, h, 0.35, (sx * w) / 2, y + h / 2, (sz * w) / 2);
      add(c, w, 0.2, 0.2, 0, y + h, -w / 2);
      add(c, w, 0.2, 0.2, 0, y + h, w / 2);
      add(c, 0.2, 0.2, w, -w / 2, y + h, 0);
      add(c, 0.2, 0.2, w, w / 2, y + h, 0);
      if (i === 5) add('white', w + 0.8, 1, w + 0.8, 0, y + h, 0);
      y += h;
    }
    const geo = new THREE.BoxGeometry(1, 1, 1);
    for (const [c, color] of [
      ['red', 0xd94a2b],
      ['white', 0xf4f1ea],
    ] as const) {
      const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.6 }), parts[c].length);
      parts[c].forEach((m, i) => mesh.setMatrixAt(i, m));
      this.group.add(mesh);
    }
  }

  private newPetal(r: () => number = Math.random, spread = false): { x: number; y: number; z: number; v: number; s: number } {
    return {
      x: -14 + r() * (spread ? 28 : 4),
      y: this.waterY + 1 + r() * 7,
      z: -10 + r() * 16,
      v: 0.4 + r() * 0.6,
      s: r() * 6,
    };
  }

  /** La ráfaga sopla hacia (dx, dz): los pétalos se van para allá un rato más rápido. */
  blow(dx: number, dz: number): void {
    this.wind.set(dx, dz);
    this.gust = 1.5;
  }

  update(dt: number, time: number): void {
    this.beacon.emissiveIntensity = Math.sin(time * 3) > 0.6 ? 1.6 : 0.2;
    this.gust = Math.max(0, this.gust - dt);
    const speed = 1.2 + this.gust * 4;
    this.petalData.forEach((p, i) => {
      p.x += this.wind.x * speed * p.v * dt;
      p.z += this.wind.y * speed * p.v * dt;
      p.y -= 0.35 * dt;
      p.s += dt * 3;
      if (Math.abs(p.x) > 15 || Math.abs(p.z) > 12 || p.y < this.waterY) {
        Object.assign(p, this.newPetal());
        // Que entren por el lado de donde viene el viento.
        if (Math.abs(this.wind.x) >= Math.abs(this.wind.y)) p.x = -Math.sign(this.wind.x || 1) * 14;
        else p.z = -Math.sign(this.wind.y || 1) * 11;
      }
      this.dummy.position.set(p.x, p.y + Math.sin(p.s) * 0.2, p.z);
      this.dummy.rotation.set(p.s, p.s * 0.7, 0);
      this.dummy.updateMatrix();
      this.petals.setMatrixAt(i, this.dummy.matrix);
    });
    this.petals.instanceMatrix.needsUpdate = true;
  }
}
