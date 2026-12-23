import * as THREE from 'three';
import { boxMaker, prism, std } from '../../kit';
import { bladeProfile, glowing, lipProfile } from '../../parts';
import { cyl, plate, wheelPair, type NewKit } from '../shared';

// Tanuki (mapache japonés): barril con antifaz, hoja en la cabeza, cola rayada y un tambor atrás.

const C = { brown: 0x9a6536, dark: 0x4a3020, cream: 0xecd9ab, mask: 0x1d1a18, leaf: 0x52b53c, vein: 0x2c7a26, white: 0xf4f0e8, iron: 0x5a5d64, red: 0xb8432f };

function body(): THREE.Group {
  const g = new THREE.Group();
  const box = boxMaker(g);
  const brown = std(C.brown);
  const dark = std(C.dark);
  const cream = std(C.cream);
  const mask = std(C.mask);
  const white = std(C.white);
  const iron = std(C.iron, { metalness: 0.5, roughness: 0.45 });
  const leaf = std(C.leaf);
  const vein = std(C.vein);

  box(0.44, 0.04, 0.48, dark, 0, 0.06, -0.08);
  cyl(g, brown, 0.232, 0.32, 'y', [0, 0.23, -0.08], 10);
  for (const y of [0.12, 0.33]) cyl(g, iron, 0.243, 0.032, 'y', [0, y, -0.08], 10);
  box(0.25, 0.17, 0.03, cream, 0, 0.22, 0.148); // panza

  // Cabeza con antifaz.
  box(0.38, 0.2, 0.21, brown, 0, 0.47, 0.035);
  box(0.37, 0.08, 0.012, mask, 0, 0.505, 0.145);
  for (const s of [-1, 1]) {
    box(0.05, 0.05, 0.012, white, s * 0.095, 0.505, 0.153);
    box(0.025, 0.025, 0.012, mask, s * 0.088, 0.5, 0.161);
    box(0.095, 0.09, 0.055, dark, s * 0.17, 0.605, 0.02);
    box(0.045, 0.045, 0.012, cream, s * 0.17, 0.6, 0.052);
  }
  box(0.17, 0.09, 0.055, cream, 0, 0.43, 0.165);
  box(0.065, 0.04, 0.02, mask, 0, 0.455, 0.2);
  // La hoja en la cabeza.
  plate(g, leaf, [[0, -0.12], [0.1, -0.02], [0.06, 0.08], [0, 0.14], [-0.06, 0.08], [-0.1, -0.02]], 0.022, 'xz', 0.575);
  box(0.016, 0.008, 0.22, vein, 0, 0.601, 0.01);
  box(0.03, 0.035, 0.03, vein, 0, 0.59, -0.11);
  // Cola rayada.
  cyl(g, brown, 0.075, 0.08, 'z', [0, 0.31, -0.34], 8);
  cyl(g, mask, 0.078, 0.05, 'z', [0, 0.31, -0.405], 8);
  cyl(g, brown, 0.062, 0.06, 'z', [0, 0.31, -0.46], 8);
  return g;
}

/** Tambor: un taiko atrás. */
function motors(): THREE.Group {
  const g = new THREE.Group();
  const red = std(C.red);
  const cream = std(C.cream);
  const iron = std(C.iron, { metalness: 0.5, roughness: 0.45 });
  cyl(g, red, 0.09, 0.3, 'x', [0, 0.13, -0.38], 12);
  cyl(g, cream, 0.076, 0.32, 'x', [0, 0.13, -0.38], 12);
  for (const s of [-1, 1]) cyl(g, iron, 0.097, 0.022, 'x', [s * 0.13, 0.13, -0.38], 12);
  for (let i = 0; i < 5; i++) {
    const rope = boxMaker(g)(0.014, 0.165, 0.014, cream, -0.1 + i * 0.05, 0.13, -0.472);
    rope.rotation.z = (i % 2 ? 1 : -1) * 0.3;
  }
  return g;
}

/** Orugas: dos rueditas por lado dentro de una banda. */
function wheels(): THREE.Group[] {
  const iron = std(C.iron, { metalness: 0.5, roughness: 0.45, flatShading: true });
  const cream = std(C.cream);
  const build = (g: THREE.Group) => {
    cyl(g, iron, 0.058, 0.108, 'x', [0, 0, 0], 8);
    boxMaker(g)(0.116, 0.02, 0.09, cream, 0, 0, 0);
  };
  return [-0.09, -0.29].flatMap((z) => wheelPair(0.285, 0.082, z, build));
}

function wheelFrame(): THREE.Group {
  const g = new THREE.Group();
  const box = boxMaker(g);
  const belt = std(C.mask, { roughness: 0.95 });
  const tread = std(C.iron, { roughness: 0.8 });
  for (const s of [-1, 1]) {
    const x = s * 0.285;
    for (const y of [0.014, 0.156]) box(0.1, 0.026, 0.2, belt, x, y, -0.19);
    for (const z of [-0.022, -0.358]) box(0.1, 0.11, 0.026, belt, x, 0.085, z);
    for (const [z, a] of [[-0.053, 1], [-0.327, -1]]) {
      for (const y of [0.038, 0.132]) box(0.1, 0.026, 0.07, belt, x, y, z).rotation.x = (y > 0.08 ? 1 : -1) * a * 0.75;
    }
    for (let i = 0; i < 5; i++) {
      for (const y of [0.172, 0.006]) box(0.112, 0.012, 0.022, tread, x, y, -0.27 + i * 0.04);
    }
  }
  return g;
}

/** Panza: una barriga redonda y alta, con sus dos manos encima. */
function centerBlade(): THREE.Group {
  const g = new THREE.Group();
  const cream = glowing(std(C.cream, { roughness: 0.6 }), 0.5);
  const brown = std(C.brown);
  const dark = std(C.dark);
  prism(g, bladeProfile(0.035), 0.66, cream);
  prism(g, lipProfile(), 0.66, dark);
  // Escalones cada vez más angostos: se ve redonda desde el frente.
  const front = (y: number) => 0.452 - y * 0.55;
  for (const [y, w] of [[0.06, 0.6], [0.11, 0.56], [0.16, 0.48], [0.21, 0.36], [0.255, 0.22]]) {
    boxMaker(g)(w, 0.052, front(y) - 0.2, cream, 0, y, (front(y) + 0.2) / 2);
  }
  // Ombligo en espiral.
  for (const [x, y, w, h] of [[0, 0.185, 0.085, 0.018], [0.033, 0.16, 0.018, 0.05], [0, 0.135, 0.085, 0.018], [-0.033, 0.152, 0.018, 0.035], [-0.006, 0.161, 0.04, 0.016]]) {
    boxMaker(g)(w, h, 0.016, dark, x, y, front(y) + 0.012);
  }
  for (const s of [-1, 1]) {
    boxMaker(g)(0.11, 0.09, 0.11, brown, s * 0.265, 0.19, 0.31);
    for (let i = -1; i <= 1; i++) boxMaker(g)(0.025, 0.03, 0.03, dark, s * 0.265 + i * 0.034, 0.175, 0.375);
  }
  return g;
}

export const tanukiKit: NewKit = { body, motors, wheels, wheelFrame, centerBlade };
