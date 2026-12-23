import * as THREE from 'three';
import { boxMaker, prism, std } from './kit';
import { HingedBlades, type RobotKit } from './parts';

// Speedy por piezas, lo más parecido posible al mini-sumo "Qro" de Marco (diseño 1): jaula negra
// con ventanas, marco naranja arriba con fondo morado, franja naranja sobre el arco de la rueda,
// ruedas blancas atrás, cuchilla central gris con lengüeta y cuchillas laterales negras con muesca.

const W = 0.66;
const C = {
  black: 0x24262b, // color principal (lo cambian las pinturas)
  orange: 0xf08a24, // color de detalle (lo cambian las pinturas)
  dark: 0x101114,
  gray: 0x6d6d70,
  wingLip: 0x34353b, // el filo de las laterales es oscuro, como en el original
  lip: 0x9aa3ba,
  arm: 0x5b5d63,
  purple: 0x4b1478,
  board: 0x1f6f63,
  metal: 0xb9bec7,
  white: 0xe4e6ea,
  tire: 0x131416,
};

const glow = (m: THREE.MeshStandardMaterial, amount: number) => {
  m.emissive.setHex(0xffe08a);
  m.emissiveIntensity = 0;
  m.userData.glow = amount;
  return m;
};

/** Perfil de cuchilla (z, y): frente inclinado desde el piso hasta `top`, con la misma pendiente. */
function bladeProfile(top: number, y0 = 0): [number, number][] {
  const back = 0.45 - ((top - 0.02) / 0.22) * 0.19;
  return ([[0.2, 0.004], [0.45, 0.004], [0.45, 0.02], [back, top], [0.2, top]] as [number, number][]).map(([z, y]) => [z, y + y0]);
}

/** Filo más claro al pie de la cuchilla. */
const lipProfile = (y0 = 0): [number, number][] =>
  ([[0.38, 0], [0.47, 0], [0.47, 0.012], [0.43, 0.052]] as [number, number][]).map(([z, y]) => [z, y + y0]);

function body(): THREE.Group {
  const g = new THREE.Group();
  const box = boxMaker(g);
  const black = std(C.black);
  const dark = std(C.dark, { roughness: 0.9 });
  const orange = glow(std(C.orange), 0.9);
  const purple = std(C.purple, { emissive: 0x4b1478, emissiveIntensity: 0.5 });
  const board = std(C.board, { roughness: 0.7 });
  const metal = std(C.metal, { metalness: 0.6, roughness: 0.35 });

  // Parte baja: piso, núcleo y costados delante de las ruedas.
  box(0.48, 0.04, 0.56, dark, 0, 0.055, -0.07);
  box(W, 0.03, 0.1, dark, 0, 0.05, 0.17);
  box(0.46, 0.25, 0.44, black, 0, 0.19, -0.08);
  for (const s of [-1, 1]) box(0.1, 0.25, 0.21, black, s * 0.275, 0.19, 0.035);

  // Jaula de arriba: piso, paredes de adelante y atrás, postes y largueros (quedan las ventanas).
  box(0.62, 0.025, 0.47, black, 0, 0.318, -0.09);
  box(0.62, 0.13, 0.03, black, 0, 0.385, -0.31);
  box(0.62, 0.13, 0.03, black, 0, 0.385, 0.125);
  for (const s of [-1, 1]) {
    for (const z of [-0.12]) box(0.03, 0.13, 0.04, black, s * 0.295, 0.385, z);
    box(0.03, 0.025, 0.47, black, s * 0.295, 0.44, -0.09);
  }
  // Lo que se ve por las ventanas: tarjeta con sus componentes y un cilindro atrás.
  box(0.5, 0.015, 0.18, board, 0, 0.365, 0.015);
  for (const x of [-0.17, 0, 0.19]) box(0.05, 0.045, 0.05, metal, x, 0.395, 0.03);
  box(0.5, 0.08, 0.08, dark, 0, 0.375, -0.21);

  // Techo: marco naranja calado sobre fondo morado.
  box(0.46, 0.012, 0.36, purple, 0, 0.445, -0.09);
  box(0.64, 0.03, 0.065, orange, 0, 0.467, 0.11);
  box(0.64, 0.03, 0.075, orange, 0, 0.467, -0.29);
  for (const s of [-1, 1]) {
    box(0.11, 0.03, 0.34, orange, s * 0.265, 0.467, -0.09);
    const bar = box(0.035, 0.028, 0.37, orange, s * 0.085, 0.467, -0.09);
    bar.rotation.y = s * 0.34;
    box(0.04, 0.012, 0.04, dark, s * 0.265, 0.486, 0.0); // agujeros del marco
  }

  // Franja naranja: rodea el arco de la rueda y sigue al frente, con las dos rayitas del original.
  for (const s of [-1, 1]) {
    const x = s * 0.328;
    box(0.012, 0.022, 0.19, orange, x, 0.32, -0.215);
    const bend = box(0.012, 0.022, 0.11, orange, x, 0.284, -0.084);
    bend.rotation.x = 0.8;
    box(0.012, 0.11, 0.022, orange, x, 0.19, -0.045);
    box(0.012, 0.022, 0.12, orange, x, 0.135, 0.015);
    for (const z of [0.1, 0.13]) box(0.012, 0.022, 0.018, orange, x, 0.135, z);
  }
  return g;
}

function motors(): THREE.Group {
  const g = new THREE.Group();
  const box = boxMaker(g);
  const dark = std(C.dark, { roughness: 0.6 });
  const metal = std(C.metal, { metalness: 0.6, roughness: 0.35 });
  for (const s of [-1, 1]) {
    box(0.16, 0.13, 0.11, dark, s * 0.12, 0.17, -0.34);
    box(0.09, 0.09, 0.02, metal, s * 0.12, 0.17, -0.403);
    box(0.03, 0.03, 0.02, dark, s * 0.12, 0.17, -0.415);
  }
  return g;
}

function wheels(): THREE.Group[] {
  const radius = 0.16;
  const tire = std(C.tire, { roughness: 0.95, flatShading: true });
  const hub = std(C.white, { metalness: 0.3, roughness: 0.45, flatShading: true });
  const cap = std(C.arm, { roughness: 0.5 });
  return [-1, 1].map((s) => {
    const wheel = new THREE.Group();
    for (const [r, width, mat] of [
      [radius, 0.09, tire],
      [radius * 0.84, 0.096, hub],
    ] as const) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, width, 12), mat);
      disc.rotation.z = Math.PI / 2;
      wheel.add(disc);
    }
    boxMaker(wheel)(0.104, radius * 0.22, radius * 0.22, cap, 0, 0, 0);
    wheel.position.set(s * 0.29, radius, -0.2);
    return wheel;
  });
}

/** Cuchilla central: ancha, pegada al piso, con la lengüeta levantada en medio. */
function centerBlade(): THREE.Group {
  const g = new THREE.Group();
  const gray = glow(std(C.gray, { metalness: 0.45, roughness: 0.4 }), 0.5);
  const lip = std(C.lip, { metalness: 0.6, roughness: 0.3 });
  const black = std(C.black);
  for (const x of [-0.23, 0.23]) prism(g, bladeProfile(0.215), 0.2, gray, x);
  prism(g, bladeProfile(0.262), 0.26, gray);
  prism(g, lipProfile(), W, lip);
  for (const s of [-1, 1]) prism(g, [[0.14, 0.02], [0.4, 0.02], [0.22, 0.215], [0.14, 0.215]], 0.02, black, s * 0.335);
  return g;
}

const HINGE = { x: 0.1, y: 0.2 };
/** De la bisagra a donde empieza la hoja, y largo de la hoja (igual que la central). */
const ARM = 0.26;
const LENGTH = 0.66;

/** Cuchillas laterales: la misma forma que la central, negras y con la muesca en medio. */
function sideBlades(): HingedBlades {
  return new HingedBlades(HINGE, (s, g) => {
    const black = std(C.black);
    const lip = std(C.wingLip, { metalness: 0.5, roughness: 0.35 });
    const arm = std(C.arm, { metalness: 0.4, roughness: 0.45 });
    const at = (from: number, width: number) => s * (ARM + from + width / 2);
    for (const [from, width, top] of [
      [0, 0.17, 0.24],
      [0.17, 0.32, 0.165],
      [0.49, 0.17, 0.24],
    ]) {
      prism(g, bladeProfile(top, -HINGE.y), width, black, at(from, width));
    }
    prism(g, lipProfile(-HINGE.y), LENGTH, lip, at(0, LENGTH));
    boxMaker(g)(ARM + 0.14, 0.065, 0.045, arm, s * ((ARM + 0.14) / 2), -0.055, 0.175);
  });
}

export const speedyKit: RobotKit = { body, motors, wheels, centerBlade, sideBlades };
