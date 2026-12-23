import * as THREE from 'three';
import { addWheels, boxMaker, std, type RobotModel } from './kit';

// Titan: inspirado en el mini-sumo naranja y gris de Marco (diseño 2).
// Cuerpo gris, frente naranja en ángulo con un emblema, placa electrónica a la vista arriba,
// ruedas grandes atrás y la cuña más ancha de los tres. Sin cuchillas laterales.
// El frente apunta a +Z.

const C = {
  gray: 0x8b9097,
  grayDark: 0x5d6168,
  orange: 0xf07a1a,
  pcb: 0x1f7a46,
  chip: 0x15171a,
  gold: 0xe5b53a,
  steel: 0x7d8088,
  edge: 0xb9bec7,
};

export function buildTitan(): RobotModel {
  const root = new THREE.Group();
  root.name = 'titan';
  const box = boxMaker(root);
  const gray = std(C.gray, { metalness: 0.35, roughness: 0.45 });
  const grayDark = std(C.grayDark, { roughness: 0.7 });
  const orange = std(C.orange, { emissive: 0xffb15a, emissiveIntensity: 0 });
  const pcb = std(C.pcb, { roughness: 0.7 });
  const chip = std(C.chip, { roughness: 0.5 });
  const gold = std(C.gold, { metalness: 0.7, roughness: 0.3 });
  const steel = std(C.steel, { metalness: 0.55, roughness: 0.35, emissive: 0xffd08a, emissiveIntensity: 0 });
  const edge = std(C.edge, { metalness: 0.6, roughness: 0.3 });

  // Base y cuerpo gris.
  box(0.7, 0.06, 0.8, grayDark, 0, 0.07, 0);
  box(0.6, 0.3, 0.46, gray, 0, 0.25, -0.12);
  // Paredes laterales un poco más altas, con ventilas.
  for (const s of [-1, 1]) {
    box(0.04, 0.34, 0.5, gray, s * 0.31, 0.27, -0.1);
    for (const z of [-0.02, -0.12, -0.22]) box(0.012, 0.16, 0.05, grayDark, s * 0.332, 0.28, z);
  }

  // Frente naranja en ángulo, con un emblema dorado.
  const front = box(0.6, 0.34, 0.04, orange, 0, 0.26, 0.15);
  front.rotation.x = -0.5;
  const emblem = box(0.12, 0.12, 0.02, gold, 0, 0.29, 0.17);
  emblem.rotation.x = -0.5;
  box(0.6, 0.05, 0.12, orange, 0, 0.42, 0.06); // ceja superior

  // Placa electrónica verde a la vista, con chips, pines y un led.
  box(0.5, 0.025, 0.36, pcb, 0, 0.415, -0.15);
  box(0.14, 0.03, 0.1, chip, -0.1, 0.44, -0.12);
  box(0.08, 0.03, 0.08, chip, 0.12, 0.44, -0.2);
  for (let i = 0; i < 5; i++) box(0.015, 0.03, 0.015, gold, -0.2 + i * 0.03, 0.44, -0.28);
  const led = box(0.03, 0.03, 0.03, std(0xff3b3b, { emissive: 0xff3b3b, emissiveIntensity: 1 }), 0.18, 0.44, -0.06);
  led.castShadow = false;

  // Cuña muy ancha (su pala grande).
  const plate = box(0.86, 0.035, 0.3, steel, 0, 0.11, 0.34);
  plate.rotation.x = 0.4;
  box(0.86, 0.018, 0.07, edge, 0, 0.03, 0.49);
  for (const s of [-1, 1]) box(0.03, 0.12, 0.2, grayDark, s * 0.42, 0.1, 0.3);

  // Ruedas grandes atrás.
  const wheels = addWheels(root, { x: 0.37, z: -0.22, radius: 0.17, width: 0.09, hub: 0xf07a1a });

  return {
    root,
    setGlow(v) {
      orange.emissiveIntensity = 0.8 * v;
      steel.emissiveIntensity = 0.55 * v;
    },
    spinWheels(angle) {
      for (const w of wheels) w.rotation.x = angle;
    },
  };
}
