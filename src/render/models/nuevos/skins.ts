import * as THREE from 'three';
import type { SkinId } from '../../../data/skins';
import { boxMaker, prism, std } from '../kit';
import { ARM, bladeProfile, HINGE, HingedBlades, LENGTH, lipProfile } from '../parts';
import { blade, cyl, dark, metal, motorPair, sensors, shell, spike, STEEL, wheels, type NewKit } from './shared';

// Las seis skins del reto semanal (versión 1.7): luchador, taquero, tiburón, dino, samurái y abeja.
// Piezas de bloques con las mismas medidas que las demás, para montarlas en cualquier robot.

const INK = 0x14151a;
const WHITE = 0xf4f7fb;
const RED = 0xd8432f;
const GOLD = 0xe5b53a;
const CREAM = 0xf6efe0;
const GREEN = 0x3fbf57;
const YELLOW = 0xffd23f;
const SEA = 0x3f6f9a;
const DINO = 0x4caf3f;
const LACQUER = 0x8f1f2b;
const HONEY = 0xffc21f;

type Box = ReturnType<typeof boxMaker>;
type Mat = (color: number, extra?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial;

/** Un material por color (y acabado): las cajas que lo comparten se dibujan juntas. */
function palette(): Mat {
  const made = new Map<string, THREE.MeshStandardMaterial>();
  return (color, extra = {}) => {
    const key = `${color}${JSON.stringify(extra)}`;
    let m = made.get(key);
    if (!m) made.set(key, (m = std(color, extra)));
    return m;
  };
}

const group = (draw: (g: THREE.Group, box: Box, mat: Mat) => void) => () => {
  const g = new THREE.Group();
  draw(g, boxMaker(g), palette());
  return g;
};

/** Cuchillas laterales de una skin: hoja inclinada y los adornos que dibuje `deco`. */
function sides(main: number, edge: number, deco: (box: Box, s: 1 | -1, y0: number, g: THREE.Group) => void): () => HingedBlades {
  return () =>
    new HingedBlades(HINGE, (s, g) => {
      const y0 = -HINGE.y;
      const base = std(main, { metalness: 0.3, roughness: 0.45 });
      const middle = s * (ARM + LENGTH / 2);
      prism(g, bladeProfile(0.08, y0), LENGTH, base, middle);
      prism(g, lipProfile(y0), LENGTH, metal(edge), middle);
      boxMaker(g)(ARM + 0.14, 0.065, 0.045, base, s * ((ARM + 0.14) / 2), -0.055, 0.175);
      deco(boxMaker(g), s, y0, g);
    });
}

/** Tres adornos repartidos sobre la hoja lateral. */
const studs = (color: number) => (box: Box, s: 1 | -1, y0: number) => {
  const m = std(color);
  for (const d of [0.1, 0.33, 0.56]) box(0.09, 0.07, 0.07, m, s * (ARM + d), y0 + 0.11, 0.27);
};

/** Ojos grandes: blanco y pupila. */
function eyes(box: Box, mat: Mat, x: number, y: number, z: number, size: number): void {
  for (const s of [-1, 1]) {
    box(size, size, 0.02, mat(WHITE), s * x, y, z);
    box(size * 0.5, size * 0.55, 0.012, mat(INK), s * x - s * 0.01, y - 0.006, z + 0.015);
  }
}

/** Fila de dientes con la punta hacia abajo. */
function teeth(g: THREE.Object3D, m: THREE.Material, y: number, z: number, xs: number[], h: number): void {
  for (const x of xs) spike(g, m, 0.03, h, [x, y, z]).rotation.x = Math.PI;
}

// ---------- 1. Luchador ----------
const luchador: NewKit = {
  body: group((g, box, mat) => {
    const blue = mat(0x2657d6), gold = metal(GOLD);
    shell(g, blue, mat(RED));
    sensors(g);
    box(0.36, 0.3, 0.28, blue, 0, 0.49, -0.04);
    for (const s of [-1, 1]) { box(0.13, 0.11, 0.015, gold, s * 0.09, 0.52, 0.105); box(0.085, 0.065, 0.012, mat(WHITE), s * 0.09, 0.52, 0.113); box(0.04, 0.045, 0.01, mat(INK), s * 0.082, 0.515, 0.121); }
    box(0.17, 0.08, 0.015, gold, 0, 0.4, 0.105); box(0.12, 0.04, 0.012, mat(INK), 0, 0.4, 0.114);
    box(0.06, 0.09, 0.02, gold, 0, 0.62, 0.105); box(0.13, 0.035, 0.02, gold, 0, 0.625, 0.106);
    box(0.05, 0.04, 0.3, gold, 0, 0.655, -0.04);
    box(0.56, 0.03, 0.3, mat(RED), 0, 0.33, -0.42).rotation.x = -0.38;
    box(0.46, 0.07, 0.012, mat(INK), 0, 0.15, 0.156);
    box(0.16, 0.12, 0.02, gold, 0, 0.15, 0.165); box(0.06, 0.05, 0.012, mat(RED), 0, 0.15, 0.18);
  }),
  motors: group((g) => motorPair(g, std(GOLD), metal(STEEL))),
  wheels: () => wheels(std(RED, { flatShading: true }), (g) => { const b = boxMaker(g); b(0.098, 0.19, 0.05, std(WHITE), 0, 0, 0); b(0.098, 0.05, 0.19, std(WHITE), 0, 0, 0); }),
  centerBlade: group((g) => blade(g, metal(GOLD), metal(RED), 0.1)),
  sideBlades: sides(0x2657d6, GOLD, studs(GOLD)),
};

// ---------- 2. Taquero ----------
const taquero: NewKit = {
  body: group((g, box, mat) => {
    shell(g, mat(WHITE), mat(0xb9bec7, { metalness: 0.5 }));
    sensors(g);
    for (let i = 0; i < 6; i++) box(0.078, 0.1, 0.012, mat(i % 2 ? WHITE : RED), -0.19 + i * 0.076, 0.16, 0.156);
    box(0.46, 0.035, 0.014, mat(GREEN), 0, 0.095, 0.157);
    cyl(g, metal(STEEL), 0.19, 0.03, 'y', [0, 0.36, -0.08], 10);
    const meat: [number, number][] = [[0.1, 0x9c3d16], [0.135, 0xc4531f], [0.16, 0xa8421a], [0.175, 0xd0641f], [0.17, 0xa8421a]];
    meat.forEach(([r, c], i) => cyl(g, mat(c, { flatShading: true }), r, 0.065, 'y', [0, 0.405 + i * 0.065, -0.08], 8));
    cyl(g, mat(0xf2b81e, { flatShading: true }), 0.085, 0.11, 'y', [0, 0.775, -0.08], 8);
    for (let i = 0; i < 4; i++) { const leaf = box(0.03, 0.13, 0.03, mat(GREEN), Math.cos(i * 1.57) * 0.035, 0.87, -0.08 + Math.sin(i * 1.57) * 0.035); leaf.rotation.z = -Math.cos(i * 1.57) * 0.45; leaf.rotation.x = Math.sin(i * 1.57) * 0.45; }
    for (const [x, c] of [[-0.24, RED], [0.24, GREEN]]) { cyl(g, mat(c), 0.04, 0.11, 'y', [x, 0.4, 0.07], 8); box(0.035, 0.035, 0.035, mat(WHITE), x, 0.475, 0.07); }
  }),
  motors: group((g, box, mat) => { for (const s of [-1, 1]) { cyl(g, mat(GREEN), 0.075, 0.15, 'y', [s * 0.125, 0.17, -0.37], 8); box(0.05, 0.04, 0.05, metal(STEEL), s * 0.125, 0.265, -0.37); } }),
  wheels: () => wheels(std(0xecc87c, { flatShading: true }), (g) => { for (const [y, z] of [[0.05, 0.03], [-0.04, 0.06], [-0.05, -0.04], [0.04, -0.06]]) boxMaker(g)(0.096, 0.035, 0.035, std(0xa86a2a), 0, y, z); }),
  centerBlade: group((g) => blade(g, metal(STEEL), dark(), 0.09)),
  sideBlades: sides(STEEL, 0x8a5a2c, (box, s, y0) => { box(0.14, 0.09, 0.09, std(0x8a5a2c), s * (ARM + 0.04), y0 + 0.12, 0.26); box(0.035, 0.1, 0.1, metal(GOLD), s * (ARM + 0.13), y0 + 0.12, 0.26); }),
};

// ---------- 3. Tiburón ----------
const tiburon: NewKit = {
  body: group((g, box, mat) => {
    const skin = mat(SEA);
    shell(g, skin, mat(SEA), mat(WHITE));
    box(0.47, 0.11, 0.47, mat(WHITE), 0, 0.12, -0.08);
    eyes(box, mat, 0.14, 0.275, 0.157, 0.085);
    for (const s of [-1, 1]) box(0.11, 0.025, 0.02, mat(INK), s * 0.14, 0.33, 0.166).rotation.z = s * 0.35;
    box(0.4, 0.075, 0.012, mat(0x7a1f2a), 0, 0.165, 0.158);
    teeth(g, mat(WHITE), 0.182, 0.17, [-0.16, -0.08, 0, 0.08, 0.16], 0.055);
    for (const x of [-0.12, -0.04, 0.04, 0.12]) spike(g, mat(WHITE), 0.028, 0.045, [x, 0.142, 0.17]);
    prism(g, [[0.04, 0.34], [-0.28, 0.34], [-0.27, 0.68], [-0.14, 0.58]], 0.06, skin);
  }),
  motors: group((g) => { prism(g, [[-0.3, 0.12], [-0.52, 0.12], [-0.66, 0.44], [-0.52, 0.34], [-0.34, 0.24]], 0.07, std(SEA)); motorPair(g, std(0x2b4f70), metal(STEEL)); }),
  wheels: () => wheels(std(WHITE, { flatShading: true }), (g) => cyl(g, std(SEA), 0.06, 0.1, 'x', [0, 0, 0], 8)),
  centerBlade: group((g) => { blade(g, metal(0x8fa0b4), metal(WHITE), 0.09); for (let i = 0; i < 7; i++) spike(g, std(WHITE), 0.035, 0.09, [-0.27 + i * 0.09, 0.1, 0.24]).rotation.x = 0.5; }),
  sideBlades: sides(SEA, WHITE, (_box, s, y0, g) => { for (const d of [0.1, 0.25, 0.4, 0.55]) spike(g, std(WHITE), 0.035, 0.09, [s * (ARM + d), y0 + 0.13, 0.27]); }),
};

// ---------- 4. Dino ----------
const dino: NewKit = {
  body: group((g, box, mat) => {
    const skin = mat(DINO), bone = mat(CREAM);
    shell(g, skin, mat(0x3b8f32), mat(CREAM));
    box(0.3, 0.14, 0.012, mat(YELLOW), 0, 0.15, 0.156);
    for (const y of [0.11, 0.16]) box(0.3, 0.012, 0.014, mat(0xd99a1c), 0, y, 0.157);
    box(0.32, 0.2, 0.24, skin, 0, 0.5, 0.0);
    box(0.28, 0.09, 0.14, skin, 0, 0.47, 0.18);
    box(0.26, 0.05, 0.2, skin, 0, 0.36, 0.13);
    box(0.24, 0.045, 0.02, mat(0x8a1f2a), 0, 0.405, 0.2);
    teeth(g, mat(WHITE), 0.405, 0.235, [-0.1, -0.035, 0.035, 0.1], 0.05);
    eyes(box, mat, 0.09, 0.56, 0.125, 0.08);
    for (const s of [-1, 1]) box(0.02, 0.02, 0.012, mat(INK), s * 0.06, 0.49, 0.255);
    [[0.63, -0.02, 0.12], [0.45, -0.16, 0.17], [0.44, -0.27, 0.13]].forEach(([y, z, h]) => spike(g, mat(0xf07a1a), 0.065, h, [0, y, z]));
    for (const s of [-1, 1]) { box(0.05, 0.05, 0.11, skin, s * 0.2, 0.27, 0.2); box(0.04, 0.05, 0.03, bone, s * 0.2, 0.245, 0.265); }
  }),
  motors: group((g, box, mat) => { const skin = mat(DINO); box(0.22, 0.14, 0.14, skin, 0, 0.17, -0.37); box(0.15, 0.11, 0.14, skin, 0, 0.19, -0.49); box(0.08, 0.08, 0.13, skin, 0, 0.23, -0.6); for (const [y, z] of [[0.28, -0.37], [0.28, -0.49]]) spike(g, mat(0xf07a1a), 0.045, 0.09, [0, y, z]); }),
  wheels: () => wheels(std(0xf07a1a, { flatShading: true }), (g) => { for (const [y, z] of [[0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]]) boxMaker(g)(0.09, 0.055, 0.055, std(CREAM), 0, y, z); }),
  centerBlade: group((g) => { blade(g, std(CREAM), metal(0xc9bfa6), 0.09); for (let i = 0; i < 5; i++) spike(g, std(WHITE), 0.045, 0.1, [-0.24 + i * 0.12, 0.1, 0.24]).rotation.x = 0.7; }),
  sideBlades: sides(DINO, CREAM, (_box, s, y0, g) => { for (const d of [0.16, 0.36, 0.56]) spike(g, std(CREAM), 0.045, 0.12, [s * (ARM + d), y0 + 0.14, 0.27]).rotation.z = -s * 0.5; }),
};

// ---------- 5. Samurái ----------
const samurai: NewKit = {
  body: group((g, box, mat) => {
    const red = mat(LACQUER, { roughness: 0.3 }), black = mat(0x1c1d24, { roughness: 0.3 }), gold = metal(GOLD);
    shell(g, red, black);
    sensors(g);
    for (const y of [0.11, 0.17]) { box(0.46, 0.04, 0.016, black, 0, y, 0.157); for (const x of [-0.15, -0.05, 0.05, 0.15]) box(0.025, 0.04, 0.012, gold, x, y, 0.168); }
    box(0.46, 0.04, 0.34, red, 0, 0.37, -0.09);
    box(0.38, 0.04, 0.3, black, 0, 0.41, -0.08);
    box(0.28, 0.17, 0.25, black, 0, 0.51, -0.06);
    box(0.32, 0.03, 0.28, red, 0, 0.51, -0.06);
    box(0.2, 0.05, 0.2, black, 0, 0.62, -0.06);
    box(0.09, 0.09, 0.025, gold, 0, 0.56, 0.085).rotation.z = Math.PI / 4;
    for (const s of [-1, 1]) { box(0.04, 0.24, 0.02, gold, s * 0.12, 0.66, 0.08).rotation.z = -s * 0.65; box(0.035, 0.09, 0.02, gold, s * 0.205, 0.775, 0.08).rotation.z = -s * 0.2; }
    for (const s of [-1, 1]) box(0.07, 0.025, 0.012, mat(YELLOW, { emissive: YELLOW, emissiveIntensity: 0.6 }), s * 0.065, 0.485, 0.07).rotation.z = s * 0.25;
  }),
  motors: group((g, box, mat) => { motorPair(g, mat(0x1c1d24), metal(GOLD)); box(0.02, 0.56, 0.02, mat(0x1c1d24), 0.17, 0.5, -0.32); box(0.14, 0.3, 0.012, mat(WHITE), 0.095, 0.62, -0.32); cyl(g, mat(RED), 0.042, 0.016, 'z', [0.095, 0.65, -0.32], 10); }),
  wheels: () => wheels(std(0x1c1d24, { flatShading: true }), (g) => { cyl(g, metal(GOLD), 0.075, 0.094, 'x', [0, 0, 0], 8); cyl(g, std(LACQUER), 0.045, 0.102, 'x', [0, 0, 0], 8); }),
  centerBlade: group((g) => blade(g, metal(0xd9dde6), metal(GOLD), 0.085)),
  sideBlades: sides(0xd9dde6, GOLD, (box, s, y0) => { for (let i = 0; i < 4; i++) box(0.035, 0.085, 0.085, std(i % 2 ? 0x1c1d24 : LACQUER), s * (ARM + 0.02 + i * 0.036), y0 + 0.11, 0.26); box(0.03, 0.14, 0.12, metal(GOLD), s * (ARM + 0.18), y0 + 0.11, 0.26); }),
};

// ---------- 6. Abeja ----------
const abeja: NewKit = {
  body: group((g, box, mat) => {
    const yellow = mat(HONEY), black = mat(0x1c1d24);
    shell(g, yellow, yellow);
    for (const z of [-0.2, -0.02]) { box(0.47, 0.255, 0.08, black, 0, 0.19, z - 0.04); box(0.63, 0.04, 0.08, black, 0, 0.33, z - 0.04); }
    eyes(box, mat, 0.12, 0.24, 0.157, 0.11);
    box(0.1, 0.022, 0.014, black, 0, 0.14, 0.158);
    for (const s of [-1, 1]) box(0.04, 0.03, 0.012, mat(0xff8a7a), s * 0.17, 0.155, 0.158);
    for (const s of [-1, 1]) { box(0.018, 0.2, 0.018, black, s * 0.11, 0.44, 0.09).rotation.z = -s * 0.3; box(0.065, 0.065, 0.065, black, s * 0.145, 0.55, 0.09); }
    const wing = mat(0xcfefff, { transparent: true, opacity: 0.65, emissive: 0x5fa8d0, emissiveIntensity: 0.25 });
    for (const s of [-1, 1]) { const w = box(0.34, 0.02, 0.22, wing, s * 0.24, 0.53, -0.18); w.rotation.z = s * 0.55; w.rotation.y = s * 0.35; }
  }),
  motors: group((g) => { const black = std(0x1c1d24); motorPair(g, black, std(HONEY)); spike(g, black, 0.07, 0.2, [0, 0.21, -0.48]).rotation.x = -Math.PI / 2; }),
  wheels: () => wheels(std(HONEY, { flatShading: true }), (g) => { cyl(g, std(0xc97c10), 0.085, 0.094, 'x', [0, 0, 0], 6); cyl(g, std(YELLOW), 0.045, 0.102, 'x', [0, 0, 0], 6); }),
  centerBlade: group((g) => blade(g, std(0x1c1d24), metal(HONEY), 0.1)),
  sideBlades: sides(HONEY, 0x1c1d24, (box, s, y0) => { for (const d of [0.18, 0.44]) box(0.11, 0.075, 0.075, std(0x1c1d24), s * (ARM + d), y0 + 0.11, 0.27); }),
};

export const SKIN_KITS: Record<SkinId, NewKit> = { luchador, taquero, tiburon, dino, samurai, abeja };

/** La bandera del estandarte: mástil y paño atrás del robot. */
export function banner(color: number): THREE.Group {
  return group((_g, box) => {
    box(0.025, 0.55, 0.025, metal(STEEL), -0.2, 0.6, -0.3);
    box(0.2, 0.13, 0.02, std(color), -0.09, 0.8, -0.3);
    box(0.06, 0.04, 0.022, std(0xffd23f), -0.09, 0.8, -0.3);
    box(0.045, 0.045, 0.045, std(GOLD), -0.2, 0.89, -0.3);
  })();
}
