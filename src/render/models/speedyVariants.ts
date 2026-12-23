import * as THREE from 'three';
import { boxMaker, flushWheels, prism, std, type RobotModel } from './kit';

// Speedy, versiones B y C (inspiradas en el "Qro" de Marco, diseño 1), con formas en rampa.
// Regla de estas versiones: la cuña mide exactamente lo mismo que el ancho de las paredes.
// El frente apunta a +Z.

const W = 0.66; // ancho total (paredes)
const C = {
  black: 0x24262b,
  dark: 0x101114,
  orange: 0xf08a24,
  purple: 0x7a2bd1,
  wedge: 0x8d9199,
  edge: 0x9aa3ba,
};

function materials() {
  return {
    black: std(C.black),
    dark: std(C.dark, { roughness: 0.9 }),
    rim: std(C.orange, { emissive: 0xffe08a, emissiveIntensity: 0 }),
    purple: std(C.purple, { emissive: 0x7a2bd1, emissiveIntensity: 0.25 }),
    wedge: std(C.wedge, { metalness: 0.45, roughness: 0.35, emissive: 0xffe08a, emissiveIntensity: 0 }),
    edge: std(C.edge, { metalness: 0.6, roughness: 0.3 }),
  };
}

/** B: techo que baja hacia el frente y cuña aparte, como el Qro pero sin aristas de caja. */
export function buildSpeedyB(): RobotModel {
  const root = new THREE.Group();
  root.name = 'speedy-b';
  const m = materials();
  const box = boxMaker(root);

  box(W, 0.04, 0.7, m.dark, 0, 0.06, 0.01); // base
  // Cuerpo central con techo inclinado.
  const body: [number, number][] = [
    [-0.34, 0.08],
    [-0.34, 0.34],
    [-0.12, 0.4],
    [0.08, 0.37],
    [0.16, 0.26],
    [0.16, 0.08],
  ];
  prism(root, body, 0.44, m.black);
  // Paredes laterales (al frente de las ruedas) con la misma inclinación.
  for (const s of [-1, 1]) {
    prism(root, [[-0.06, 0.08], [-0.06, 0.39], [0.08, 0.37], [0.16, 0.26], [0.16, 0.08]], 0.11, m.black, s * (W / 2 - 0.055));
    for (const z of [0.02, 0.1]) box(0.012, 0.12, 0.05, m.dark, s * (W / 2 + 0.002), 0.24, z); // ventanas de jaula
  }
  // Orilla naranja siguiendo el techo y tapa negra encima (se ve el marco naranja).
  const top = (lift: number): [number, number][] => [
    [-0.34, 0.34 + lift],
    [-0.12, 0.4 + lift],
    [0.08, 0.37 + lift],
    [0.08, 0.37 + lift + 0.03],
    [-0.12, 0.4 + lift + 0.03],
    [-0.34, 0.34 + lift + 0.03],
  ];
  prism(root, top(0), 0.48, m.rim);
  prism(root, top(0.012), 0.36, m.black);
  // Ventanas moradas en el techo.
  for (const x of [-0.09, 0.09]) {
    const win = box(0.12, 0.02, 0.09, m.purple, x, 0.445, -0.02);
    win.rotation.x = 0.13;
  }
  // Cuña: placa inclinada del ancho exacto de las paredes, con filo claro.
  prism(root, [[0.1, 0.3], [0.4, 0.03], [0.4, 0.055], [0.12, 0.33]], W, m.wedge);
  prism(root, [[0.36, 0.02], [0.42, 0.012], [0.42, 0.03], [0.38, 0.045]], W, m.edge);

  const wheels = flushWheels(root, W / 2, -0.2, 0.15, 0.1);
  return finish(root, m, wheels);
}

/** C: un solo plano inclinado de atrás hacia adelante, como un dardo bajo. */
export function buildSpeedyC(): RobotModel {
  const root = new THREE.Group();
  root.name = 'speedy-c';
  const m = materials();
  const box = boxMaker(root);

  box(W, 0.04, 0.7, m.dark, 0, 0.06, 0.01);
  // Rampa continua.
  const ramp: [number, number][] = [
    [-0.34, 0.08],
    [-0.34, 0.33],
    [-0.2, 0.36],
    [0.1, 0.2],
    [0.1, 0.08],
  ];
  prism(root, ramp, 0.44, m.black);
  for (const s of [-1, 1]) {
    prism(root, [[-0.07, 0.08], [-0.07, 0.29], [0.1, 0.2], [0.1, 0.08]], 0.11, m.black, s * (W / 2 - 0.055));
    // Franja naranja a lo largo del borde de la rampa.
    prism(root, [[-0.34, 0.33], [-0.2, 0.36], [0.1, 0.2], [0.1, 0.225], [-0.2, 0.385], [-0.34, 0.355]], 0.04, m.rim, s * 0.2);
    box(0.012, 0.1, 0.12, m.dark, s * (W / 2 + 0.002), 0.17, 0.0); // ventana de jaula
  }
  // Tapa trasera plana con ventanas moradas.
  box(0.36, 0.02, 0.12, m.black, 0, 0.36, -0.27);
  for (const x of [-0.08, 0.08]) {
    const win = box(0.1, 0.02, 0.08, m.purple, x, 0.33, -0.1);
    win.rotation.x = 0.49;
  }
  // Cuña que sigue la misma pendiente hasta el piso.
  prism(root, [[0.06, 0.24], [0.4, 0.03], [0.4, 0.055], [0.08, 0.265]], W, m.wedge);
  prism(root, [[0.36, 0.02], [0.42, 0.012], [0.42, 0.03], [0.38, 0.045]], W, m.edge);

  const wheels = flushWheels(root, W / 2, -0.22, 0.15, 0.1);
  return finish(root, m, wheels);
}

function finish(root: THREE.Group, m: ReturnType<typeof materials>, wheels: THREE.Group[]): RobotModel {
  return {
    root,
    setGlow(v) {
      m.rim.emissiveIntensity = 0.9 * v;
      m.wedge.emissiveIntensity = 0.5 * v;
    },
    spinWheels(angle) {
      for (const w of wheels) w.rotation.x = angle;
    },
  };
}
