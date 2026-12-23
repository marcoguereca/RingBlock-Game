import * as THREE from 'three';
import { boxMaker, prism, std } from '../kit';
import { ARM, bladeProfile, glowing, HINGE, HingedBlades, LENGTH, lipProfile } from '../parts';
import { bandolier, blade, BRASS, cyl, dark, metal, motorPair, plate, sensors, shell, sombrero, spike, STEEL, WOOD, wheels, type NewKit } from './shared';

// México: inspirados en la Revolución (sombrero, carrilleras, paliacate, carretas, locomotora) y en
// los colores de su nombre. Sin personajes reales.

const LEATHER = 0x6b3f22;

/** Cuchillas laterales de plumas: la base de siempre y unas plumas inclinadas. */
function feathers(colors: number[], length: number): HingedBlades {
  return new HingedBlades(HINGE, (s, g) => {
    const y0 = -HINGE.y;
    const base = std(colors[0], { metalness: 0.3, roughness: 0.45 });
    const middle = s * (ARM + LENGTH / 2);
    prism(g, bladeProfile(0.06, y0), LENGTH, base, middle);
    prism(g, lipProfile(y0), LENGTH, metal(STEEL), middle);
    [0.08, 0.28, 0.48].forEach((from, i) => {
      const x = (d: number) => s * (ARM + from + d);
      plate(g, std(colors[i % colors.length]), [[x(0), y0 + 0.05], [x(0.14), y0 + 0.05], [x(length), y0 + 0.24], [x(length - 0.1), y0 + 0.22]], 0.026, 'xy', 0.27 - i * 0.008);
    });
    boxMaker(g)(ARM + 0.14, 0.065, 0.045, base, s * ((ARM + 0.14) / 2), -0.055, 0.175);
  });
}

// ---- Axolotl: rosa, branquias a los lados y paliacate.

export const axolotl: NewKit = {
  body() {
    const g = new THREE.Group();
    const pink = std(0xf28cab);
    const gill = std(0xd93a72);
    const red = std(0xc92a2a);
    const white = std(0xf4f0e8);
    shell(g, pink, std(0xf6a9bf));
    sensors(g);
    plate(g, red, [[-0.17, 0.245], [0.17, 0.245], [0, 0.11]], 0.016, 'xy', 0.158); // paliacate
    for (const [x, y] of [[-0.07, 0.215], [0.07, 0.215], [0, 0.165]]) boxMaker(g)(0.022, 0.022, 0.008, white, x, y, 0.17);
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const fin = boxMaker(g)(0.11, 0.035, 0.035, gill, s * 0.325, 0.385 + k * 0.012, -0.04 - k * 0.09);
        fin.rotation.z = s * 0.6;
      }
    bandolier(g, std(LEATHER), metal(BRASS), 0.45);
    return g;
  },
  motors() {
    const g = new THREE.Group();
    motorPair(g, std(0xd93a72), metal(STEEL));
    return g;
  },
  wheels() {
    const flower = std(0xf28cab);
    return wheels(std(0x2e8b57, { flatShading: true }), (g) => {
      boxMaker(g)(0.096, 0.15, 0.035, flower, 0, 0, 0);
      boxMaker(g)(0.096, 0.035, 0.15, flower, 0, 0, 0);
      cyl(g, std(BRASS), 0.03, 0.104, 'x', [0, 0, 0], 8);
    });
  },
  centerBlade() {
    const g = new THREE.Group();
    const teal = glowing(metal(0x1c9a94), 0.5);
    const pink = std(0xf28cab);
    blade(g, teal, pink, 0.09);
    for (const s of [-1, 1]) prism(g, bladeProfile(0.19), 0.12, teal, s * 0.27);
    return g;
  },
};

// ---- Colibrí: tornasol, pico largo y plumas.

export const colibri: NewKit = {
  body() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const teal = std(0x12a8a0, { metalness: 0.35, roughness: 0.4 });
    const green = std(0x35c46a, { metalness: 0.35, roughness: 0.4 });
    const magenta = std(0xd8327a);
    shell(g, teal, green);
    sensors(g);
    box(0.24, 0.09, 0.012, magenta, 0, 0.19, 0.155); // garganta
    box(0.09, 0.08, 0.12, teal, 0, 0.385, 0.06);
    box(0.03, 0.028, 0.22, dark(), 0, 0.395, 0.22); // pico
    for (const s of [-1, 1]) {
      const tail = box(0.075, 0.022, 0.2, s > 0 ? teal : green, s * 0.07, 0.39, -0.36);
      tail.rotation.set(0.45, s * 0.35, 0);
    }
    bandolier(g, std(LEATHER), metal(BRASS), -0.45, -0.14);
    return g;
  },
  motors() {
    const g = new THREE.Group();
    const silver = metal(STEEL);
    const magenta = std(0xd8327a);
    for (const s of [-1, 1]) {
      cyl(g, silver, 0.045, 0.13, 'z', [s * 0.12, 0.15, -0.37]);
      boxMaker(g)(0.15, 0.028, 0.012, magenta, s * 0.12, 0.15, -0.442);
      boxMaker(g)(0.028, 0.15, 0.012, magenta, s * 0.12, 0.15, -0.444);
    }
    return g;
  },
  wheels() {
    const petal = std(0xd8327a);
    return wheels(std(0x35c46a, { flatShading: true }), (g) => {
      for (let k = 0; k < 5; k++) {
        const a = (k * Math.PI * 2) / 5;
        cyl(g, petal, 0.038, 0.094, 'x', [0, Math.sin(a) * 0.062, Math.cos(a) * 0.062], 8);
      }
      cyl(g, std(BRASS), 0.028, 0.104, 'x', [0, 0, 0], 8);
    });
  },
  centerBlade() {
    const g = new THREE.Group();
    const teal = glowing(metal(0x12a8a0), 0.5);
    plate(g, teal, [[-0.33, 0.19], [0.33, 0.19], [0.33, 0.37], [0.09, 0.4], [0, 0.49], [-0.09, 0.4], [-0.33, 0.37]], 0.048, 'xz', 0.004);
    boxMaker(g)(0.66, 0.05, 0.03, metal(STEEL), 0, 0.075, 0.21);
    return g;
  },
  sideBlades: () => feathers([0x12a8a0, 0x35c46a, 0xd8327a], 0.19),
};

// ---- Coyote: color arena, franjas de sarape, sombrero y ruedas de carreta.

export const coyote: NewKit = {
  body() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const sand = std(0xc89b5e);
    shell(g, sand, sand);
    sensors(g);
    [0xb53427, 0xf4f0e8, 0x2e8b57, 0xe8892b, 0xb53427].forEach((color, i) => box(0.622, 0.008, 0.038, std(color), 0, 0.349, -0.27 + i * 0.09));
    sombrero(g, std(0x3a2a20), std(0xe8c877), 0.17, -0.1);
    for (const s of [-1, 1]) spike(g, sand, 0.05, 0.11, [s * 0.23, 0.4, 0.09]); // orejas
    return g;
  },
  motors() {
    const g = new THREE.Group();
    const black = dark();
    const brass = metal(BRASS);
    for (const s of [-1, 1]) {
      cyl(g, black, 0.05, 0.14, 'z', [s * 0.12, 0.14, -0.375]);
      cyl(g, brass, 0.058, 0.026, 'z', [s * 0.12, 0.14, -0.445]);
    }
    return g;
  },
  wheels() {
    const wood = std(0xc07f3c);
    return wheels(std(0x3a2a20, { flatShading: true }), (g) => {
      for (let k = 0; k < 4; k++) boxMaker(g)(0.096, 0.232, 0.022, wood, 0, 0, 0).rotation.x = (k * Math.PI) / 4;
      cyl(g, wood, 0.036, 0.104, 'x', [0, 0, 0], 8);
    });
  },
  centerBlade() {
    const g = new THREE.Group();
    const steel = glowing(metal(0xd5d9e0), 0.5);
    blade(g, steel, metal(STEEL), 0.14);
    // El mango del machete, a un lado.
    boxMaker(g)(0.15, 0.06, 0.075, std(WOOD), -0.24, 0.17, 0.245);
    for (const x of [-0.29, -0.19]) boxMaker(g)(0.022, 0.066, 0.08, metal(BRASS), x, 0.17, 0.245);
    return g;
  },
};

// ---- Quetzal: verde, penacho de plumas y cuchilla de obsidiana.

export const quetzal: NewKit = {
  body() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const green = std(0x15924f);
    const jade = std(0x2bc48a, { metalness: 0.25 });
    const gold = metal(BRASS);
    shell(g, green, std(0x1fae5f));
    sensors(g);
    box(0.24, 0.085, 0.012, std(0xc92a2a), 0, 0.19, 0.155); // pecho
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.25;
      const feather = box(0.052, 0.22, 0.022, i % 2 ? jade : green, -Math.sin(a) * 0.135, 0.36 + Math.cos(a) * 0.135, -0.22);
      feather.rotation.z = a;
    }
    box(0.28, 0.06, 0.04, gold, 0, 0.375, -0.195);
    box(0.06, 0.06, 0.012, std(0xc92a2a), 0, 0.375, -0.17);
    bandolier(g, std(LEATHER), gold, 0.4, 0.02);
    return g;
  },
  motors() {
    const g = new THREE.Group();
    motorPair(g, std(0x15924f), metal(BRASS));
    return g;
  },
  wheels() {
    const gold = metal(BRASS);
    return wheels(std(0x2bc48a, { flatShading: true }), (g) => {
      boxMaker(g)(0.096, 0.085, 0.085, gold, 0, 0, 0).rotation.x = Math.PI / 4;
      boxMaker(g)(0.102, 0.04, 0.04, dark(), 0, 0, 0);
    });
  },
  centerBlade() {
    const g = new THREE.Group();
    const wood = glowing(std(WOOD), 0.5);
    blade(g, wood, metal(BRASS), 0.1);
    const obsidian = std(0x17161c, { metalness: 0.6, roughness: 0.2 });
    for (let i = -3; i <= 3; i++) spike(g, obsidian, 0.04, 0.085, [i * 0.09, 0.13, 0.33]);
    return g;
  },
  sideBlades: () => feathers([0x15924f, 0x2bc48a, 0x15924f], 0.24),
};

// ---- Jaguar: el jefe. Negro y oro, manchas, sombrero grande, carrilleras cruzadas y locomotora.

export const jaguar: NewKit = {
  body() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const gold = std(0xd8a42c);
    const black = std(0x1d1c22);
    const brass = metal(BRASS);
    const leather = std(LEATHER);
    shell(g, black, gold);
    sensors(g);
    for (const [x, z] of [[-0.24, 0.08], [0.25, 0.05], [-0.22, -0.25], [0.23, -0.27], [0.0, 0.11]]) box(0.06, 0.008, 0.05, black, x, 0.349, z);
    for (const s of [-1, 1])
      for (const [y, z] of [[0.21, 0.07], [0.13, 0.01]]) box(0.008, 0.035, 0.045, gold, s * 0.322, y, z);
    bandolier(g, leather, brass, 0.6);
    bandolier(g, leather, brass, -0.6);
    sombrero(g, black, gold, 0.22, -0.13);
    return g;
  },
  /** Locomotora: una caldera con su chimenea. */
  motors() {
    const g = new THREE.Group();
    const iron = metal(0x3b3f47);
    const brass = metal(BRASS);
    cyl(g, iron, 0.085, 0.34, 'x', [0, 0.14, -0.375], 12);
    for (const s of [-1, 1]) cyl(g, brass, 0.092, 0.03, 'x', [s * 0.14, 0.14, -0.375], 12);
    cyl(g, iron, 0.038, 0.11, 'y', [0, 0.26, -0.4], 8);
    cyl(g, brass, 0.048, 0.022, 'y', [0, 0.32, -0.4], 8);
    return g;
  },
  wheels() {
    const wood = std(0xc07f3c);
    const brass = metal(BRASS);
    return wheels(metal(0x3b3f47), (g) => {
      for (let k = 0; k < 4; k++) boxMaker(g)(0.096, 0.22, 0.026, wood, 0, 0, 0).rotation.x = (k * Math.PI) / 4;
      cyl(g, brass, 0.045, 0.104, 'x', [0, 0, 0], 8);
    }, 0.16);
  },
  centerBlade() {
    const g = new THREE.Group();
    const black = glowing(metal(0x2a2930), 0.5);
    blade(g, black, metal(BRASS), 0.12);
    const ivory = std(0xf1ead2);
    for (const x of [-0.22, 0, 0.22]) spike(g, ivory, 0.045, 0.12, [x, 0.075, 0.42]).rotation.x = Math.PI / 2.4;
    return g;
  },
};
