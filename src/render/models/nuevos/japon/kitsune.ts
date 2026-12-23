import * as THREE from 'three';
import { boxMaker, prism, std } from '../../kit';
import { glowing } from '../../parts';
import { cyl, plate, spike, wheelPair, type NewKit } from '../shared';

// Kitsune (zorro): rojo y blanco, orejas puntiagudas, ojos rasgados, tres colas y fuego azul.

const C = { red: 0xd93a2b, white: 0xf4f0e8, dark: 0x241a1a, gold: 0xf2b632, flame: 0x63d6ff };

function body(): THREE.Group {
  const g = new THREE.Group();
  const box = boxMaker(g);
  const red = std(C.red);
  const white = std(C.white);
  const dark = std(C.dark);
  const gold = std(C.gold, { emissive: C.gold, emissiveIntensity: 0.6 });

  box(0.44, 0.04, 0.48, dark, 0, 0.055, -0.07);
  box(0.44, 0.18, 0.44, red, 0, 0.165, -0.09);
  // Lomo y frente inclinados, como una cabeza de zorro.
  prism(g, [[-0.31, 0.25], [0.14, 0.25], [0.14, 0.27], [-0.02, 0.4], [-0.31, 0.355]], 0.44, red);
  for (const s of [-1, 1]) {
    box(0.09, 0.17, 0.18, red, s * 0.265, 0.165, 0.04);
    box(0.11, 0.09, 0.02, white, s * 0.19, 0.13, 0.14); // mejillas
    const eye = box(0.11, 0.034, 0.02, gold, s * 0.12, 0.335, 0.085);
    eye.rotation.set(0.7, 0, s * 0.4);
    box(0.02, 0.04, 0.012, dark, s * 0.11, 0.34, 0.098).rotation.x = 0.7;
    spike(g, red, 0.085, 0.2, [s * 0.15, 0.48, -0.08]);
    spike(g, white, 0.042, 0.11, [s * 0.15, 0.45, -0.04]);
    spike(g, dark, 0.032, 0.075, [s * 0.15, 0.545, -0.08]);
  }
  prism(g, [[0.08, 0.09], [0.205, 0.09], [0.205, 0.2], [0.14, 0.27], [0.08, 0.27]], 0.22, white); // hocico
  box(0.065, 0.045, 0.028, dark, 0, 0.235, 0.198);
  // Tres colas en abanico, con la punta blanca.
  for (const t of [-1, 0, 1]) {
    const sizes = [0.065, 0.08, 0.095, 0.1, 0.085, 0.06];
    sizes.forEach((size, k) => {
      const y = 0.28 + k * k * 0.0085 + k * 0.012 + (t ? 0 : k * 0.012);
      box(size, size, 0.06, k >= 4 ? white : red, t * (0.07 + k * 0.034), y, -0.31 - k * 0.028);
    });
  }
  return g;
}

/** Fuego fatuo: dos motores pequeños con llamas azules. */
function motors(): THREE.Group {
  const g = new THREE.Group();
  const dark = std(C.dark, { roughness: 0.5 });
  const flame = std(C.flame, { emissive: C.flame, emissiveIntensity: 1.1 });
  const box = boxMaker(g);
  for (const s of [-1, 1]) {
    cyl(g, dark, 0.056, 0.1, 'z', [s * 0.13, 0.125, -0.35], 10);
    box(0.062, 0.062, 0.05, flame, s * 0.13, 0.125, -0.42).rotation.z = Math.PI / 4;
    box(0.036, 0.036, 0.05, flame, s * 0.13, 0.125, -0.465);
  }
  return g;
}

/** Huellas: negras con centro rojo y una patita blanca. */
function wheels(): THREE.Group[] {
  const tire = std(C.dark, { roughness: 0.95, flatShading: true });
  const red = std(C.red, { flatShading: true });
  const white = std(C.white);
  return wheelPair(0.29, 0.155, -0.2, (g) => {
    const box = boxMaker(g);
    cyl(g, tire, 0.155, 0.08, 'x', [0, 0, 0], 12);
    cyl(g, red, 0.126, 0.086, 'x', [0, 0, 0], 12);
    box(0.094, 0.055, 0.085, white, 0, -0.025, 0);
    for (const z of [-0.055, 0, 0.055]) box(0.094, 0.034, 0.034, white, 0, z ? 0.035 : 0.055, z);
  });
}

/** Colmillo: pala en punta, para embestir más lejos. */
function centerBlade(): THREE.Group {
  const g = new THREE.Group();
  const bone = glowing(std(C.white, { metalness: 0.25, roughness: 0.35 }), 0.5);
  const red = std(C.red);
  plate(g, bone, [[-0.33, 0.19], [0.33, 0.19], [0.33, 0.3], [0, 0.485], [-0.33, 0.3]], 0.055, 'xz', 0.004);
  plate(g, red, [[-0.25, 0.19], [0.25, 0.19], [0, 0.37]], 0.06, 'xz', 0.059);
  prism(g, [[0.3, 0.059], [0.47, 0.059], [0.3, 0.17]], 0.05, bone);
  return g;
}

export const kitsuneKit: NewKit = { body, motors, wheels, centerBlade };
