import * as THREE from 'three';
import { boxMaker, flushWheels, prism, std, type RobotModel } from './kit';

// Titan, versiones B y C (inspiradas en el mini-sumo de Marco, diseño 2): cuerpo mayormente
// BLANCO con frente naranja en ángulo, placa electrónica blanca a la vista, ruedas grandes atrás y
// la cuña más ancha posible: del ancho exacto de las paredes. El frente apunta a +Z.

const W = 0.68;
const C = {
  white: 0xeeeeea,
  frame: 0x9da2aa, // gris claro para separar la placa del cuerpo
  orange: 0xf07a1a,
  pcb: 0xfafafa,
  chip: 0x15171a,
  gold: 0xe5b53a,
  steel: 0x7d8088,
  edge: 0xb9bec7,
  dark: 0x2a2c31,
};

function materials() {
  return {
    white: std(C.white, { roughness: 0.5 }),
    frame: std(C.frame, { roughness: 0.6 }),
    orange: std(C.orange, { emissive: 0xffb15a, emissiveIntensity: 0 }),
    pcb: std(C.pcb, { roughness: 0.6 }),
    chip: std(C.chip, { roughness: 0.5 }),
    gold: std(C.gold, { metalness: 0.7, roughness: 0.3 }),
    steel: std(C.steel, { metalness: 0.55, roughness: 0.35, emissive: 0xffd08a, emissiveIntensity: 0 }),
    edge: std(C.edge, { metalness: 0.6, roughness: 0.3 }),
    dark: std(C.dark, { roughness: 0.9 }),
    led: std(0xff3b3b, { emissive: 0xff3b3b, emissiveIntensity: 1 }),
  };
}

/** Placa blanca con marco gris, chips negros, pines dorados y un led. */
function board(root: THREE.Object3D, m: ReturnType<typeof materials>, y: number, z: number, w: number, d: number): void {
  const box = boxMaker(root);
  box(w + 0.03, 0.012, d + 0.03, m.frame, 0, y, z);
  box(w, 0.02, d, m.pcb, 0, y + 0.014, z);
  box(0.13, 0.03, 0.09, m.chip, -w * 0.22, y + 0.035, z + 0.02);
  box(0.08, 0.03, 0.07, m.chip, w * 0.25, y + 0.035, z - d * 0.25);
  for (let i = 0; i < 5; i++) box(0.014, 0.025, 0.014, m.gold, -w * 0.4 + i * 0.03, y + 0.034, z - d * 0.38);
  const led = box(0.03, 0.03, 0.03, m.led, w * 0.36, y + 0.035, z + d * 0.3);
  led.castShadow = false;
}

/** B: caja blanca baja, frente naranja inclinado y la placa encima, como el original. */
export function buildTitanB(): RobotModel {
  const root = new THREE.Group();
  root.name = 'titan-b';
  const m = materials();
  const box = boxMaker(root);

  box(W, 0.04, 0.72, m.dark, 0, 0.06, 0);
  const body: [number, number][] = [
    [-0.34, 0.08],
    [-0.34, 0.31],
    [-0.3, 0.34],
    [0.02, 0.34],
    [0.17, 0.2],
    [0.17, 0.08],
  ];
  prism(root, body, 0.46, m.white);
  for (const s of [-1, 1]) {
    prism(root, [[-0.03, 0.08], [-0.03, 0.34], [0.02, 0.34], [0.17, 0.2], [0.17, 0.08]], 0.11, m.white, s * (W / 2 - 0.055));
    box(0.012, 0.06, 0.12, m.frame, s * (W / 2 + 0.002), 0.2, 0.06); // ventila
  }
  // Frente naranja inclinado con un emblema dorado.
  prism(root, [[0.02, 0.343], [0.17, 0.203], [0.19, 0.218], [0.04, 0.358]], W - 0.02, m.orange);
  const emblem = box(0.1, 0.1, 0.02, m.gold, 0, 0.29, 0.115);
  emblem.rotation.x = -0.75;
  board(root, m, 0.345, -0.15, 0.4, 0.28);
  // Cuña ancha: el ancho exacto de las paredes.
  prism(root, [[0.13, 0.19], [0.41, 0.03], [0.41, 0.055], [0.15, 0.215]], W, m.steel);
  prism(root, [[0.37, 0.02], [0.43, 0.012], [0.43, 0.03], [0.39, 0.045]], W, m.edge);

  const wheels = flushWheels(root, W / 2, -0.2, 0.16, 0.1, C.orange);
  return finish(root, m, wheels);
}

/** C: una sola rampa blanca desde la placa hasta el piso, con costados naranjas. */
export function buildTitanC(): RobotModel {
  const root = new THREE.Group();
  root.name = 'titan-c';
  const m = materials();
  const box = boxMaker(root);

  box(W, 0.04, 0.72, m.dark, 0, 0.06, 0);
  const ramp: [number, number][] = [
    [-0.34, 0.08],
    [-0.34, 0.3],
    [-0.1, 0.32],
    [0.12, 0.17],
    [0.12, 0.08],
  ];
  prism(root, ramp, 0.46, m.white);
  for (const s of [-1, 1]) {
    // Costados naranjas que siguen la rampa.
    prism(root, [[-0.05, 0.08], [-0.05, 0.285], [0.12, 0.17], [0.12, 0.08]], 0.11, m.orange, s * (W / 2 - 0.055));
  }
  // Tira naranja al pie de la placa y emblema en la rampa.
  prism(root, [[-0.12, 0.31], [-0.06, 0.29], [-0.06, 0.31], [-0.12, 0.33]], 0.46, m.orange);
  const emblem = box(0.09, 0.012, 0.09, m.gold, 0, 0.24, 0.02);
  emblem.rotation.x = 0.6;
  board(root, m, 0.32, -0.22, 0.38, 0.2);
  prism(root, [[0.06, 0.22], [0.41, 0.03], [0.41, 0.055], [0.08, 0.245]], W, m.steel);
  prism(root, [[0.37, 0.02], [0.43, 0.012], [0.43, 0.03], [0.39, 0.045]], W, m.edge);

  const wheels = flushWheels(root, W / 2, -0.21, 0.16, 0.1, C.orange);
  return finish(root, m, wheels);
}

function finish(root: THREE.Group, m: ReturnType<typeof materials>, wheels: THREE.Group[]): RobotModel {
  return {
    root,
    setGlow(v) {
      m.orange.emissiveIntensity = 0.8 * v;
      m.steel.emissiveIntensity = 0.55 * v;
    },
    spinWheels(angle) {
      for (const w of wheels) w.rotation.x = angle;
    },
  };
}
