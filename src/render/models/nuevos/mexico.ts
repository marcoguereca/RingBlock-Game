import * as THREE from 'three';
import { boxMaker, prism, std } from '../kit';
import { ARM, bladeProfile, glowing, HINGE, HingedBlades, LENGTH, lipProfile } from '../parts';
import { blade, BRASS, cyl, dark, metal, motorPair, plate, sensors, shell, spike, STEEL, WOOD, wheels, type NewKit } from './shared';

// México: guerreros inspirados en el México prehispánico (como los guerreros jaguar y coyote), con
// colores vivos. Cada uno lleva la cabeza y los rasgos de su animal bien visibles.
// Sin sombreros, sarapes ni carrilleras: pueden leerse como estereotipos.

const BLACK = 0x14151a;

/** Ojos grandes con pupila, a los lados del frente de la cabeza. */
function eyes(g: THREE.Object3D, dx: number, y: number, z: number, size: number, iris: THREE.Material = std(0xf6f3ea)): void {
  const box = boxMaker(g);
  const pupil = std(BLACK);
  for (const s of [-1, 1]) {
    box(size, size, 0.02, iris, s * dx, y, z);
    box(size * 0.5, size * 0.65, 0.014, pupil, s * (dx - 0.006), y - 0.003, z + 0.013);
  }
}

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

// ---- Axolotl: cabeza ancha, tres branquias grandes por lado, sonrisa y aleta.

export const axolotl: NewKit = {
  body() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const pink = std(0xf593b4);
    const soft = std(0xfbb6cc);
    const gill = std(0xd42a6c);
    const tip = std(0xff5c9a, { emissive: 0xd42a6c, emissiveIntensity: 0.25 });
    const black = std(BLACK);
    shell(g, pink, soft);
    sensors(g);
    box(0.4, 0.16, 0.22, pink, 0, 0.425, 0);
    box(0.32, 0.04, 0.2, pink, 0, 0.52, -0.01);
    for (const s of [-1, 1]) {
      box(0.048, 0.048, 0.016, black, s * 0.135, 0.46, 0.116); // ojitos muy separados
      box(0.014, 0.014, 0.008, std(0xffffff), s * 0.126, 0.47, 0.127);
      box(0.055, 0.028, 0.008, gill, s * 0.15, 0.405, 0.113); // cachetes
      box(0.03, 0.016, 0.01, black, s * 0.078, 0.408, 0.116); // comisuras de la sonrisa
      // Branquias: tres plumeros que salen de cada lado de la cabeza.
      [0.8, 0.28, -0.18].forEach((a, k) => {
        const z = -0.01 - k * 0.04;
        const y = 0.45 + (1 - k) * 0.03;
        const at = (d: number) => [s * (0.19 + Math.cos(a) * d), y + Math.sin(a) * d, z] as const;
        const [mx, my, mz] = at(0.075);
        box(0.15, 0.036, 0.036, gill, mx, my, mz).rotation.z = s * a;
        for (const d of [0.08, 0.15]) {
          const [tx, ty, tz] = at(d);
          box(0.05, 0.085, 0.032, tip, tx, ty, tz).rotation.z = s * a;
        }
      });
    }
    box(0.13, 0.016, 0.01, black, 0, 0.393, 0.116);
    prism(g, [[-0.28, 0.34], [-0.49, 0.36], [-0.5, 0.53], [-0.4, 0.57], [-0.28, 0.45]], 0.045, gill); // aleta
    return g;
  },
  motors() {
    const g = new THREE.Group();
    motorPair(g, std(0xd42a6c), metal(STEEL));
    return g;
  },
  wheels() {
    const flower = std(0xf593b4);
    return wheels(std(0x2e8b57, { flatShading: true }), (g) => {
      boxMaker(g)(0.096, 0.15, 0.035, flower, 0, 0, 0);
      boxMaker(g)(0.096, 0.035, 0.15, flower, 0, 0, 0);
      cyl(g, std(BRASS), 0.03, 0.104, 'x', [0, 0, 0], 8);
    });
  },
  centerBlade() {
    const g = new THREE.Group();
    const teal = glowing(metal(0x1c9a94), 0.5);
    const pink = std(0xf593b4);
    blade(g, teal, pink, 0.09);
    for (const s of [-1, 1]) prism(g, bladeProfile(0.19), 0.12, teal, s * 0.27);
    return g;
  },
};

// ---- Colibrí: pico larguísimo, garganta magenta, alas abiertas y cola en tijera.

export const colibri: NewKit = {
  body() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const teal = std(0x12a8a0, { metalness: 0.35, roughness: 0.4 });
    const green = std(0x35c46a, { metalness: 0.35, roughness: 0.4 });
    const magenta = std(0xe0287e, { emissive: 0xe0287e, emissiveIntensity: 0.2 });
    shell(g, teal, green);
    sensors(g);
    box(0.2, 0.17, 0.18, teal, 0, 0.47, 0.01);
    box(0.15, 0.05, 0.15, green, 0, 0.575, 0);
    box(0.2, 0.09, 0.022, magenta, 0, 0.405, 0.106); // garganta
    eyes(g, 0.066, 0.508, 0.108, 0.058);
    box(0.05, 0.05, 0.17, std(BLACK), 0, 0.466, 0.175); // pico
    box(0.032, 0.032, 0.2, std(BLACK), 0, 0.46, 0.355);
    const wing: [number, number][] = [[0.05, 0.31], [-0.1, 0.4], [-0.46, 0.73], [-0.35, 0.55], [-0.47, 0.54], [-0.3, 0.42], [-0.38, 0.37], [-0.14, 0.24]];
    for (const s of [-1, 1]) {
      prism(g, wing, 0.03, teal, s * 0.36);
      prism(g, wing.map(([z, y]) => [-0.03 + (z + 0.03) * 0.62, 0.31 + (y - 0.31) * 0.62]), 0.042, magenta, s * 0.363);
      const tail = box(0.06, 0.022, 0.2, green, s * 0.06, 0.39, -0.39);
      tail.rotation.set(0.3, s * 0.35, 0);
    }
    return g;
  },
  motors() {
    const g = new THREE.Group();
    const silver = metal(STEEL);
    const magenta = std(0xe0287e);
    for (const s of [-1, 1]) {
      cyl(g, silver, 0.045, 0.13, 'z', [s * 0.12, 0.15, -0.37]);
      boxMaker(g)(0.15, 0.028, 0.012, magenta, s * 0.12, 0.15, -0.442);
      boxMaker(g)(0.028, 0.15, 0.012, magenta, s * 0.12, 0.15, -0.444);
    }
    return g;
  },
  wheels() {
    const petal = std(0xe0287e);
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
  sideBlades: () => feathers([0x12a8a0, 0x35c46a, 0xe0287e], 0.19),
};

// ---- Coyote: orejas grandes, hocico largo, ojos ámbar y cola esponjada.

export const coyote: NewKit = {
  body() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const fur = std(0xb98b57, { roughness: 0.9 });
    const cream = std(0xefdfba);
    const deep = std(0x4a3426);
    const turquoise = std(0x1fb5ad);
    const red = std(0xc0392b);
    shell(g, fur, fur);
    sensors(g);
    box(0.622, 0.008, 0.05, turquoise, 0, 0.349, -0.19); // franjas de guerrero
    box(0.622, 0.008, 0.035, red, 0, 0.349, -0.26);
    box(0.28, 0.17, 0.18, fur, 0, 0.445, -0.01);
    box(0.15, 0.085, 0.15, cream, 0, 0.405, 0.15); // hocico
    box(0.1, 0.035, 0.13, fur, 0, 0.462, 0.14);
    box(0.07, 0.05, 0.035, std(BLACK), 0, 0.452, 0.232); // nariz
    const amber = std(0xffc83d, { emissive: 0xffa51e, emissiveIntensity: 0.5 });
    for (const s of [-1, 1]) {
      box(0.065, 0.04, 0.018, amber, s * 0.088, 0.497, 0.084).rotation.z = s * 0.35;
      box(0.018, 0.032, 0.01, std(BLACK), s * 0.082, 0.496, 0.096);
      spike(g, fur, 0.088, 0.2, [s * 0.11, 0.62, -0.02]); // orejas
      spike(g, deep, 0.042, 0.11, [s * 0.11, 0.6, 0.018]);
      box(0.045, 0.09, 0.11, cream, s * 0.158, 0.405, 0.02); // pelo de las mejillas
    }
    [[0.085, 0.38, -0.3], [0.12, 0.44, -0.36], [0.13, 0.52, -0.4], [0.1, 0.6, -0.42]].forEach(([size, y, z], k) => box(size, size, 0.09, k === 3 ? deep : fur, 0, y, z));
    return g;
  },
  motors() {
    const g = new THREE.Group();
    const black = dark();
    const turquoise = metal(0x1fb5ad);
    for (const s of [-1, 1]) {
      cyl(g, black, 0.05, 0.14, 'z', [s * 0.12, 0.14, -0.375]);
      cyl(g, turquoise, 0.058, 0.026, 'z', [s * 0.12, 0.14, -0.445]);
    }
    return g;
  },
  wheels() {
    const turquoise = std(0x1fb5ad);
    return wheels(std(0x4a3426, { flatShading: true }), (g) => {
      cyl(g, turquoise, 0.078, 0.094, 'x', [0, 0, 0], 10);
      boxMaker(g)(0.102, 0.07, 0.07, std(0xc0392b), 0, 0, 0).rotation.x = Math.PI / 4;
    });
  },
  centerBlade() {
    const g = new THREE.Group();
    const stone = glowing(metal(0xe6d3a8), 0.5);
    blade(g, stone, std(0x4a3426), 0.14);
    // Greca escalonada sobre la cara inclinada de la pala.
    const greca = new THREE.Group();
    const box = boxMaker(greca);
    const red = std(0xc0392b);
    for (let i = 0; i < 4; i++) {
      const x = -0.29 + i * 0.155;
      box(0.11, 0.022, 0.012, red, x + 0.055, -0.042, 0);
      box(0.022, 0.084, 0.012, red, x + 0.099, -0.011, 0);
      box(0.075, 0.022, 0.012, red, x + 0.072, 0.031, 0);
      box(0.022, 0.04, 0.012, red, x + 0.046, 0.011, 0);
    }
    greca.rotation.x = -0.714;
    greca.position.set(0, 0.084, 0.403);
    g.add(greca);
    return g;
  },
};

// ---- Quetzal: copete redondo, pico amarillo, pecho rojo y la cola larguísima.

export const quetzal: NewKit = {
  body() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const green = std(0x109a58, { metalness: 0.3, roughness: 0.45 });
    const emerald = std(0x2fe09a, { metalness: 0.3, roughness: 0.4, emissive: 0x0f7a4c, emissiveIntensity: 0.2 });
    const red = std(0xd42a2a);
    const yellow = std(0xf7bd2b);
    shell(g, green, green);
    sensors(g);
    box(0.3, 0.1, 0.014, red, 0, 0.17, 0.156); // pecho
    box(0.22, 0.17, 0.18, green, 0, 0.445, 0.02);
    box(0.19, 0.07, 0.022, red, 0, 0.385, 0.116);
    box(0.09, 0.075, 0.2, emerald, 0, 0.565, 0.01); // copete
    box(0.075, 0.055, 0.15, emerald, 0, 0.625, 0.02);
    box(0.06, 0.035, 0.09, emerald, 0, 0.668, 0.03);
    eyes(g, 0.07, 0.482, 0.118, 0.052, yellow);
    box(0.07, 0.055, 0.08, yellow, 0, 0.44, 0.15);
    box(0.038, 0.032, 0.045, yellow, 0, 0.428, 0.205);
    // Cola larguísima: sale del lomo y cae por detrás hasta casi el piso.
    const ribbon: [number, number][] = [[-0.14, 0.35], [-0.3, 0.55], [-0.43, 0.58], [-0.505, 0.45], [-0.505, 0.03], [-0.44, 0.03], [-0.45, 0.42], [-0.4, 0.5], [-0.33, 0.47], [-0.26, 0.35]];
    prism(g, ribbon, 0.075, emerald, -0.045);
    prism(g, ribbon.map(([z, y]) => [z * 0.985, y === 0.03 ? 0.14 : y - 0.012]), 0.075, green, 0.045);
    for (const s of [-1, 1]) box(0.06, 0.02, 0.2, emerald, s * 0.25, 0.356, -0.09).rotation.y = -s * 0.25; // plumas de las alas
    return g;
  },
  motors() {
    const g = new THREE.Group();
    motorPair(g, std(0x109a58), metal(BRASS));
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
  sideBlades: () => feathers([0x109a58, 0x2fe09a, 0x109a58], 0.24),
};

// ---- Jaguar: el jefe. Cabeza grande con colmillos, ojos verdes, manchas, cola y garras.

const JAG = { gold: 0xf0a92c, spot: 0x1d1c22, cream: 0xf6efd8, jade: 0x2bc48a };

export const jaguar: NewKit = {
  body() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const gold = std(JAG.gold);
    const spot = std(JAG.spot);
    const cream = std(JAG.cream);
    const ivory = std(0xfffaf0);
    shell(g, gold, gold);
    sensors(g);
    // Rosetas: mancha negra con el centro dorado.
    for (const [x, z] of [[-0.24, 0.07], [0.24, 0.05], [-0.25, -0.16], [0.25, -0.18], [-0.12, -0.24], [0.11, -0.26]]) {
      box(0.075, 0.008, 0.065, spot, x, 0.349, z);
      box(0.03, 0.01, 0.026, gold, x + 0.006, 0.351, z);
    }
    for (const s of [-1, 1])
      for (const [y, z] of [[0.21, 0.07], [0.13, 0.02], [0.2, -0.04]]) box(0.008, 0.04, 0.048, spot, s * 0.322, y, z);
    box(0.37, 0.035, 0.22, std(JAG.jade, { metalness: 0.3 }), 0, 0.362, -0.01); // collar de jade
    box(0.34, 0.2, 0.2, gold, 0, 0.475, -0.01);
    box(0.19, 0.085, 0.08, cream, 0, 0.428, 0.12); // hocico
    box(0.08, 0.038, 0.024, spot, 0, 0.466, 0.166); // nariz
    box(0.15, 0.036, 0.014, std(0x8c1f1f), 0, 0.392, 0.158); // boca
    for (const s of [-1, 1]) spike(g, ivory, 0.026, 0.065, [s * 0.055, 0.382, 0.168]).rotation.x = Math.PI;
    const green = std(0x6dff8a, { emissive: 0x2ecf55, emissiveIntensity: 0.6 });
    for (const s of [-1, 1]) {
      box(0.07, 0.048, 0.018, green, s * 0.097, 0.515, 0.094);
      box(0.016, 0.048, 0.01, spot, s * 0.092, 0.515, 0.106);
      box(0.09, 0.012, 0.014, spot, s * 0.097, 0.547, 0.094).rotation.z = s * 0.25; // ceño
      box(0.1, 0.09, 0.06, gold, s * 0.13, 0.61, -0.03); // orejas redondas
      box(0.05, 0.045, 0.012, spot, s * 0.13, 0.605, 0.004);
    }
    for (const [x, y] of [[0, 0.555], [-0.035, 0.535], [0.035, 0.535]]) box(0.024, 0.02, 0.008, spot, x, y, 0.093);
    // Cola que se enrosca hacia arriba.
    [[0.37, -0.34], [0.4, -0.41], [0.46, -0.455], [0.54, -0.46], [0.6, -0.42]].forEach(([y, z], k) => box(0.065, 0.065, 0.075, k % 2 || k === 4 ? spot : gold, 0, y, z));
    return g;
  },
  motors() {
    const g = new THREE.Group();
    const jade = metal(JAG.jade);
    const black = dark();
    for (const s of [-1, 1]) {
      cyl(g, black, 0.066, 0.13, 'z', [s * 0.13, 0.145, -0.37]);
      cyl(g, jade, 0.074, 0.03, 'z', [s * 0.13, 0.145, -0.37]);
      cyl(g, jade, 0.034, 0.022, 'z', [s * 0.13, 0.145, -0.444]);
    }
    return g;
  },
  wheels() {
    const gold = metal(BRASS);
    return wheels(
      std(JAG.spot, { flatShading: true }),
      (g) => {
        cyl(g, gold, 0.06, 0.1, 'x', [0, 0, 0], 10);
        for (let k = 0; k < 4; k++) boxMaker(g)(0.096, 0.22, 0.028, gold, 0, 0, 0).rotation.x = (k * Math.PI) / 4;
      },
      0.16,
    );
  },
  centerBlade() {
    const g = new THREE.Group();
    const black = glowing(metal(0x2a2930), 0.5);
    blade(g, black, metal(BRASS), 0.1);
    const gold = std(JAG.gold);
    const ivory = std(0xfffaf0);
    for (const s of [-1, 1]) {
      boxMaker(g)(0.19, 0.075, 0.13, gold, s * 0.21, 0.125, 0.31); // zarpas
      for (let i = -1; i <= 1; i++) spike(g, ivory, 0.028, 0.095, [s * 0.21 + i * 0.062, 0.115, 0.415]).rotation.x = Math.PI / 2.1;
    }
    return g;
  },
};
