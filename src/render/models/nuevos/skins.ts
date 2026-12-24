import * as THREE from 'three';
import type { SkinId } from '../../../data/skins';
import { boxMaker, prism, std } from '../kit';
import { ARM, bladeProfile, HINGE, HingedBlades, LENGTH, lipProfile } from '../parts';
import { blade, cyl, dark, metal, motorPair, sensors, shell, STEEL, WOOD, wheels, type NewKit } from './shared';

// Las tres skins del reto semanal (versión 1.7): explorador polar, pirata y astronauta. Piezas de
// bloques con las mismas medidas que las demás, para montarlas en cualquier robot.

const WHITE = 0xf4f7fb;
const BLUE = 0x2f6fd0;
const ICE = 0x8fd0f2;
const CREAM = 0xf6efe0;
const ORANGE = 0xf07a1a;
const GOLD = 0xe5b53a;
const INK = 0x14151a;

/** Cuchillas laterales de una skin: hoja inclinada y unos bloques que la adornan. */
function sides(main: number, edge: number, deco: number): () => HingedBlades {
  return () =>
    new HingedBlades(HINGE, (s, g) => {
      const y0 = -HINGE.y;
      const base = std(main, { metalness: 0.3, roughness: 0.45 });
      const middle = s * (ARM + LENGTH / 2);
      prism(g, bladeProfile(0.08, y0), LENGTH, base, middle);
      prism(g, lipProfile(y0), LENGTH, metal(edge), middle);
      for (const d of [0.1, 0.33, 0.56]) boxMaker(g)(0.09, 0.07, 0.07, std(deco), s * (ARM + d), y0 + 0.11, 0.27);
      boxMaker(g)(ARM + 0.14, 0.065, 0.045, base, s * ((ARM + 0.14) / 2), -0.055, 0.175);
    });
}

const group = (draw: (g: THREE.Group, box: ReturnType<typeof boxMaker>) => void) => () => {
  const g = new THREE.Group();
  draw(g, boxMaker(g));
  return g;
};

const polar: NewKit = {
  body: group((g, box) => {
    shell(g, std(WHITE), std(BLUE));
    sensors(g);
    // Capucha con orilla de peluche y gogles.
    box(0.4, 0.16, 0.26, std(WHITE), 0, 0.43, -0.06);
    for (let i = 0; i < 6; i++) box(0.07, 0.07, 0.07, std(CREAM), -0.18 + i * 0.072, 0.52, 0.06);
    for (const x of [-0.085, 0.085]) box(0.1, 0.06, 0.02, std(ICE, { emissive: ICE, emissiveIntensity: 0.3 }), x, 0.43, 0.08);
    box(0.02, 0.2, 0.02, metal(STEEL), -0.17, 0.62, -0.18);
    box(0.11, 0.07, 0.015, std(0xd8432f), -0.11, 0.69, -0.18);
  }),
  motors: group((g) => motorPair(g, std(ORANGE), metal(STEEL))),
  wheels: () =>
    wheels(std(ICE, { flatShading: true }), (g) => {
      for (const [y, z] of [[0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]]) boxMaker(g)(0.1, 0.05, 0.05, metal(STEEL), 0, y, z);
    }),
  centerBlade: group((g) => blade(g, metal(WHITE), metal(BLUE), 0.1)),
  sideBlades: sides(WHITE, BLUE, ICE),
};

const pirata: NewKit = {
  body: group((g, box) => {
    shell(g, std(WOOD), std(0x5a3a1c));
    sensors(g);
    // Sombrero con insignia y mástil con bandera.
    box(0.46, 0.04, 0.26, std(INK), 0, 0.37, -0.04);
    box(0.26, 0.13, 0.2, std(INK), 0, 0.45, -0.05);
    box(0.08, 0.06, 0.012, std(CREAM), 0, 0.46, 0.056);
    for (const x of [-0.02, 0.02]) box(0.018, 0.018, 0.008, std(INK), x, 0.47, 0.064);
    box(0.27, 0.03, 0.21, std(GOLD), 0, 0.4, -0.05);
    box(0.02, 0.3, 0.02, std(0x5a3a1c), 0.18, 0.5, -0.24);
    box(0.13, 0.09, 0.015, std(0xd8432f), 0.11, 0.6, -0.24);
  }),
  motors: group((g, box) => {
    for (const s of [-1, 1]) {
      cyl(g, std(WOOD), 0.065, 0.11, 'z', [s * 0.125, 0.15, -0.36], 8);
      for (const z of [-0.33, -0.39]) cyl(g, metal(GOLD), 0.068, 0.014, 'z', [s * 0.125, 0.15, z], 8);
      box(0.03, 0.03, 0.02, std(INK), s * 0.125, 0.15, -0.425);
    }
  }),
  wheels: () =>
    wheels(std(GOLD, { flatShading: true }), (g) => {
      boxMaker(g)(0.098, 0.34, 0.03, std(WOOD), 0, 0, 0);
      boxMaker(g)(0.098, 0.03, 0.34, std(WOOD), 0, 0, 0);
      cyl(g, std(INK), 0.035, 0.105, 'x', [0, 0, 0], 8);
    }),
  centerBlade: group((g, box) => {
    blade(g, metal(STEEL), metal(GOLD), 0.09);
    box(0.08, 0.05, 0.09, std(GOLD), 0, 0.1, 0.24);
  }),
  sideBlades: sides(STEEL, GOLD, GOLD),
};

const astro: NewKit = {
  body: group((g, box) => {
    shell(g, std(WHITE), std(0xc9ced6));
    sensors(g);
    // Casco con visor y antena.
    box(0.34, 0.2, 0.28, std(WHITE), 0, 0.45, -0.07);
    box(0.24, 0.12, 0.02, std(0x1e3a8a, { emissive: 0x2a5bd7, emissiveIntensity: 0.45 }), 0, 0.45, 0.076);
    box(0.06, 0.03, 0.022, std(WHITE), 0.06, 0.48, 0.078);
    box(0.016, 0.16, 0.016, metal(STEEL), 0.13, 0.62, -0.12);
    box(0.05, 0.05, 0.05, std(0xd8432f, { emissive: 0xd8432f, emissiveIntensity: 0.6 }), 0.13, 0.71, -0.12);
  }),
  motors: group((_g, box) => {
    for (const s of [-1, 1]) {
      box(0.13, 0.13, 0.12, std(WHITE), s * 0.125, 0.16, -0.36);
      box(0.1, 0.1, 0.03, std(INK), s * 0.125, 0.16, -0.43);
      box(0.06, 0.06, 0.05, std(0xffd23f, { emissive: ORANGE, emissiveIntensity: 0.9 }), s * 0.125, 0.16, -0.46);
    }
  }),
  wheels: () =>
    wheels(std(0x7a3cf0, { flatShading: true }), (g) => {
      cyl(g, metal(STEEL), 0.07, 0.098, 'x', [0, 0, 0], 8);
      cyl(g, std(INK), 0.028, 0.105, 'x', [0, 0, 0], 8);
    }),
  centerBlade: group((g) => blade(g, metal(GOLD), dark(), 0.11)),
  sideBlades: sides(0xc9ced6, GOLD, 0x7a3cf0),
};

export const SKIN_KITS: Record<SkinId, NewKit> = { polar, pirata, astro };

/** La bandera del estandarte: mástil y paño atrás del robot. */
export function banner(color: number): THREE.Group {
  return group((_g, box) => {
    box(0.025, 0.55, 0.025, metal(STEEL), -0.2, 0.6, -0.3);
    box(0.2, 0.13, 0.02, std(color), -0.09, 0.8, -0.3);
    box(0.06, 0.04, 0.022, std(0xffd23f), -0.09, 0.8, -0.3);
    box(0.045, 0.045, 0.045, std(GOLD), -0.2, 0.89, -0.3);
  })();
}
