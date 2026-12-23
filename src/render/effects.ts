import * as THREE from 'three';

// Efectos de bloques: chispas al chocar, humo al cargar la embestida y chapuzón al caer al agua.
// Son cubitos que salen volando y se encogen. Solo decoración: no afectan las reglas.

const MAX = 400;

interface Particle {
  life: number;
  max: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  gravity: number;
  drag: number;
}

export class Effects {
  readonly mesh: THREE.InstancedMesh;
  private readonly parts: Particle[] = [];
  private readonly dummy = new THREE.Object3D();
  private readonly color = new THREE.Color();
  private next = 0;
  /** 1 = normal, 0.5 = "reducir movimiento". */
  amount = 1;
  /** Colores del chapuzón: agua en el mar y el estanque, lava en el volcán. */
  splashColors: [number, number] = [0xeaf1f2, 0x7fa3c4];

  constructor() {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < MAX; i++) {
      this.parts.push({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0, gravity: 0, drag: 0 });
      this.mesh.setColorAt(i, this.color.set(0xffffff));
    }
    this.hideAll();
  }

  /** Chispas naranjas y amarillas, más con un golpe más fuerte. */
  sparks(x: number, y: number, z: number, strength = 1): void {
    const n = Math.round(14 * strength * this.amount);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 3 * strength;
      this.spawn(x, y, z, Math.cos(a) * sp, 2 + Math.random() * 3, Math.sin(a) * sp, 0.1 + Math.random() * 0.08, 0.4 + Math.random() * 0.25, 14, 0.5, Math.random() < 0.5 ? 0xffd23f : 0xff8a1f);
    }
  }

  /** Bocanada de humo gris que sube (detrás del robot que carga). */
  smoke(x: number, y: number, z: number, intensity: number): void {
    if (Math.random() > intensity * this.amount) return;
    const shade = 0x9a9a9a + Math.floor(Math.random() * 3) * 0x101010;
    this.spawn(x + (Math.random() - 0.5) * 0.2, y, z + (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.3, 0.9 + Math.random() * 0.5, (Math.random() - 0.5) * 0.3, 0.1 + Math.random() * 0.08, 0.7 + Math.random() * 0.4, -0.4, 1.5, shade);
  }

  /** Chapuzón: espuma blanca y añil hacia arriba. */
  splash(x: number, y: number, z: number): void {
    const n = Math.round(26 * this.amount);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 0.8 + Math.random() * 1.8;
      this.spawn(x, y, z, Math.cos(a) * sp, 5 + Math.random() * 4, Math.sin(a) * sp, 0.14 + Math.random() * 0.14, 0.9 + Math.random() * 0.4, 12, 0.3, Math.random() < 0.6 ? this.splashColors[0] : this.splashColors[1]);
    }
  }

  /** Puñado de cubitos de dos colores que saltan desde un punto (hojas, astillas, brasas). */
  burst(x: number, y: number, z: number, colors: [number, number], count = 10, up = 3): void {
    const n = Math.round(count * this.amount);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 0.8 + Math.random() * 1.6;
      this.spawn(x + (Math.random() - 0.5) * 0.6, y, z + (Math.random() - 0.5) * 0.6, Math.cos(a) * sp, up + Math.random() * 2, Math.sin(a) * sp, 0.1 + Math.random() * 0.08, 0.6 + Math.random() * 0.4, 9, 1, Math.random() < 0.5 ? colors[0] : colors[1]);
    }
  }

  update(dt: number): void {
    for (let i = 0; i < MAX; i++) {
      const p = this.parts[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        this.hide(i);
        continue;
      }
      const damp = Math.max(0, 1 - p.drag * dt);
      p.vx *= damp;
      p.vz *= damp;
      p.vy = p.vy * damp - p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const k = p.life / p.max;
      const s = p.size * (p.gravity < 0 ? 1.8 - 0.8 * k : k); // el humo crece, lo demás se encoge
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(p.x * 3, p.y * 3, 0);
      this.dummy.scale.setScalar(Math.max(0.001, s));
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  private spawn(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number, gravity: number, drag: number, color: number): void {
    const i = this.next;
    this.next = (this.next + 1) % MAX;
    Object.assign(this.parts[i], { x, y, z, vx, vy, vz, size, life, max: life, gravity, drag });
    this.mesh.setColorAt(i, this.color.set(color));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  private hide(i: number): void {
    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    this.mesh.setMatrixAt(i, this.dummy.matrix);
  }

  private hideAll(): void {
    for (let i = 0; i < MAX; i++) this.hide(i);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
