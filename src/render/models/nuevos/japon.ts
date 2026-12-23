import * as THREE from 'three';
import { boxMaker, prism, std } from '../kit';
import { ARM, bladeProfile, glowing, HINGE, HingedBlades, LENGTH, lipProfile } from '../parts';
import { blade, cyl, dark, metal, plate, sensors, shell, shoulders, spike, STEEL, wheelPair, wheels, type NewKit } from './shared';

// Japón: cada robot es un samurái con los colores de su nombre y un solo adorno que lo distingue.

// ---- Koi: blanco con manchas naranjas, aleta y cola (sin ojos).

const KOI = { white: 0xf2efe8, cream: 0xffc99a, orange: 0xf06a1f, black: 0x1b1d22, gold: 0xf2b134, blue: 0x2f7fc4 };

export const koi: NewKit = {
  body() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const white = std(KOI.white);
    const cream = std(KOI.cream);
    const orange = std(KOI.orange);
    const black = std(KOI.black);
    const gold = metal(KOI.gold);
    box(0.46, 0.04, 0.5, black, 0, 0.055, -0.06);
    box(0.46, 0.2, 0.46, white, 0, 0.175, -0.08);
    box(0.42, 0.05, 0.42, white, 0, 0.3, -0.08);
    for (const s of [-1, 1]) box(0.09, 0.2, 0.2, white, s * 0.27, 0.175, 0.03);
    box(0.2, 0.014, 0.12, orange, -0.07, 0.33, 0.04);
    box(0.012, 0.12, 0.13, orange, 0.318, 0.2, 0.04);
    box(0.012, 0.09, 0.1, orange, -0.318, 0.22, -0.02);
    box(0.012, 0.06, 0.06, black, -0.318, 0.13, 0.08);
    box(0.09, 0.014, 0.1, black, 0.14, 0.33, -0.02);
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 3; i++) box(0.07, 0.018, 0.062, (row + i) % 2 ? orange : cream, (i - 1) * 0.085 + (row % 2) * 0.04 - 0.02, 0.333, -0.22 + row * 0.075);
    for (const s of [-1, 1]) {
      const barbel = box(0.022, 0.022, 0.1, gold, s * 0.17, 0.1, 0.17);
      barbel.rotation.y = s * 0.55;
      box(0.02, 0.07, 0.17, gold, s * 0.335, 0.3, -0.03).rotation.x = -0.45;
    }
    box(0.12, 0.03, 0.012, orange, 0, 0.19, 0.156);
    sensors(g);
    prism(g, [[-0.27, 0.32], [0.04, 0.32], [-0.13, 0.46], [-0.3, 0.51]], 0.06, orange);
    prism(g, [[-0.31, 0.19], [-0.49, 0.43], [-0.42, 0.27], [-0.49, 0.11]], 0.055, orange);
    return g;
  },
  motors() {
    const g = new THREE.Group();
    const silver = metal(STEEL);
    const blue = std(KOI.blue);
    const black = dark();
    for (const s of [-1, 1]) {
      cyl(g, silver, 0.06, 0.12, 'z', [s * 0.12, 0.15, -0.36]);
      cyl(g, blue, 0.068, 0.028, 'z', [s * 0.12, 0.15, -0.34]);
      cyl(g, black, 0.022, 0.02, 'z', [s * 0.12, 0.15, -0.428]);
    }
    return g;
  },
  wheels() {
    const white = std(KOI.white, { flatShading: true });
    const orange = std(KOI.orange);
    return wheels(white, (g) => {
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI * 2) / 3;
        boxMaker(g)(0.092, 0.03, 0.085, orange, 0, Math.sin(a) * 0.055, Math.cos(a) * 0.055).rotation.x = -a + 0.7;
      }
      cyl(g, orange, 0.03, 0.096, 'x', [0, 0, 0], 8);
    });
  },
  centerBlade() {
    const g = new THREE.Group();
    const silver = glowing(metal(STEEL), 0.5);
    const orange = std(KOI.orange);
    blade(g, silver, orange, 0.11);
    for (const s of [-1, 1]) prism(g, bladeProfile(0.165), 0.09, orange, s * 0.285);
    return g;
  },
};

// ---- Tanuki: armadura café, casco redondo con una hoja de adorno, tambor y orugas.

const TAN = { brown: 0x9a6536, deep: 0x6b4022, cream: 0xecd9ab, mask: 0x1d1a18, leaf: 0x52b53c, vein: 0x2c7a26, red: 0xb8432f, iron: 0x5a5d64 };

export const tanuki: NewKit = {
  body() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const brown = std(TAN.brown);
    const deep = std(TAN.deep);
    const cream = std(TAN.cream);
    shell(g, brown, deep);
    box(0.47, 0.075, 0.012, std(TAN.mask), 0, 0.2, 0.152); // antifaz
    sensors(g);
    box(0.3, 0.02, 0.3, cream, 0, 0.355, -0.11);
    box(0.28, 0.065, 0.28, brown, 0, 0.395, -0.11);
    box(0.18, 0.05, 0.18, brown, 0, 0.45, -0.11);
    plate(g, std(TAN.leaf), [[0, 0.36], [0.095, 0.45], [0.065, 0.54], [0, 0.61], [-0.065, 0.54], [-0.095, 0.45]], 0.026, 'xy', 0.05);
    box(0.016, 0.2, 0.01, std(TAN.vein), 0, 0.475, 0.066);
    shoulders(g, deep, cream);
    return g;
  },
  motors() {
    const g = new THREE.Group();
    const red = std(TAN.red);
    const cream = std(TAN.cream);
    cyl(g, red, 0.09, 0.3, 'x', [0, 0.13, -0.38], 12);
    cyl(g, cream, 0.076, 0.32, 'x', [0, 0.13, -0.38], 12);
    for (let i = 0; i < 4; i++) boxMaker(g)(0.014, 0.165, 0.014, cream, -0.09 + i * 0.06, 0.13, -0.472).rotation.z = (i % 2 ? 1 : -1) * 0.3;
    return g;
  },
  wheels() {
    const iron = metal(TAN.iron);
    const cream = std(TAN.cream);
    const build = (g: THREE.Group) => {
      cyl(g, iron, 0.058, 0.108, 'x', [0, 0, 0], 8);
      boxMaker(g)(0.116, 0.02, 0.09, cream, 0, 0, 0);
    };
    return [-0.09, -0.29].flatMap((z) => wheelPair(0.285, 0.082, z, build));
  },
  wheelFrame() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const belt = std(TAN.mask, { roughness: 0.95 });
    const tread = std(TAN.iron, { roughness: 0.8 });
    for (const s of [-1, 1]) {
      const x = s * 0.285;
      for (const y of [0.014, 0.156]) box(0.1, 0.026, 0.25, belt, x, y, -0.19);
      for (const z of [-0.045, -0.335]) box(0.1, 0.15, 0.04, belt, x, 0.085, z);
      for (let i = 0; i < 5; i++) for (const y of [0.172, 0.006]) box(0.112, 0.012, 0.024, tread, x, y, -0.29 + i * 0.05);
    }
    return g;
  },
  centerBlade() {
    const g = new THREE.Group();
    const cream = glowing(std(TAN.cream, { roughness: 0.5 }), 0.5);
    const brown = std(TAN.brown);
    prism(g, [[0.2, 0.004], [0.45, 0.004], [0.45, 0.045], [0.41, 0.12], [0.34, 0.18], [0.2, 0.21]], 0.66, cream);
    prism(g, lipProfile(), 0.66, std(TAN.deep));
    // Un escudo redondeado en medio.
    boxMaker(g)(0.12, 0.085, 0.02, brown, 0, 0.125, 0.41).rotation.x = -0.72;
    boxMaker(g)(0.085, 0.12, 0.022, brown, 0, 0.125, 0.41).rotation.x = -0.72;
    return g;
  },
};

// ---- Kitsune: rojo, dos puntas como orejas, estandarte en la espalda y fuego azul.

const KIT = { red: 0xd93a2b, white: 0xf4f0e8, gold: 0xf2b632, flame: 0x63d6ff };

export const kitsune: NewKit = {
  body() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const red = std(KIT.red);
    const white = std(KIT.white);
    const black = dark();
    shell(g, red, red);
    box(0.47, 0.06, 0.012, white, 0, 0.11, 0.152);
    box(0.09, 0.012, 0.3, white, 0, 0.348, -0.01);
    sensors(g);
    for (const s of [-1, 1]) {
      spike(g, white, 0.075, 0.2, [s * 0.17, 0.445, 0.08]);
      spike(g, red, 0.038, 0.075, [s * 0.17, 0.51, 0.08]);
    }
    // Estandarte de samurái.
    box(0.022, 0.34, 0.022, black, -0.03, 0.51, -0.27);
    box(0.17, 0.2, 0.012, white, 0.066, 0.57, -0.27);
    box(0.08, 0.08, 0.018, red, 0.066, 0.57, -0.27).rotation.z = Math.PI / 4;
    return g;
  },
  motors() {
    const g = new THREE.Group();
    const black = dark();
    const flame = std(KIT.flame, { emissive: KIT.flame, emissiveIntensity: 1.1 });
    for (const s of [-1, 1]) {
      cyl(g, black, 0.056, 0.1, 'z', [s * 0.13, 0.125, -0.35]);
      boxMaker(g)(0.062, 0.062, 0.05, flame, s * 0.13, 0.125, -0.42).rotation.z = Math.PI / 4;
      boxMaker(g)(0.036, 0.036, 0.05, flame, s * 0.13, 0.125, -0.465);
    }
    return g;
  },
  wheels() {
    const white = std(KIT.white);
    return wheels(std(KIT.red, { flatShading: true }), (g) => {
      boxMaker(g)(0.094, 0.07, 0.07, white, 0, 0, 0).rotation.x = Math.PI / 4;
    });
  },
  centerBlade() {
    const g = new THREE.Group();
    const bone = glowing(metal(KIT.white), 0.5);
    plate(g, bone, [[-0.33, 0.19], [0.33, 0.19], [0.33, 0.3], [0, 0.485], [-0.33, 0.3]], 0.055, 'xz', 0.004);
    plate(g, std(KIT.red), [[-0.25, 0.19], [0.25, 0.19], [0, 0.37]], 0.055, 'xz', 0.059);
    return g;
  },
};

// ---- Saru: armadura café, careta roja y una media luna dorada.

const SAR = { fur: 0x8b6a4a, deep: 0x4d3826, red: 0xd5483a, gold: 0xf2c14e, face: 0xecc9a0 };

export const saru: NewKit = {
  body() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const fur = std(SAR.fur, { roughness: 0.9 });
    const deep = std(SAR.deep, { roughness: 0.9 });
    const red = std(SAR.red);
    const gold = metal(SAR.gold);
    const black = dark();
    shell(g, fur, deep);
    box(0.34, 0.11, 0.022, red, 0, 0.175, 0.158); // careta
    for (const y of [0.15, 0.185]) box(0.2, 0.014, 0.008, black, 0, y, 0.172);
    sensors(g);
    box(0.08, 0.07, 0.045, gold, 0, 0.38, 0.09);
    plate(g, gold, [[-0.21, 0.6], [-0.18, 0.49], [-0.1, 0.415], [0, 0.39], [0.1, 0.415], [0.18, 0.49], [0.21, 0.6], [0.125, 0.51], [0.065, 0.465], [0, 0.45], [-0.065, 0.465], [-0.125, 0.51]], 0.028, 'xy', 0.09);
    shoulders(g, deep, gold);
    return g;
  },
  motors() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const black = dark();
    const gold = metal(SAR.gold);
    for (const s of [-1, 1]) {
      box(0.14, 0.1, 0.1, black, s * 0.13, 0.13, -0.355);
      cyl(g, gold, 0.058, 0.028, 'z', [s * 0.13, 0.13, -0.418], 8);
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        box(0.026, 0.026, 0.028, gold, s * 0.13 + Math.cos(a) * 0.065, 0.13 + Math.sin(a) * 0.065, -0.418).rotation.z = a;
      }
    }
    return g;
  },
  wheels() {
    const claw = std(SAR.face);
    return wheels(std(SAR.fur, { flatShading: true }), (g) => {
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        boxMaker(g)(0.096, 0.028, 0.036, claw, 0, Math.sin(a) * 0.105, Math.cos(a) * 0.105).rotation.x = -a;
      }
    });
  },
  centerBlade() {
    const g = new THREE.Group();
    const fur = glowing(std(SAR.fur, { metalness: 0.3, roughness: 0.45 }), 0.5);
    blade(g, fur, metal(SAR.gold), 0.15);
    const face = std(SAR.face);
    for (const s of [-1, 1]) boxMaker(g)(0.15, 0.11, 0.022, face, s * 0.18, 0.095, 0.395).rotation.x = -0.71;
    return g;
  },
};

// ---- Ryu: verde y oro, cuernos de casco, la cabeza del dragón en la tapa y alas.

const RYU = { green: 0x1f8a5b, deep: 0x11503a, gold: 0xf2c14e, red: 0xc22d2d, ivory: 0xf1ead2 };

/** Cabeza de dragón: cuerno, ojo, hocico y boca abierta (arriba = hacia atrás del robot). */
const DRAGON = ['#.......', '.##.....', '.#####..', '##.#####', '########', '####....', '.##.####', '##..###.'];

export const ryu: NewKit = {
  body() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const green = std(RYU.green);
    const deep = std(RYU.deep);
    const gold = metal(RYU.gold);
    const red = std(RYU.red);
    shell(g, green, deep);
    sensors(g);
    box(0.24, 0.012, 0.22, gold, 0, 0.35, -0.12);
    box(0.212, 0.014, 0.19, red, 0, 0.354, -0.12);
    DRAGON.forEach((row, r) =>
      [...row].forEach((cell, c) => {
        if (cell === '#') box(0.022, 0.016, 0.022, gold, (c - 3.5) * 0.023, 0.362, -0.2 + r * 0.023);
      }),
    );
    box(0.075, 0.075, 0.045, red, 0, 0.38, 0.095);
    for (const s of [-1, 1]) {
      box(0.045, 0.15, 0.04, gold, s * 0.085, 0.43, 0.095).rotation.z = -s * 0.55;
      box(0.038, 0.12, 0.035, gold, s * 0.145, 0.54, 0.095).rotation.z = -s * 0.15;
    }
    box(0.06, 0.13, 0.06, red, 0, 0.41, -0.29);
    shoulders(g, deep, gold);
    return g;
  },
  motors() {
    const g = new THREE.Group();
    const bolt = std(RYU.gold, { emissive: 0xffd23f, emissiveIntensity: 0.8 });
    const black = dark();
    for (const s of [-1, 1]) {
      const x = s * 0.125;
      boxMaker(g)(0.15, 0.13, 0.11, black, x, 0.14, -0.355);
      plate(g, bolt, [[x + 0.012, 0.215], [x - 0.042, 0.135], [x - 0.006, 0.135], [x - 0.022, 0.068], [x + 0.048, 0.155], [x + 0.01, 0.155]], 0.016, 'xy', -0.416);
    }
    return g;
  },
  wheels() {
    const cloud = std(0xe8eef4, { roughness: 0.85, flatShading: true });
    const gold = metal(RYU.gold);
    return wheelPair(0.29, 0.155, -0.2, (g) => {
      cyl(g, cloud, 0.115, 0.074, 'x', [0, 0, 0], 8);
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        cyl(g, cloud, 0.047, 0.084, 'x', [0, Math.sin(a) * 0.107, Math.cos(a) * 0.107], 7);
      }
      cyl(g, gold, 0.052, 0.094, 'x', [0, 0, 0], 8);
    });
  },
  centerBlade() {
    const g = new THREE.Group();
    const deep = glowing(std(RYU.deep, { metalness: 0.4, roughness: 0.4 }), 0.5);
    blade(g, deep, metal(RYU.gold), 0.11);
    const ivory = std(RYU.ivory);
    for (let i = -2; i <= 2; i++) spike(g, ivory, 0.038, 0.08, [i * 0.135, 0.135, 0.34]);
    return g;
  },
  /** Alas: la base empuja como cualquier cuchilla; encima, la membrana roja con sus huesos. */
  sideBlades() {
    return new HingedBlades(HINGE, (s, g) => {
      const deep = std(RYU.deep, { metalness: 0.4, roughness: 0.4 });
      const gold = metal(RYU.gold);
      const y0 = -HINGE.y;
      const middle = s * (ARM + LENGTH / 2);
      prism(g, bladeProfile(0.06, y0), LENGTH, deep, middle);
      prism(g, lipProfile(y0), LENGTH, gold, middle);
      const membrane: [number, number][] = [[0, 0.05], [LENGTH, 0.05], [LENGTH, 0.245], [0.5, 0.11], [0.38, 0.215], [0.22, 0.09], [0, 0.13]];
      plate(g, std(RYU.red, { roughness: 0.55 }), membrane.map(([x, y]) => [s * (ARM + x), y0 + y]), 0.03, 'xy', 0.27);
      for (const [x, y] of [[LENGTH - 0.01, 0.245], [0.38, 0.215]]) {
        const dx = s * (x - 0.02);
        const bone = boxMaker(g)(Math.hypot(dx, y - 0.08), 0.022, 0.05, gold, s * (ARM + (x + 0.02) / 2), y0 + (y + 0.08) / 2, 0.27);
        bone.rotation.z = Math.atan2(y - 0.08, dx);
      }
      boxMaker(g)(ARM + 0.14, 0.065, 0.045, deep, s * ((ARM + 0.14) / 2), -0.055, 0.175);
    });
  },
};
