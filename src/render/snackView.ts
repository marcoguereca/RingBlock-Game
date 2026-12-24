import * as THREE from 'three';
import { BoxBatch } from './boxBatch';

// El puesto de snacks en las gradas del estadio: el fondo del reto del día. Carrito con toldo, palomitas,
// bebidas y hot dogs; atrás, gradas con público. Todo de bloques, juntos en pocos dibujos.

const C = {
  floor: 0x6f7590, floorDark: 0x676d87, stair: 0x565d80, stairDark: 0x4a5070, wall: 0x1d2340,
  red: 0xd8432f, cream: 0xf6efe0, wood: 0x9a6432, woodDark: 0x6b4320, steel: 0xc3c8d1, dark: 0x23252b,
  corn: 0xffe27a, cornDark: 0xf2b134, bread: 0xd99a4e, sausage: 0xa23b22, mustard: 0xffd23f, blue: 0x2f8cff, green: 0x3fbf77,
};
const SHIRTS = [0xe8483f, 0x2f8cff, 0xffd23f, 0x3fbf77, 0xf3ecdc, 0xa56be0, 0xf07a1a];
const SKIN = [0xf2c9a0, 0xc98f62, 0x8d5a3b, 0xe0ac7e];

export class SnackView {
  readonly group = new THREE.Group();
  private readonly crowd = new THREE.Group();

  constructor() {
    this.group.name = 'snacks';
    this.group.visible = false;
    const b = new BoxBatch();

    // Piso y la tarima donde se para el robot.
    for (let x = -9; x <= 9; x++) for (let z = -3; z <= 6; z++) b.add(1, 0.2, 1, x, -0.11, z, (x + z) % 2 ? C.floor : C.floorDark);
    this.stand(b);
    this.stands(b);
    this.group.add(b.build(), this.crowd);

    const bulbs = new BoxBatch();
    for (let i = 0; i <= 12; i++) {
      const x = -2.4 + i * 0.4;
      bulbs.add(0.1, 0.13, 0.1, x, 2.95 - 0.22 * Math.sin((i / 12) * Math.PI), -1.25, i % 2 ? 0xfff4c8 : 0xffd23f);
    }
    this.group.add(bulbs.build(false, new THREE.MeshBasicMaterial({ toneMapped: false })));

    const light = new THREE.PointLight(0xffd58a, 9, 7, 1.6);
    light.position.set(0, 2.1, -1.1);
    this.group.add(light);
  }

  /** El carrito: barra, toldo a rayas, letrero, máquina de palomitas, bebidas, hot dogs y quien atiende. */
  private stand(b: BoxBatch): void {
    const z = -2;
    // Barra a rayas con cubierta de madera y ruedas.
    for (let i = 0; i < 10; i++) b.add(0.44, 0.95, 0.9, -1.98 + i * 0.44, 0.6, z, i % 2 ? C.cream : C.red);
    b.add(4.6, 0.14, 1.1, 0, 1.15, z, C.wood);
    b.add(4.5, 0.12, 0.96, 0, 0.14, z, C.woodDark);
    for (const x of [-2.35, 2.35]) {
      b.add(0.16, 0.7, 0.7, x, 0.36, z, C.dark);
      b.add(0.2, 0.26, 0.26, x, 0.36, z, C.steel);
    }
    // Postes y toldo en dos aguas.
    for (const x of [-2.2, 2.2]) b.add(0.14, 2.2, 0.14, x, 2.2, z - 0.35, C.woodDark);
    for (let i = 0; i < 12; i++) {
      const x = -2.29 + i * 0.416;
      const color = i % 2 ? C.cream : C.red;
      b.add(0.416, 0.1, 1.3, x, 3.34, z, color, 0, 0, 0.28);
      b.add(0.416, 0.22, 0.08, x, 3.04, z + 0.66, color);
    }
    // Letrero con dibujo de vaso y palomitas (sin letras: sirve en cualquier idioma).
    b.add(2.0, 0.66, 0.12, 0, 3.85, z, C.wall);
    b.add(2.12, 0.08, 0.14, 0, 4.22, z, C.mustard).add(2.12, 0.08, 0.14, 0, 3.48, z, C.mustard);
    b.add(0.24, 0.34, 0.04, -0.45, 3.81, z + 0.08, C.red).add(0.3, 0.06, 0.05, -0.45, 4.01, z + 0.08, C.cream).add(0.05, 0.2, 0.04, -0.4, 4.1, z + 0.08, C.cream);
    b.add(0.34, 0.22, 0.04, 0.4, 3.75, z + 0.08, C.cream);
    for (const [dx, dy] of [[-0.1, 0], [0.04, 0.05], [0.14, -0.01], [-0.02, 0.12]]) b.add(0.14, 0.14, 0.05, 0.4 + dx, 3.92 + dy, z + 0.09, C.corn);

    // Máquina de palomitas.
    const pop = b.at(-1.45, 1.22, z);
    pop(0.92, 0.14, 0.66, 0, 0.07, 0, C.red);
    for (const x of [-0.42, 0.42]) for (const d of [-0.28, 0.28]) pop(0.07, 0.8, 0.07, x, 0.54, d, C.steel);
    pop(1.0, 0.16, 0.74, 0, 1.02, 0, C.red);
    pop(0.6, 0.12, 0.46, 0, 1.16, 0, C.mustard);
    for (let i = 0; i < 22; i++) {
      const x = ((i * 37) % 11) / 11 - 0.45;
      const d = ((i * 53) % 7) / 16 - 0.2;
      pop(0.15, 0.13, 0.15, x * 0.75, 0.2 + Math.floor(i / 9) * 0.11, d, i % 3 ? C.corn : C.cornDark, i);
    }
    // Vasos con popote.
    for (const [i, color] of [C.blue, C.red, C.green].entries()) {
      const x = 0.95 + i * 0.4;
      b.add(0.24, 0.4, 0.24, x, 1.42, z + 0.2, color);
      b.add(0.28, 0.06, 0.28, x, 1.65, z + 0.2, C.cream);
      b.add(0.05, 0.24, 0.05, x + 0.05, 1.78, z + 0.2, C.cream, 0, -0.2);
    }
    // Hot dogs en su charola.
    b.add(1.0, 0.06, 0.4, 0.1, 1.25, z + 0.28, C.steel);
    for (const x of [-0.18, 0.38]) {
      b.add(0.46, 0.12, 0.22, x, 1.34, z + 0.28, C.bread);
      b.add(0.54, 0.1, 0.1, x, 1.43, z + 0.28, C.sausage);
      b.add(0.36, 0.03, 0.03, x, 1.49, z + 0.28, C.mustard);
    }
    // Quien atiende, con gorro de papel.
    const v = b.at(0.35, 0, z - 0.85);
    v(0.7, 0.8, 0.4, 0, 1.55, 0, C.cream);
    v(0.2, 0.8, 0.42, 0, 1.55, 0, C.red);
    v(0.5, 0.5, 0.45, 0, 2.2, 0, SKIN[0]);
    for (const x of [-0.11, 0.11]) v(0.07, 0.09, 0.02, x, 2.24, 0.23, C.dark);
    v(0.22, 0.05, 0.02, 0, 2.07, 0.23, C.sausage);
    v(0.54, 0.16, 0.48, 0, 2.53, 0, C.cream);
    v(0.56, 0.05, 0.5, 0, 2.5, 0, C.red);

    // Cajas y bote de basura a los lados.
    b.add(0.7, 0.5, 0.6, -3.3, 0.25, -1.7, C.wood, 0.25).add(0.55, 0.4, 0.5, -3.28, 0.7, -1.7, C.woodDark, -0.2);
    b.add(0.6, 0.85, 0.6, 3.3, 0.42, -1.6, C.green).add(0.68, 0.12, 0.68, 3.3, 0.9, -1.6, C.dark);
    // Palomitas tiradas.
    for (const [x, d] of [[-2.7, -0.6], [-2.3, 0.4], [2.5, -0.2], [1.9, 0.9], [-1.6, 1.2]]) b.add(0.1, 0.09, 0.1, x, 0.05, d, C.corn, x);
  }

  /** Gradas con público detrás del puesto. El público va aparte para que se mueva. */
  private stands(b: BoxBatch): void {
    const people = new BoxBatch();
    for (let i = 0; i < 4; i++) {
      const top = 0.5 + i * 0.7;
      const z = -4.4 - i * 0.9;
      b.add(19, top, 0.9, 0, top / 2, z, i % 2 ? C.stairDark : C.stair);
      for (let n = 0, x = -9; x <= 9; x += 0.62, n++) {
        const k = n * 5 + i * 3;
        people.add(0.38, 0.44, 0.3, x, top + 0.22, z, SHIRTS[k % SHIRTS.length]);
        people.add(0.26, 0.26, 0.26, x, top + 0.57, z, SKIN[(k + i) % SKIN.length]);
      }
    }
    b.add(20, 3.4, 0.3, 0, 3.6, -8.1, C.wall);
    // Banderines.
    for (let i = 0; i < 18; i++) b.add(0.34, 0.34, 0.05, -8.5 + i, 4.6 - (i % 2) * 0.12, -7.9, SHIRTS[i % SHIRTS.length], 0, Math.PI / 4);
    this.crowd.add(people.build(false));
  }

  /** `cheer`: el público salta más alto cuando cumples. */
  update(time: number, cheer = false): void {
    this.crowd.position.y = Math.abs(Math.sin(time * (cheer ? 7 : 2.2))) * (cheer ? 0.16 : 0.03);
  }

  /**
   * El puesto y el robot quedan a la izquierda (la tarjeta va a la derecha) o al centro, si la pantalla
   * es vertical. Deja el zoom sin valor para que la pelea lo recalcule.
   */
  applyCamera(camera: THREE.PerspectiveCamera): void {
    const tall = camera.aspect < 1;
    const dist = tall ? 6.6 / Math.max(0.45, camera.aspect) : 11;
    const height = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const x = tall ? 0 : height * camera.aspect * 0.22;
    // La racha va arriba a la izquierda: el puesto se ve en la parte de abajo.
    const y = tall ? 1.6 : 2.5;
    const pitch = THREE.MathUtils.degToRad(14);
    camera.position.set(x, y + dist * Math.sin(pitch), dist * Math.cos(pitch));
    camera.lookAt(x, y, -1);
    camera.userData.zoom = undefined;
  }
}
