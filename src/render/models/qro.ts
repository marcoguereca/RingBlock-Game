import * as THREE from 'three';
import { addWheels, boxMaker, std, type RobotModel } from './kit';

export type { RobotModel } from './kit';

// Speedy: modelo de bloques inspirado en el mini-sumo "Qro" de Marco (diseño 1): chasis negro tipo jaula,
// orilla naranja arriba, ventanas moradas, cuña gris al frente y ruedas grandes atrás.
// Versión base, SIN cuchillas laterales. El frente del robot apunta a +Z.

const C = {
  black: 0x24262b,
  dark: 0x101114,
  orange: 0xf08a24,
  purple: 0x7a2bd1,
  wedge: 0x77726c,
  edge: 0x9aa3ba,
  hub: 0xd0d2d6,
  tire: 0x131416,
};

export function buildQro(): RobotModel {
  const root = new THREE.Group();
  root.name = 'qro';
  const black = std(C.black);
  const dark = std(C.dark, { roughness: 0.9 });
  const rim = std(C.orange, { emissive: 0xffe08a, emissiveIntensity: 0 });
  const purple = std(C.purple, { emissive: 0x7a2bd1, emissiveIntensity: 0.25 });
  const wedge = std(C.wedge, { metalness: 0.45, roughness: 0.35, emissive: 0xffe08a, emissiveIntensity: 0 });
  const edge = std(C.edge, { metalness: 0.6, roughness: 0.3 });

  const box = boxMaker(root);

  // Chasis y cuerpo.
  box(0.66, 0.06, 0.78, dark, 0, 0.08, 0);
  box(0.62, 0.34, 0.52, black, 0, 0.28, -0.08);
  // Orilla naranja con tapa negra encima (deja ver el marco naranja).
  box(0.64, 0.04, 0.54, rim, 0, 0.465, -0.08);
  box(0.5, 0.045, 0.4, black, 0, 0.47, -0.08);
  // Ventanas moradas en la tapa.
  for (const x of [-0.12, 0.12]) box(0.17, 0.05, 0.09, purple, x, 0.476, 0.05);
  // Ventanas abiertas a los lados (aspecto de jaula) y franja naranja.
  for (const s of [-1, 1]) {
    for (const z of [-0.02, -0.22]) box(0.02, 0.14, 0.15, dark, s * 0.315, 0.35, z);
    box(0.012, 0.025, 0.42, rim, s * 0.317, 0.19, -0.06);
  }
  // Sensores al frente.
  for (const x of [-0.13, 0.13]) box(0.06, 0.05, 0.02, dark, x, 0.3, 0.185);

  // Cuña frontal inclinada con filo claro y soportes laterales.
  const plate = box(0.74, 0.03, 0.34, wedge, 0, 0.13, 0.31);
  plate.rotation.x = 0.42;
  box(0.74, 0.016, 0.07, edge, 0, 0.03, 0.47);
  for (const s of [-1, 1]) box(0.03, 0.14, 0.2, black, s * 0.36, 0.1, 0.28);

  // Ruedas grandes atrás.
  const wheels = addWheels(root, { x: 0.37, z: -0.22, radius: 0.16, width: 0.09, hub: C.hub, tire: C.tire });

  return {
    root,
    setGlow(v) {
      rim.emissiveIntensity = 0.9 * v;
      wedge.emissiveIntensity = 0.5 * v;
    },
    spinWheels(angle) {
      for (const w of wheels) w.rotation.x = angle;
    },
  };
}
