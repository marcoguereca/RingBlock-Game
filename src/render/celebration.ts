import * as THREE from 'three';
import { BoxBatch } from './boxBatch';
import { blockFlame } from './refereeView';

// El festejo de la racha: fondo azul, rayos que giran, la llama que entra rebotando, tres explosiones
// de cubitos que caen como confeti y destellos. Vive muy arriba, fuera de la vista normal del ring.

/** Altura a la que vive el festejo. */
const Y = 40;
const COLORS = [0xffd23f, 0xff8a1e, 0xe8432a, 0x3fbf77, 0xffffff, 0xff6fb5];
/** Las tres explosiones: segundo en que truenan y lugar. */
const BURSTS = [
  { at: 0.35, x: -2, y: 1.1 },
  { at: 0.75, x: 1.9, y: 1.7 },
  { at: 1.15, x: 0.2, y: 2.4 },
];
const PER_BURST = 60;
const SPARKS: [number, number][] = [[-1.7, 2], [1.6, 2.4], [-2.2, 0.2], [2.2, 0.7], [-0.9, 2.9], [1, -0.4], [-1.4, -0.6]];
const GRAVITY = 2.6;

/** Un número fijo entre 0 y 1 para cada `n`, para que el confeti salga igual cada vez. */
const noise = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Entra, se pasa un poco y se acomoda. */
const pop = (k: number) => (k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2);

export class Celebration {
  readonly group = new THREE.Group();
  private readonly flame = blockFlame('happy');
  private readonly rays: THREE.Group;
  private readonly confetti: THREE.InstancedMesh;
  private readonly sparks: THREE.Object3D[] = [];
  private readonly dummy = new THREE.Object3D();

  constructor() {
    this.group.name = 'celebration';
    this.group.visible = false;
    this.group.position.y = Y;

    const flat = (color: number) => new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), flat(0x1f3f8f));
    back.position.z = -5;

    this.rays = new THREE.Group();
    const rayMaterial = flat(0x2f58b8);
    for (let i = 0; i < 12; i++) this.rays.add(new THREE.Mesh(new THREE.CircleGeometry(40, 1, (i * Math.PI) / 6, Math.PI / 14), rayMaterial));
    this.rays.position.set(0, 0.9, -4.9);

    this.flame.castShadow = false;

    this.confetti = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), flat(0xffffff), BURSTS.length * PER_BURST);
    this.confetti.frustumCulled = false;
    const color = new THREE.Color();
    for (let i = 0; i < this.confetti.count; i++) this.confetti.setColorAt(i, color.set(COLORS[i % COLORS.length]));

    for (const [x, y] of SPARKS) {
      const b = new BoxBatch();
      // Cuatro puntas: dos barras cruzadas y un centro.
      b.add(0.07, 0.42, 0.07, 0, 0, 0, 0xffffff).add(0.42, 0.07, 0.07, 0, 0, 0, 0xffffff).add(0.15, 0.15, 0.09, 0, 0, 0, 0xfff1a8, 0, Math.PI / 4);
      const spark = b.build(false, flat(0xffffff));
      spark.position.set(x, y, 0.4);
      this.sparks.push(spark);
    }

    this.group.add(back, this.rays, this.confetti, this.flame, ...this.sparks);
  }

  /** `t`: segundos desde que empezó. Con «reducir movimiento» (`calm`) todo se ve quieto. */
  update(t: number, calm: boolean): void {
    const time = calm ? 3 : t;
    this.rays.rotation.z = calm ? 0 : time * 0.22;

    const enter = Math.min(1, time / 0.9);
    const beat = calm ? 0 : Math.abs(Math.sin(time * 4.2));
    const size = 1.6 * pop(enter);
    this.flame.scale.set(size * (1 + beat * 0.05), size * (1 + beat * 0.1), size);
    this.flame.position.y = (calm || enter < 1 ? 0 : beat * 0.22);
    // Entra dando dos vueltas y después se mece, siempre dando la cara.
    this.flame.rotation.y = calm ? 0 : enter < 1 ? (1 - enter) ** 2 * Math.PI * 4 : Math.sin((time - 0.9) * 2) * 0.55;

    this.sparks.forEach((spark, i) => {
      const twinkle = calm ? 0.8 : Math.max(0, Math.sin(time * 3.4 + i * 1.9));
      spark.scale.setScalar(Math.max(0.001, twinkle * (time > 0.5 ? 1 : 0)));
      spark.rotation.z = calm ? 0 : time * 0.8 + i;
    });

    for (let i = 0; i < this.confetti.count; i++) this.placeConfetti(i, time, calm);
    this.confetti.instanceMatrix.needsUpdate = true;
  }

  private placeConfetti(i: number, time: number, calm: boolean): void {
    const burst = BURSTS[Math.floor(i / PER_BURST)];
    const age = time - burst.at;
    const d = this.dummy;
    const size = 0.07 + noise(i + 3) * 0.07;
    if (calm) {
      // Quieto: confeti repartido alrededor de la llama.
      d.position.set((noise(i) - 0.5) * 8, noise(i + 1) * 4.6 - 1.2, (noise(i + 2) - 0.5) * 1.5 - 1);
      d.rotation.set(noise(i + 4) * 3, noise(i + 5) * 3, noise(i + 6) * 3);
    } else {
      const angle = noise(i) * Math.PI * 2;
      const speed = 1.4 + noise(i + 1) * 3.2;
      // El aire frena la explosión pronto; después cada cubito cae despacio y vuelve a salir arriba.
      const out = (1 - Math.exp(-2.6 * Math.max(0, age))) / 2.6;
      const fall = GRAVITY * 0.32 * Math.max(0, age - 0.3);
      let y = burst.y + Math.sin(angle) * speed * out - fall;
      y = ((((y + 2) % 7) + 7) % 7) - 2;
      d.position.set(
        burst.x + Math.cos(angle) * speed * out + Math.sin(age * 2 + i) * 0.12,
        y,
        (noise(i + 2) - 0.5) * 3 * out - 0.6,
      );
      d.rotation.set(age * (2 + noise(i + 4) * 4), age * (1 + noise(i + 5) * 3), i);
    }
    d.scale.set(size, size * (i % 3 ? 1 : 0.45), size);
    if (!calm && age < 0) d.scale.setScalar(0);
    d.updateMatrix();
    this.confetti.setMatrixAt(i, d.matrix);
  }

  /** Acostado: la llama a la izquierda y el texto a la derecha. Parado: la llama arriba. */
  applyCamera(camera: THREE.PerspectiveCamera): void {
    const tall = camera.aspect < 1;
    const height = tall ? Math.max(8.4, 4.6 / Math.max(0.4, camera.aspect)) : Math.max(5.2, 8 / camera.aspect);
    const dist = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const x = tall ? 0 : height * camera.aspect * 0.23;
    const y = Y + (tall ? 1.25 - height * 0.22 : 1.25);
    camera.position.set(x, y, dist);
    camera.lookAt(x, y, 0);
    camera.userData.zoom = undefined;
  }
}
