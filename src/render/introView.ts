import * as THREE from 'three';
import type { RobotId } from '../data/robots';
import { BoxBatch } from './boxBatch';
import { Effects } from './effects';
import { cameraAt, CUES, END, introTime, LOOP_START, posesAt, STILL_AT, type Cue } from './introTimeline';
import { buildRobotModel, type SideBlades } from './models';

// Dibujo de la animación de bienvenida: nubes en el cielo, los tres robots peleando sobre el ring y
// las explosiones. El mar y el ring son los de siempre. El guion está en introTimeline.ts.

const ROBOTS: RobotId[] = ['speedy', 'titan', 'brick'];
const SCALE = 1.45;
const FLASHES = 4;
const SKY = 0x7db9e8;
const HORIZON = 0xd9ecf5;

interface Flash {
  ball: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>;
  wave: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  age: number;
  size: number;
}

export class IntroView {
  readonly group = new THREE.Group();
  private readonly effects = new Effects();
  private readonly robots: { root: THREE.Group; tilt: THREE.Group; blades: SideBlades }[];
  private readonly flashes: Flash[] = [];
  private readonly light = new THREE.PointLight(0xffa640, 0, 14, 1.4);
  private time = 0;
  private script = 0;
  private shake = 0;
  private still = false;

  constructor(private readonly onCue: (kind: Cue['kind']) => void) {
    this.group.name = 'bienvenida';
    this.group.visible = false;
    this.group.add(this.clouds(), this.effects.mesh, this.light);
    this.robots = ROBOTS.map((id) => {
      const model = buildRobotModel(id);
      const blades = model.addSideBlades();
      const root = new THREE.Group();
      const tilt = new THREE.Group();
      // Gira alrededor de su centro, no del piso.
      tilt.position.y = 0.25;
      model.root.position.y = -0.25;
      tilt.add(model.root);
      root.add(tilt);
      root.scale.setScalar(SCALE);
      this.group.add(root);
      return { root, tilt, blades };
    });
    const ballGeo = new THREE.BoxGeometry(1, 1, 1);
    const waveGeo = new THREE.RingGeometry(0.8, 1, 4, 1);
    waveGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < FLASHES; i++) {
      const additive = () => new THREE.MeshBasicMaterial({ color: 0xffc23a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      const ball = new THREE.Mesh(ballGeo, additive());
      const wave = new THREE.Mesh(waveGeo, new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      ball.visible = wave.visible = false;
      this.group.add(ball, wave);
      this.flashes.push({ ball, wave, age: 1, size: 1 });
    }
  }

  /** Vuelve a empezar desde el cielo. Con "reducir movimiento" se queda en la pose final. */
  start(reducedMotion: boolean): void {
    this.still = reducedMotion;
    this.time = reducedMotion ? STILL_AT : 0;
    this.script = this.time;
    this.shake = 0;
    this.light.intensity = 0;
    this.effects.amount = 1;
    for (const f of this.flashes) {
      f.age = 1;
      f.ball.visible = f.wave.visible = false;
    }
    this.group.visible = true;
    this.pose(this.time, 1);
  }

  stop(): void {
    this.group.visible = false;
  }

  /** Segundos desde que empezó (para saber cuándo mostrar el título). */
  get elapsed(): number {
    return this.time;
  }

  update(dt: number): void {
    if (this.still || dt <= 0) return;
    const prev = this.script;
    this.time += dt;
    this.script = introTime(this.time);
    const wrapped = this.script < prev;
    for (const c of CUES) {
      const due = wrapped ? (c.t > prev && c.t <= END) || (c.t > LOOP_START && c.t <= this.script) : c.t > prev && c.t <= this.script;
      if (due) this.fire(c);
    }
    this.pose(this.script, Math.min(1, dt * 14));
    this.updateFlashes(dt);
    this.shake *= Math.max(0, 1 - dt * 6);
    this.light.intensity *= Math.max(0, 1 - dt * 7);
    this.effects.update(dt);
  }

  /** Cielo, cámara y neblina de la animación (se llama después de ajustar el tamaño). */
  applyCamera(camera: THREE.PerspectiveCamera, scene: THREE.Scene): void {
    const k = cameraAt(this.script);
    // En pantallas angostas se aleja para que quepa el ring.
    const far = Math.max(1, 1.3 / camera.aspect);
    const j = () => (Math.random() - 0.5) * this.shake;
    camera.position.set(k.lx + (k.x - k.lx) * far + j(), k.ly + (k.y - k.ly) * far + j(), k.lz + (k.z - k.lz) * far + j());
    camera.lookAt(k.lx, k.ly, k.lz);
    (scene.background as THREE.Color).set(SKY);
    const fog = scene.fog as THREE.Fog;
    fog.color.set(HORIZON);
    fog.near = 38 * far;
    fog.far = 95 * far;
  }

  private pose(t: number, ease: number): void {
    posesAt(t).forEach((p, i) => {
      const r = this.robots[i];
      r.root.position.set(p.x, p.y, p.z);
      r.root.visible = p.y < 11; // antes de caer no se quedan flotando en el cielo
      r.root.rotation.y = p.yaw;
      r.tilt.rotation.x = p.tumble;
      r.blades.update(p.blades > 0.5, [], ease);
      // Humo mientras toman impulso.
      if (p.blades > 0.5 && p.y < 0.1 && ((t > 4.0 && t < 4.5) || (t > 5.4 && t < 5.9 && i === 2) || (t > 8.3 && t < 8.6)))
        this.effects.smoke(p.x - Math.sin(p.yaw) * 0.6, 0.2, p.z - Math.cos(p.yaw) * 0.6, 0.8);
    });
  }

  private fire(c: Cue): void {
    this.onCue(c.kind);
    if (c.kind === 'land') this.effects.burst(c.x, 0.15, c.z, [0xfff6e0, 0xd8c7a0], 18, 2);
    else if (c.kind === 'dash') this.effects.burst(c.x, 0.2, c.z, [0xffffff, 0xd8c7a0], 8, 2);
    else if (c.kind === 'splash') {
      for (let i = 0; i < 3; i++) this.effects.splash(c.x + (i - 1) * 0.5, -0.4, c.z);
    } else this.explode(c.x, c.z, c.kind === 'big' ? 2 : 1);
  }

  private explode(x: number, z: number, size: number): void {
    this.effects.sparks(x, 0.6, z, 2.4 * size);
    this.effects.burst(x, 0.5, z, [0xff6a14, 0xffd23f], 30 * size, 3 + 2 * size);
    this.effects.burst(x, 0.7, z, [0xfff6d0, 0xd3262e], 18 * size, 4 + 2 * size);
    for (let i = 0; i < 6 * size; i++) this.effects.smoke(x + (Math.random() - 0.5) * size, 0.4 + Math.random() * 0.6, z + (Math.random() - 0.5) * size, 1);
    const free = this.flashes.reduce((a, b) => (b.age > a.age ? b : a));
    free.age = 0;
    free.size = size;
    free.ball.position.set(x, 0.6, z);
    free.wave.position.set(x, 0.05, z);
    this.light.position.set(x, 1.4, z);
    this.light.intensity = 30 * size;
    this.shake = 0.28 * size;
  }

  private updateFlashes(dt: number): void {
    for (const f of this.flashes) {
      f.age = Math.min(1, f.age + dt / 0.55);
      const on = f.age < 1;
      f.ball.visible = f.wave.visible = on;
      if (!on) continue;
      f.ball.scale.setScalar((0.35 + 1.2 * Math.sqrt(f.age)) * f.size);
      f.ball.rotation.set(f.age * 2, f.age * 3, 0);
      f.ball.material.opacity = 0.75 * (1 - f.age) ** 2;
      f.wave.scale.setScalar((0.5 + 2.6 * f.age) * f.size);
      f.wave.material.opacity = 0.7 * (1 - f.age) ** 2;
    }
  }

  /** Nubes de bloques a la altura donde empieza la cámara. */
  private clouds(): THREE.InstancedMesh {
    const b = new BoxBatch();
    const spots: [number, number, number, number][] = [
      // x, y, z, tamaño
      [-10, 33, 4, 1.3], [9, 29, 6, 1.1], [1, 36, -8, 1.6], [-7, 26, -6, 1], [14, 34, -10, 1.7],
      [-16, 30, -12, 1.5], [6, 24, 10, 0.8], [-5, 22, 14, 0.7], [11, 19, 0, 0.9], [-12, 18, 6, 0.8], [0, 27, -20, 2],
    ];
    for (const [x, y, z, s] of spots) {
      const at = b.at(x, y, z, (x % 3) * 0.2, s);
      at(5, 1, 2.4, 0, 0, 0, 0xffffff);
      at(3, 1, 2, -0.6, 0.9, 0, 0xffffff);
      at(1.6, 0.8, 1.6, 1.2, 0.8, 0.2, 0xf2f8ff);
      at(2.2, 0.7, 1.8, 2.8, -0.1, 0.3, 0xe6f1fc);
      at(2, 0.7, 1.6, -2.9, -0.1, -0.2, 0xe6f1fc);
    }
    return b.build(false, new THREE.MeshBasicMaterial({ toneMapped: false }));
  }
}
