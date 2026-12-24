import * as THREE from 'three';
import type { PaintId } from '../data/paints';
import type { Build } from '../data/parts';
import { BoxBatch } from './boxBatch';
import { Celebration } from './celebration';
import { disposeObject3D } from './dispose';
import { buildLook } from './models';

// El referee: su puesto en el estadio y, por dentro, el ring de minisumo (negro con borde blanco)
// donde están tu robot y el rival del día. Todo de bloques, juntos en pocos dibujos.

const C = {
  ink: 0x1d2330, dark: 0x2b2e36, steel: 0xb9bec7, wood: 0x9a6432, red: 0xd8432f, green: 0x3fbf77,
  cream: 0xf6efe0, navy: 0x27305a, wall: 0x2b3a78, floor: 0x8b8f9c, floorDark: 0x838794, ring: 0x1b1d24,
  skin: 0xc98f62, shikiri: 0xb5754a,
};

export interface Fighter {
  build: Build;
  paint: PaintId;
}

/** El referee, con playera a rayas y una bandera en cada mano. */
function referee(b: BoxBatch, x: number, y: number, z: number): void {
  const v = b.at(x, y, z);
  for (const dx of [-0.18, 0.18]) v(0.3, 0.6, 0.3, dx, 0.3, 0, C.dark);
  v(0.76, 0.85, 0.42, 0, 1.03, 0, C.cream);
  for (const dx of [-0.22, 0, 0.22]) v(0.09, 0.85, 0.44, dx, 1.03, 0, C.ink);
  v(0.52, 0.52, 0.46, 0, 1.72, 0, C.skin);
  for (const dx of [-0.12, 0.12]) v(0.07, 0.09, 0.02, dx, 1.76, 0.24, C.dark);
  v(0.56, 0.14, 0.5, 0, 2.04, 0, C.dark);
  for (const [dx, flag] of [[-0.62, C.red], [0.62, C.green]] as const) {
    v(0.2, 0.5, 0.2, dx * 0.82, 1.32, 0.05, C.cream);
    v(0.07, 0.9, 0.07, dx, 1.8, 0.1, C.steel);
    v(0.46, 0.32, 0.05, dx + Math.sign(dx) * 0.22, 2.08, 0.1, flag);
  }
}

/** Puntos del tablero, en cubitos. */
const DIGITS: Record<string, string[]> = {
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '0': ['###', '#.#', '#.#', '#.#', '###'],
};

/**
 * El puesto en el estadio, sin techo para que se vea el referee: tarima, mesa a rayas y, atrás, el
 * tablero de puntos. Mira un poco al centro.
 */
export function refereeBooth(): THREE.Object3D {
  const b = new BoxBatch();
  const v = b.at(0, 0, 0, 0.4);
  v(2.8, 0.12, 2.1, 0, 0.06, 0, C.ink);
  // Tablero de puntos.
  for (const x of [-1.15, 1.15]) v(0.14, 1.1, 0.14, x, 0.6, -0.88, C.steel);
  v(2.6, 0.95, 0.12, 0, 1.45, -0.88, C.navy);
  for (const y of [0.95, 1.95]) v(2.72, 0.1, 0.16, 0, y, -0.88, C.cream);
  for (const [digit, x, color] of [['1', -0.82, C.red], ['0', 0.82, C.green]] as const) {
    DIGITS[digit].forEach((row, r) =>
      [...row].forEach((cell, c) => {
        if (cell === '#') v(0.13, 0.13, 0.04, x + (c - 1) * 0.14, 1.73 - r * 0.14, -0.8, color);
      }),
    );
  }
  // La mesa, al frente.
  v(2.0, 0.72, 0.55, 0, 0.48, 0.55, C.cream);
  for (let i = 0; i < 6; i++) v(0.18, 0.72, 0.04, -0.75 + i * 0.3, 0.48, 0.84, C.ink);
  v(2.2, 0.1, 0.68, 0, 0.89, 0.55, C.wood);
  referee(b, 0.02, 0.1, -0.1);
  return b.build();
}

/** La llama de la racha en bloques: feliz (cumplida) o azul y triste (todavía no). Va aparte para animarla. */
export function blockFlame(mood: 'happy' | 'sad' = 'happy'): THREE.Mesh {
  const sad = mood === 'sad';
  const b = new BoxBatch();
  const v = b.at(0, 0, 0, 0, 0.15);
  // Cada renglón: [ancho, cuánto se recorre]. La punta de la triste cae hacia un lado.
  const layer = (rows: [number, number][], color: number, depth: number, dz: number) =>
    rows.forEach(([w, off], i) => v(w, 1.02, depth, off, i + 0.5, dz, color));
  layer(
    sad
      ? [[5, 0], [7, 0], [8, 0], [8, 0], [7, -0.2], [5.5, -0.4], [4, -0.9], [3, -1.6], [2, -2.3], [1.2, -3]]
      : [[5, 0], [7, 0], [8, 0], [8, 0], [7, 0.3], [5.5, 0.2], [4, -0.3], [3, -0.5], [2, -0.2], [1, 0.2]],
    sad ? 0x54648a : 0xe8432a, 3.4, 0,
  );
  layer(
    sad
      ? [[4, 0], [5.6, 0], [6, 0], [5.6, -0.1], [4.4, -0.2], [3, -0.4], [1.8, -0.8], [1, -1.4]]
      : [[4, 0], [5.6, 0], [6, 0], [5.6, 0.1], [4.4, 0.2], [3, 0], [1.8, -0.3], [1, -0.3]],
    sad ? 0x7b8cb4 : 0xff8a1e, 1.2, 2,
  );
  layer(
    sad ? [[3, 0], [4.2, 0], [4.2, 0], [3.4, 0], [2, -0.1], [1, -0.4]] : [[3, 0], [4.2, 0], [4.2, 0], [3.4, 0], [2, 0.1], [1, 0]],
    sad ? 0x93a2c2 : 0xffd23f, 0.9, 2.8,
  );
  const face = sad ? 0x1d2338 : 0x2a1a14;
  for (const x of [-1, 1]) v(0.7, sad ? 0.6 : 1.1, 0.4, x, sad ? 2.3 : 2.4, 3.4, face);
  if (sad) {
    v(1, 0.4, 0.4, 0, 1.3, 3.4, face);
    for (const x of [-0.7, 0.7]) v(0.45, 0.4, 0.4, x, 0.95, 3.4, face);
    v(0.45, 0.8, 0.3, -1.55, 1.55, 3.5, 0x4fc3f7); // lágrima
  } else {
    // Sonrisa: la línea de abajo y las dos comisuras hacia arriba.
    v(1.4, 0.45, 0.4, 0, 0.95, 3.4, face);
    for (const x of [-0.92, 0.92]) v(0.45, 0.45, 0.4, x, 1.35, 3.4, face);
  }
  return b.build(false, new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: sad ? 0x0c1430 : 0x401800 }));
}

export class RefereeView {
  readonly group = new THREE.Group();
  private mine: THREE.Object3D | null = null;
  private rivals: THREE.Object3D[] = [];
  private key = '';
  private readonly party = new Celebration();
  private partySince: number | null = null;
  private partying = false;

  constructor() {
    this.group.name = 'referee';
    this.group.visible = false;
    const b = new BoxBatch();
    for (let x = -12; x <= 12; x++) for (let z = -4; z <= 6; z++) b.add(1, 0.2, 1, x, -0.5, z, (x + z) % 2 ? C.floor : C.floorDark);
    // Pared del fondo con una franja de banderín a rayas.
    b.add(30, 9, 0.3, 0, 3.8, -4.2, C.wall);
    for (let i = -28; i <= 28; i++) b.add(0.55, 1.1, 0.06, i * 0.55, 4.6, -4.0, i % 2 ? C.ink : C.cream);
    // El ring: borde blanco, centro negro y las dos líneas de salida.
    for (const [w, y, color] of [[5.6, -0.3, C.cream], [5.0, -0.27, C.ring]] as const) {
      b.add(w, 0.2, w * 0.6, 0, y, 0, color);
      b.add(w * 0.6, 0.2, w, 0, y - 0.004, 0, color);
    }
    for (const x of [-0.55, 0.55]) b.add(0.12, 0.02, 0.9, x, -0.16, 0.2, C.shikiri);
    referee(b, 0, -0.35, -2.7);
    this.group.add(b.build(), this.party.group);
  }

  /** Pone tu robot a la izquierda y el rival (o los dos del Battle Royale) a la derecha. */
  setFighters(mine: Fighter, rivals: Fighter[]): void {
    const key = JSON.stringify([mine, rivals]);
    if (key === this.key) return;
    this.key = key;
    for (const old of [this.mine, ...this.rivals]) {
      if (!old) continue;
      this.group.remove(old);
      disposeObject3D(old);
    }
    this.mine = this.place(mine, -1.55, 0.35, 1.05);
    const spots: [number, number][] = rivals.length > 1 ? [[0.95, -1], [2.05, 0.85]] : [[1.55, 0.35]];
    this.rivals = rivals.map((rival, i) => this.place(rival, spots[i][0], spots[i][1], -1.05));
  }

  private place({ build, paint }: Fighter, x: number, z: number, turn: number): THREE.Object3D {
    const model = buildLook(build, paint);
    if (build.laterales) model.addSideBlades();
    model.root.position.set(x, -0.17, z);
    model.root.rotation.y = turn;
    model.root.scale.setScalar(1.05);
    this.group.add(model.root);
    return model.root;
  }

  /** El festejo de la racha sustituye al ring (está muy arriba, fuera de la vista normal). */
  setParty(on: boolean): void {
    if (on === this.partying) return;
    this.partying = on;
    this.party.group.visible = on;
    this.partySince = null;
  }

  /** `calm`: «reducir movimiento». */
  update(time: number, calm: boolean): void {
    if (this.partying) {
      this.partySince ??= time;
      this.party.update(time - this.partySince, calm);
    }
    [this.mine, ...this.rivals].forEach((robot, i) => {
      if (robot) robot.position.y = -0.17 + (calm ? 0 : Math.abs(Math.sin(time * 3 + i * 1.6)) * 0.04);
    });
  }

  /** ¿El toque cayó sobre tu robot? Con margen, para atinarle con el dedo. */
  hitsMine(ndc: THREE.Vector2, camera: THREE.PerspectiveCamera): boolean {
    if (!this.mine) return false;
    const p = this.mine.position.clone().setY(0.3).project(camera);
    return Math.hypot((p.x - ndc.x) * camera.aspect, p.y - ndc.y) < 0.4;
  }

  /**
   * El ring queda a la izquierda (la tarjeta va a la derecha) o al centro y arriba, si la pantalla es
   * vertical. Deja el zoom sin valor para que la pelea lo recalcule.
   */
  applyCamera(camera: THREE.PerspectiveCamera): void {
    if (this.partying) {
      this.party.applyCamera(camera);
      return;
    }
    const tall = camera.aspect < 1;
    // Alto de escena que se ve: lo que se ajustó en la maqueta, o lo que haga falta para que quepa el ring.
    const height = tall ? 6.6 / Math.max(0.45, camera.aspect) : Math.max(6.3, 11.5 / camera.aspect);
    const dist = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const x = tall ? 0 : height * camera.aspect * 0.2;
    const y = tall ? -1 : 0.75;
    const pitch = THREE.MathUtils.degToRad(17);
    camera.position.set(x, y + dist * Math.sin(pitch), dist * Math.cos(pitch) - 0.6);
    camera.lookAt(x, y, -0.6);
    camera.userData.zoom = undefined;
  }
}
