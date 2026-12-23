import * as THREE from 'three';
import { addWheels, boxMaker, std, type RobotModel } from './kit';

// Brick: inspirado en el mini-sumo negro con franjas rojas de Marco (diseño 3).
// Caja negra maciza con esquinas recortadas, dos franjas rojas, mecanismo de engranes rojo al
// frente y cuña baja de dos puntas. Las ruedas se las agregamos nosotros. Sin cuchillas laterales.
// El frente apunta a +Z.

const C = {
  black: 0x1d1e22,
  dark: 0x0e0f11,
  red: 0xd3262e,
  steel: 0x8f949c,
  edge: 0xb7bcc6,
};

export function buildBrick(): RobotModel {
  const root = new THREE.Group();
  root.name = 'brick';
  const box = boxMaker(root);
  const black = std(C.black, { roughness: 0.55 });
  const dark = std(C.dark, { roughness: 0.9 });
  const red = std(C.red, { emissive: 0xff6a3d, emissiveIntensity: 0 });
  const steel = std(C.steel, { metalness: 0.55, roughness: 0.35, emissive: 0xffd08a, emissiveIntensity: 0 });
  const edge = std(C.edge, { metalness: 0.6, roughness: 0.3 });

  // Base y cuerpo macizo: una caja con las cuatro esquinas verticales recortadas.
  box(0.72, 0.06, 0.8, dark, 0, 0.07, -0.02);
  box(0.6, 0.4, 0.6, black, 0, 0.32, -0.08); // núcleo
  box(0.7, 0.4, 0.46, black, 0, 0.32, -0.08); // ancho
  box(0.46, 0.4, 0.7, black, 0, 0.32, -0.08); // largo
  // Tapa un poco más chica, con el bisel arriba.
  box(0.56, 0.05, 0.56, black, 0, 0.545, -0.08);

  // Dos franjas rojas a lo largo de la tapa, que bajan por el frente y la parte de atrás.
  for (const x of [-0.12, 0.12]) {
    box(0.08, 0.012, 0.57, red, x, 0.576, -0.08);
    box(0.08, 0.34, 0.012, red, x, 0.36, 0.272);
    box(0.08, 0.3, 0.012, red, x, 0.36, -0.432);
  }
  // Franja roja horizontal a los lados.
  for (const s of [-1, 1]) box(0.012, 0.06, 0.4, red, s * 0.356, 0.3, -0.08);

  // Mecanismo de engranes al frente: cremallera roja con dientes y dos engranes oscuros.
  box(0.44, 0.06, 0.05, red, 0, 0.2, 0.3);
  for (let i = -3; i <= 3; i++) box(0.035, 0.03, 0.05, red, i * 0.06, 0.245, 0.3);
  for (const x of [-0.14, 0.14]) {
    const gear = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 8), dark);
    gear.rotation.x = Math.PI / 2;
    gear.position.set(x, 0.3, 0.305);
    gear.castShadow = true;
    root.add(gear);
  }

  // Cuña baja de dos puntas.
  const plate = box(0.66, 0.03, 0.22, steel, 0, 0.1, 0.38);
  plate.rotation.x = 0.36;
  for (const x of [-0.2, 0.2]) {
    const tip = box(0.18, 0.02, 0.12, edge, x, 0.035, 0.52);
    tip.rotation.x = 0.2;
  }

  // Ruedas medianas, casi ocultas bajo el cuerpo (no estaban en el diseño original).
  const wheels = addWheels(root, { x: 0.385, z: -0.24, radius: 0.13, width: 0.08 });

  return {
    root,
    setGlow(v) {
      red.emissiveIntensity = 0.9 * v;
      steel.emissiveIntensity = 0.5 * v;
    },
    spinWheels(angle) {
      for (const w of wheels) w.rotation.x = angle;
    },
  };
}
