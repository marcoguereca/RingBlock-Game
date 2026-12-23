import * as THREE from 'three';
import { boxMaker, prism, std } from '../kit';
import { bladeProfile, glowing, lipProfile } from '../parts';
import { cyl, wheelPair, type RivalKit } from './shared';

// Saru (mono): cara roja, orejas redondas, banda dorada, brazos, cola enroscada y dos puños.

const C = { fur: 0x8b6a4a, deep: 0x4d3826, face: 0xecc9a0, red: 0xd5483a, gold: 0xf2c14e, dark: 0x1d1a18, ivory: 0xf1ead2 };

function body(): THREE.Group {
  const g = new THREE.Group();
  const box = boxMaker(g);
  const fur = std(C.fur, { roughness: 0.9 });
  const deep = std(C.deep, { roughness: 0.9 });
  const face = std(C.face);
  const red = std(C.red);
  const gold = std(C.gold, { metalness: 0.45, roughness: 0.35 });
  const dark = std(C.dark);

  box(0.44, 0.04, 0.48, dark, 0, 0.055, -0.08);
  box(0.44, 0.23, 0.42, fur, 0, 0.19, -0.1);
  box(0.36, 0.25, 0.23, fur, 0, 0.43, -0.02);
  box(0.28, 0.17, 0.02, face, 0, 0.41, 0.105);
  box(0.22, 0.075, 0.012, red, 0, 0.45, 0.12);
  for (const s of [-1, 1]) {
    box(0.038, 0.038, 0.012, dark, s * 0.055, 0.45, 0.128);
    cyl(g, face, 0.072, 0.045, 'x', [s * 0.2, 0.43, -0.01], 10);
    cyl(g, red, 0.04, 0.052, 'x', [s * 0.2, 0.43, -0.01], 10);
    // Brazos hacia el frente, con sus manos.
    box(0.075, 0.075, 0.18, deep, s * 0.255, 0.335, -0.01).rotation.x = 0.5;
    box(0.08, 0.08, 0.15, fur, s * 0.285, 0.275, 0.11).rotation.x = 0.55;
    box(0.095, 0.085, 0.085, face, s * 0.29, 0.245, 0.185);
  }
  box(0.13, 0.02, 0.012, dark, 0, 0.365, 0.12);
  box(0.3, 0.032, 0.035, deep, 0, 0.505, 0.11); // ceja
  box(0.385, 0.038, 0.025, gold, 0, 0.535, 0.1);
  box(0.385, 0.038, 0.025, gold, 0, 0.535, -0.14);
  for (const s of [-1, 1]) box(0.025, 0.038, 0.24, gold, s * 0.182, 0.535, -0.02);
  box(0.055, 0.055, 0.02, red, 0, 0.535, 0.118); // joya de la banda
  box(0.13, 0.055, 0.11, deep, 0, 0.575, -0.02);
  box(0.06, 0.05, 0.05, deep, 0, 0.62, 0.01);
  // Cola enroscada.
  for (const [y, z] of [[0.2, -0.33], [0.22, -0.4], [0.28, -0.455], [0.36, -0.465], [0.43, -0.425], [0.43, -0.355], [0.38, -0.34]]) {
    box(0.062, 0.062, 0.062, deep, 0, y, z);
  }
  return g;
}

/** Trepador: dos motores con sus engranes a la vista. */
function motors(): THREE.Group {
  const g = new THREE.Group();
  const box = boxMaker(g);
  const dark = std(C.dark, { roughness: 0.5 });
  const gold = std(C.gold, { metalness: 0.6, roughness: 0.3, flatShading: true });
  for (const s of [-1, 1]) {
    box(0.14, 0.1, 0.1, dark, s * 0.13, 0.13, -0.355);
    cyl(g, gold, 0.058, 0.028, 'z', [s * 0.13, 0.13, -0.418], 8);
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      box(0.026, 0.026, 0.028, gold, s * 0.13 + Math.cos(a) * 0.065, 0.13 + Math.sin(a) * 0.065, -0.418).rotation.z = a;
    }
    cyl(g, dark, 0.02, 0.04, 'z', [s * 0.13, 0.13, -0.42], 8);
  }
  return g;
}

/** Garras: ruedas con uñas alrededor. */
function wheels(): THREE.Group[] {
  const tire = std(C.dark, { roughness: 0.95, flatShading: true });
  const fur = std(C.fur, { flatShading: true });
  const claw = std(C.ivory);
  return wheelPair(0.29, 0.162, -0.2, (g) => {
    cyl(g, tire, 0.124, 0.08, 'x', [0, 0, 0], 8);
    cyl(g, fur, 0.075, 0.09, 'x', [0, 0, 0], 8);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      boxMaker(g)(0.066, 0.045, 0.052, claw, 0, Math.sin(a) * 0.135, Math.cos(a) * 0.135).rotation.x = -a;
    }
  });
}

/** Puños: dos puñetazos sobre una base baja. */
function centerBlade(): THREE.Group {
  const g = new THREE.Group();
  const box = boxMaker(g);
  const deep = std(C.deep);
  const gold = std(C.gold, { metalness: 0.45, roughness: 0.35 });
  const face = glowing(std(C.face, { roughness: 0.5 }), 0.5);
  const red = std(C.red);
  const dark = std(C.dark);
  prism(g, bladeProfile(0.065), 0.66, deep);
  prism(g, lipProfile(), 0.66, gold);
  for (const s of [-1, 1]) {
    box(0.22, 0.15, 0.14, face, s * 0.18, 0.135, 0.31);
    box(0.235, 0.165, 0.045, red, s * 0.18, 0.135, 0.235);
    for (let i = 0; i < 4; i++) box(0.046, 0.085, 0.04, face, s * 0.18 + (i - 1.5) * 0.054, 0.155, 0.4);
    box(0.19, 0.012, 0.014, dark, s * 0.18, 0.11, 0.42);
    box(0.06, 0.05, 0.05, face, s * 0.06, 0.1, 0.38); // pulgar
  }
  return g;
}

export const saruKit: RivalKit = { body, motors, wheels, centerBlade };
