import * as THREE from 'three';
import { boxMaker, prism, std } from '../../kit';
import { ARM, bladeProfile, glowing, HINGE, HingedBlades, LENGTH, lipProfile } from '../../parts';
import { cyl, plate, spike, wheelPair, type NewKit } from '../shared';

// Ryu (dragón): verde y oro, cuernos, crines, el símbolo del dragón en la tapa, mandíbula con
// colmillos y cuchillas laterales en forma de alas.

const C = { green: 0x1f8a5b, deep: 0x11503a, gold: 0xf2c14e, red: 0xc22d2d, ivory: 0xf1ead2, dark: 0x101611, cloud: 0xe8eef4, eye: 0xff7a1a };

/** Cabeza de dragón: cuerno, ojo, hocico y boca abierta (arriba = hacia atrás del robot). */
const DRAGON = ['#.......', '.##.....', '.#####..', '##.#####', '########', '####....', '.##.####', '##..###.'];

function body(): THREE.Group {
  const g = new THREE.Group();
  const box = boxMaker(g);
  const green = std(C.green);
  const deep = std(C.deep);
  const gold = std(C.gold, { metalness: 0.55, roughness: 0.3 });
  const red = std(C.red);
  const ivory = std(C.ivory);
  const dark = std(C.dark);
  const eye = std(C.eye, { emissive: C.eye, emissiveIntensity: 1 });

  box(0.46, 0.04, 0.5, dark, 0, 0.055, -0.07);
  box(0.46, 0.21, 0.46, green, 0, 0.175, -0.08);
  box(0.42, 0.075, 0.4, deep, 0, 0.318, -0.09);
  for (const s of [-1, 1]) {
    box(0.09, 0.2, 0.19, green, s * 0.275, 0.17, 0.035);
    // Escamas en los costados.
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < 3; i++) box(0.012, 0.062, 0.05, (row + i) % 2 ? gold : deep, s * 0.324, 0.13 + row * 0.085, -0.03 + i * 0.058 + row * 0.014);
  }
  // Cabeza al frente.
  box(0.3, 0.16, 0.15, green, 0, 0.425, 0.05);
  box(0.21, 0.085, 0.09, green, 0, 0.39, 0.165);
  box(0.2, 0.02, 0.092, red, 0, 0.34, 0.166);
  for (const s of [-1, 1]) {
    box(0.028, 0.02, 0.012, dark, s * 0.055, 0.405, 0.213);
    spike(g, ivory, 0.022, 0.055, [s * 0.075, 0.325, 0.19]).rotation.z = Math.PI;
    box(0.07, 0.042, 0.012, eye, s * 0.09, 0.455, 0.13);
    box(0.105, 0.03, 0.03, gold, s * 0.095, 0.495, 0.125).rotation.z = s * 0.3;
    // Cuernos hacia atrás y crines rojas.
    box(0.055, 0.055, 0.12, gold, s * 0.11, 0.535, -0.01).rotation.x = 0.55;
    box(0.038, 0.038, 0.11, gold, s * 0.13, 0.605, -0.09).rotation.x = 0.8;
    box(0.024, 0.024, 0.07, ivory, s * 0.145, 0.665, -0.145).rotation.x = 1.1;
    for (let i = 0; i < 3; i++) box(0.05, 0.11 - i * 0.022, 0.035, red, s * (0.175 + i * 0.012), 0.44 - i * 0.012, -0.04 - i * 0.045);
  }
  // Símbolo del dragón en la tapa: su cabeza de perfil, dibujada con cuadritos sobre rojo.
  box(0.26, 0.012, 0.23, gold, 0, 0.36, -0.13);
  box(0.228, 0.014, 0.198, red, 0, 0.364, -0.13);
  DRAGON.forEach((row, r) =>
    [...row].forEach((cell, c) => {
      if (cell === '#') box(0.023, 0.016, 0.023, gold, (c - 3.5) * 0.024, 0.372, -0.214 + r * 0.024);
    }),
  );
  // Espinas del lomo y cola.
  for (const z of [-0.31, -0.265]) prism(g, [[z, 0.355], [z + 0.05, 0.355], [z - 0.02, 0.46]], 0.032, gold);
  for (const [y, z, size] of [[0.26, -0.33, 0.1], [0.3, -0.4, 0.085], [0.37, -0.445, 0.07], [0.45, -0.45, 0.055]]) box(size, size, 0.08, green, 0, y, z);
  spike(g, gold, 0.05, 0.11, [0, 0.53, -0.45]);
  return g;
}

/** Trueno: dos motores con un rayo en cada uno. */
function motors(): THREE.Group {
  const g = new THREE.Group();
  const box = boxMaker(g);
  const dark = std(C.dark, { roughness: 0.5 });
  const bolt = std(C.gold, { emissive: 0xffd23f, emissiveIntensity: 0.8 });
  for (const s of [-1, 1]) {
    box(0.15, 0.13, 0.11, dark, s * 0.125, 0.14, -0.355);
    const x = s * 0.125;
    plate(g, bolt, [[x + 0.012, 0.215], [x - 0.042, 0.135], [x - 0.006, 0.135], [x - 0.022, 0.068], [x + 0.048, 0.155], [x + 0.01, 0.155]], 0.016, 'xy', -0.416);
  }
  return g;
}

/** Nube: ruedas de bolitas blancas con centro dorado. */
function wheels(): THREE.Group[] {
  const cloud = std(C.cloud, { roughness: 0.85, flatShading: true });
  const gold = std(C.gold, { metalness: 0.55, roughness: 0.3, flatShading: true });
  return wheelPair(0.29, 0.155, -0.2, (g) => {
    cyl(g, cloud, 0.115, 0.074, 'x', [0, 0, 0], 8);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      cyl(g, cloud, 0.047, 0.084, 'x', [0, Math.sin(a) * 0.107, Math.cos(a) * 0.107], 7);
    }
    cyl(g, gold, 0.052, 0.094, 'x', [0, 0, 0], 8);
    boxMaker(g)(0.1, 0.022, 0.07, gold, 0, 0, 0);
  });
}

/** Mandíbula: pala verde con una hilera de colmillos. */
function centerBlade(): THREE.Group {
  const g = new THREE.Group();
  const deep = glowing(std(C.deep, { metalness: 0.4, roughness: 0.4 }), 0.5);
  const gold = std(C.gold, { metalness: 0.55, roughness: 0.3 });
  const ivory = std(C.ivory);
  const green = std(C.green);
  prism(g, bladeProfile(0.085), 0.66, deep);
  prism(g, lipProfile(), 0.66, gold);
  for (let i = -2; i <= 2; i++) spike(g, ivory, 0.038, 0.085, [i * 0.095, 0.12, 0.34]);
  for (const s of [-1, 1]) {
    spike(g, ivory, 0.05, 0.16, [s * 0.265, 0.155, 0.335]);
    boxMaker(g)(0.035, 0.16, 0.13, green, s * 0.318, 0.1, 0.255);
    boxMaker(g)(0.04, 0.05, 0.05, gold, s * 0.318, 0.18, 0.21);
  }
  return g;
}

/**
 * Alas: la base empuja como cualquier cuchilla y encima lleva la membrana con sus huesos. Guardadas
 * se ven como dos alas levantadas.
 */
function sideBlades(): HingedBlades {
  return new HingedBlades(HINGE, (s, g) => {
    const deep = std(C.deep, { metalness: 0.4, roughness: 0.4 });
    const gold = std(C.gold, { metalness: 0.55, roughness: 0.3 });
    const red = std(C.red, { roughness: 0.55 });
    const ivory = std(C.ivory);
    const y0 = -HINGE.y;
    const middle = s * (ARM + LENGTH / 2);
    prism(g, bladeProfile(0.06, y0), LENGTH, deep, middle);
    prism(g, lipProfile(y0), LENGTH, gold, middle);
    const membrane: [number, number][] = [
      [0, 0.05], [LENGTH, 0.05], [LENGTH, 0.245], [0.53, 0.115], [0.43, 0.23], [0.32, 0.1], [0.22, 0.2], [0.11, 0.085], [0, 0.13],
    ];
    plate(g, red, membrane.map(([x, y]) => [s * (ARM + x), y0 + y]), 0.03, 'xy', 0.27);
    // Huesos desde la muñeca hasta cada punta, con su garra.
    for (const [x, y] of [[LENGTH - 0.01, 0.245], [0.43, 0.23], [0.22, 0.2]]) {
      const from = [0.02, 0.08];
      const dx = s * (x - from[0]);
      const dy = y - from[1];
      const bone = boxMaker(g)(Math.hypot(dx, dy), 0.022, 0.05, gold, s * (ARM + (x + from[0]) / 2), y0 + (y + from[1]) / 2, 0.27);
      bone.rotation.z = Math.atan2(dy, dx);
      spike(g, ivory, 0.022, 0.05, [s * (ARM + x - 0.012), y0 + y + 0.012, 0.27]);
    }
    boxMaker(g)(ARM + 0.14, 0.065, 0.045, deep, s * ((ARM + 0.14) / 2), -0.055, 0.175);
  });
}

export const ryuKit: NewKit = { body, motors, wheels, centerBlade, sideBlades };
