import * as THREE from 'three';
import { addWheels, boxMaker, frustum, prism, std, type RobotModel } from './kit';

// Brick, versiones B y C (inspiradas en el mini-sumo negro con franjas rojas de Marco, diseño 3).
// Más chico y bajo que la versión A, con biseles en vez de aristas de caja.
// La cuña mide exactamente lo mismo que el ancho del cuerpo. El frente apunta a +Z.

const W = 0.6;
const C = {
  black: 0x1d1e22,
  dark: 0x0e0f11,
  red: 0xd3262e,
  steel: 0x8f949c,
  edge: 0xb7bcc6,
};

function materials() {
  return {
    black: std(C.black, { roughness: 0.55 }),
    dark: std(C.dark, { roughness: 0.9 }),
    red: std(C.red, { emissive: 0xff6a3d, emissiveIntensity: 0 }),
    steel: std(C.steel, { metalness: 0.55, roughness: 0.35, emissive: 0xffd08a, emissiveIntensity: 0 }),
    edge: std(C.edge, { metalness: 0.6, roughness: 0.3 }),
  };
}

/** Engranes y cremallera roja al frente. */
function gearRack(root: THREE.Object3D, m: ReturnType<typeof materials>, z: number, y: number): void {
  const box = boxMaker(root);
  box(0.36, 0.05, 0.04, m.red, 0, y, z);
  for (let i = -2; i <= 2; i++) box(0.03, 0.025, 0.04, m.red, i * 0.065, y + 0.035, z);
  for (const x of [-0.12, 0.12]) {
    const gear = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 8), m.dark);
    gear.rotation.x = Math.PI / 2;
    gear.position.set(x, y + 0.08, z + 0.005);
    gear.castShadow = true;
    root.add(gear);
  }
}

/** Cuña baja de dos puntas, del ancho del cuerpo. */
function twoPointWedge(root: THREE.Object3D, m: ReturnType<typeof materials>, fromZ: number, fromY: number): void {
  prism(root, [[fromZ, fromY], [0.38, 0.03], [0.38, 0.05], [fromZ + 0.02, fromY + 0.025]], W, m.steel);
  for (const x of [-0.19, 0.19]) prism(root, [[0.36, 0.02], [0.43, 0.012], [0.43, 0.028], [0.38, 0.04]], 0.18, m.edge, x);
}

/** B: caja baja con los cantos de arriba biselados y franjas rojas que bajan por el frente. */
export function buildBrickB(): RobotModel {
  const root = new THREE.Group();
  root.name = 'brick-b';
  const m = materials();
  const box = boxMaker(root);

  box(W, 0.04, 0.66, m.dark, 0, 0.06, -0.03);
  // Parte de abajo a todo lo ancho; arriba, una tapa más angosta con los cantos biselados.
  prism(root, [[-0.32, 0.08], [-0.32, 0.27], [0.17, 0.27], [0.18, 0.26], [0.18, 0.08]], W, m.black);
  prism(root, [[-0.32, 0.27], [-0.32, 0.28], [-0.25, 0.35], [0.08, 0.35], [0.17, 0.27]], W - 0.12, m.black);
  for (const s of [-1, 1]) {
    const bevel = box(0.1, 0.02, 0.4, m.black, s * 0.268, 0.305, -0.11);
    bevel.rotation.z = -s * 0.93;
  }
  // Dos franjas rojas: techo y bisel del frente.
  for (const x of [-0.11, 0.11]) {
    prism(root, [[-0.25, 0.352], [0.08, 0.352], [0.18, 0.262], [0.18, 0.276], [0.08, 0.364], [-0.25, 0.364]], 0.07, m.red, x);
    box(0.07, 0.17, 0.012, m.red, x, 0.17, 0.186);
  }
  for (const s of [-1, 1]) box(0.012, 0.05, 0.34, m.red, s * (W / 2 + 0.002), 0.2, -0.08);
  gearRack(root, m, 0.2, 0.1);
  twoPointWedge(root, m, 0.17, 0.15);

  // Ruedas escondidas debajo, como en el original (se ven un poco por los lados).
  const wheels = addWheels(root, { x: 0.25, z: -0.2, radius: 0.1, width: 0.08 });
  return finish(root, m, wheels);
}

/** C: pirámide truncada (todas las paredes inclinadas), muy compacta. */
export function buildBrickC(): RobotModel {
  const root = new THREE.Group();
  root.name = 'brick-c';
  const m = materials();
  const box = boxMaker(root);

  box(W, 0.04, 0.6, m.dark, 0, 0.06, -0.04);
  const H = 0.27;
  frustum(root, W, 0.42, H, m.black, 0, 0.08 + H / 2, -0.04);
  box(0.42, 0.012, 0.42, m.black, 0, 0.08 + H + 0.006, -0.04);
  // Franjas rojas en la tapa que bajan por la pared del frente.
  const slope = Math.atan((W - 0.42) / 2 / H);
  for (const x of [-0.1, 0.1]) {
    box(0.07, 0.012, 0.42, m.red, x, 0.08 + H + 0.013, -0.04);
    const down = box(0.07, H + 0.02, 0.012, m.red, x, 0.08 + H / 2, -0.04 + (W + 0.42) / 4 + 0.006);
    down.rotation.x = -slope;
  }
  gearRack(root, m, 0.27, 0.09);
  twoPointWedge(root, m, 0.22, 0.13);

  const wheels = addWheels(root, { x: 0.19, z: -0.2, radius: 0.1, width: 0.08 });
  return finish(root, m, wheels);
}

function finish(root: THREE.Group, m: ReturnType<typeof materials>, wheels: THREE.Group[]): RobotModel {
  return {
    root,
    setGlow(v) {
      m.red.emissiveIntensity = 0.9 * v;
      m.steel.emissiveIntensity = 0.5 * v;
    },
    spinWheels(angle) {
      for (const w of wheels) w.rotation.x = angle;
    },
  };
}
