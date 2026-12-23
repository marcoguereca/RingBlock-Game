import * as THREE from 'three';
import { boxMaker, prism, std } from '../kit';
import { bladeProfile, glowing, lipProfile } from '../parts';
import { cyl, wheelPair, type RivalKit } from './shared';

// Koi (la carpa): blanco con manchas naranjas, escamas en escalones, aletas, bigotes y cola.

const C = { white: 0xf2efe8, cream: 0xffc99a, orange: 0xf06a1f, black: 0x1b1d22, gold: 0xf2b134, silver: 0xb9bec7, blue: 0x2f7fc4 };

function body(): THREE.Group {
  const g = new THREE.Group();
  const box = boxMaker(g);
  const white = std(C.white);
  const cream = std(C.cream);
  const orange = std(C.orange);
  const black = std(C.black);
  const gold = std(C.gold, { metalness: 0.4, roughness: 0.4 });

  box(0.46, 0.04, 0.5, black, 0, 0.055, -0.06);
  box(0.46, 0.2, 0.46, white, 0, 0.175, -0.08);
  box(0.4, 0.06, 0.42, white, 0, 0.305, -0.08);
  box(0.3, 0.05, 0.36, white, 0, 0.36, -0.08);
  for (const s of [-1, 1]) box(0.09, 0.2, 0.2, white, s * 0.27, 0.175, 0.03);

  // Manchas de carpa.
  box(0.2, 0.014, 0.12, orange, -0.07, 0.39, 0.04);
  box(0.012, 0.12, 0.13, orange, 0.318, 0.2, 0.04);
  box(0.012, 0.09, 0.1, orange, -0.318, 0.23, -0.02);
  box(0.012, 0.06, 0.06, black, -0.318, 0.14, 0.08);
  box(0.09, 0.014, 0.1, black, 0.14, 0.336, -0.02);
  // Escamas: filas encontradas sobre el lomo.
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 3; i++) box(0.07, 0.018, 0.062, (row + i) % 2 ? orange : cream, (i - 1) * 0.085 + (row % 2) * 0.04 - 0.02, 0.394, -0.22 + row * 0.075);

  for (const s of [-1, 1]) {
    // Ojos grandes y altos, para que la cuchilla no los tape.
    box(0.1, 0.1, 0.07, white, s * 0.19, 0.345, 0.095);
    box(0.06, 0.06, 0.012, black, s * 0.19, 0.345, 0.133);
    box(0.022, 0.022, 0.012, white, s * 0.175, 0.36, 0.141);
    const barbel = box(0.022, 0.022, 0.1, gold, s * 0.17, 0.1, 0.17);
    barbel.rotation.y = s * 0.55;
    const fin = box(0.02, 0.09, 0.17, gold, s * 0.335, 0.335, -0.03); // aletas de los lados
    fin.rotation.x = -0.5;
  }
  box(0.12, 0.03, 0.012, orange, 0, 0.16, 0.156); // boca
  // Aleta del lomo y cola en abanico.
  prism(g, [[-0.27, 0.38], [0.04, 0.38], [-0.13, 0.54], [-0.3, 0.59]], 0.06, orange);
  prism(g, [[-0.31, 0.2], [-0.49, 0.48], [-0.42, 0.29], [-0.49, 0.12]], 0.055, orange);
  return g;
}

/** Aleta: dos motores plateados a la vista, con aletas azules. */
function motors(): THREE.Group {
  const g = new THREE.Group();
  const silver = std(C.silver, { metalness: 0.65, roughness: 0.3 });
  const blue = std(C.blue);
  const black = std(C.black);
  for (const s of [-1, 1]) {
    cyl(g, silver, 0.06, 0.12, 'z', [s * 0.12, 0.15, -0.36]);
    cyl(g, blue, 0.068, 0.028, 'z', [s * 0.12, 0.15, -0.34]);
    cyl(g, black, 0.022, 0.02, 'z', [s * 0.12, 0.15, -0.428]);
    prism(g, [[-0.32, 0.2], [-0.44, 0.29], [-0.41, 0.2]], 0.016, blue, s * 0.12);
  }
  return g;
}

/** Remolino: delgadas y blancas, con un remolino naranja. */
function wheels(): THREE.Group[] {
  const tire = std(C.black, { roughness: 0.95, flatShading: true });
  const white = std(C.white, { flatShading: true });
  const orange = std(C.orange);
  return wheelPair(0.3, 0.15, -0.2, (g) => {
    cyl(g, tire, 0.15, 0.064, 'x', [0, 0, 0], 12);
    cyl(g, white, 0.124, 0.07, 'x', [0, 0, 0], 12);
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3;
      const arm = boxMaker(g)(0.076, 0.03, 0.085, orange, 0, Math.sin(a) * 0.055, Math.cos(a) * 0.055);
      arm.rotation.x = -a + 0.7;
    }
    cyl(g, orange, 0.03, 0.08, 'x', [0, 0, 0], 8);
  });
}

/** Boca: una pala ancha y baja, con las esquinas redondeadas y labios naranjas. */
function centerBlade(): THREE.Group {
  const g = new THREE.Group();
  const silver = glowing(std(C.silver, { metalness: 0.55, roughness: 0.35 }), 0.5);
  const orange = std(C.orange);
  const white = std(C.white);
  prism(g, bladeProfile(0.12), 0.66, silver);
  prism(g, lipProfile(), 0.66, orange);
  for (const s of [-1, 1]) prism(g, bladeProfile(0.19), 0.09, orange, s * 0.285);
  boxMaker(g)(0.5, 0.035, 0.05, white, 0, 0.135, 0.245);
  return g;
}

export const koiKit: RivalKit = { body, motors, wheels, centerBlade };
