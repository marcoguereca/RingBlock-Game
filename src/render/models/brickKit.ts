import * as THREE from 'three';
import { brickMaterials, gearRack, twoPointWedge } from './brickVariants';
import { addWheels, boxMaker, prism, std } from './kit';
import { ARM, glowing, HINGE, HingedBlades, LENGTH, type RobotKit } from './parts';

// Brick por piezas (inspirado en el mini-sumo negro con franjas rojas de Marco, diseño 3): caja baja
// con cantos biselados, engranes y cremallera roja, cuña de dos puntas y cuchillas laterales negras
// lisas que cuelgan de la cremallera.

const W = 0.6;

function body(): THREE.Group {
  const g = new THREE.Group();
  const box = boxMaker(g);
  const m = brickMaterials();
  glowing(m.red, 0.9);
  box(W, 0.04, 0.66, m.dark, 0, 0.06, -0.03);
  // Parte de abajo a todo lo ancho; arriba, una tapa más angosta con los cantos biselados.
  prism(g, [[-0.32, 0.08], [-0.32, 0.27], [0.17, 0.27], [0.18, 0.26], [0.18, 0.08]], W, m.black);
  prism(g, [[-0.32, 0.27], [-0.32, 0.28], [-0.25, 0.35], [0.08, 0.35], [0.17, 0.27]], W - 0.12, m.black);
  for (const s of [-1, 1]) {
    const bevel = box(0.1, 0.02, 0.4, m.black, s * 0.268, 0.305, -0.11);
    bevel.rotation.z = -s * 0.93;
  }
  // Dos franjas rojas: techo y bisel del frente.
  for (const x of [-0.11, 0.11]) {
    prism(g, [[-0.25, 0.352], [0.08, 0.352], [0.18, 0.262], [0.18, 0.276], [0.08, 0.364], [-0.25, 0.364]], 0.07, m.red, x);
    box(0.07, 0.17, 0.012, m.red, x, 0.17, 0.186);
  }
  for (const s of [-1, 1]) box(0.012, 0.05, 0.34, m.red, s * (W / 2 + 0.002), 0.2, -0.08);
  gearRack(g, m, 0.2, 0.1);
  return g;
}

function motors(): THREE.Group {
  const g = new THREE.Group();
  const box = boxMaker(g);
  const m = brickMaterials();
  // Asoman por atrás, debajo de la tapa.
  for (const s of [-1, 1]) {
    box(0.13, 0.11, 0.08, m.dark, s * 0.11, 0.17, -0.34);
    box(0.06, 0.06, 0.02, m.edge, s * 0.11, 0.17, -0.385);
  }
  return g;
}

/** Ruedas escondidas debajo, como en el original (se ven un poco por los lados). */
function wheels(): THREE.Group[] {
  return addWheels(new THREE.Group(), { x: 0.25, z: -0.2, radius: 0.1, width: 0.08 });
}

function centerBlade(): THREE.Group {
  const g = new THREE.Group();
  const m = brickMaterials();
  glowing(m.steel, 0.5);
  twoPointWedge(g, m, 0.17, 0.15);
  return g;
}

/** Perfil (z, y) de la hoja negra lisa. */
const WING: [number, number][] = [[0.2, 0.004], [0.44, 0.004], [0.44, 0.025], [0.27, 0.2], [0.2, 0.2]];

function sideBlades(): HingedBlades {
  return new HingedBlades(HINGE, (s, g) => {
    const m = brickMaterials();
    const tip = std(0x34353b, { metalness: 0.5, roughness: 0.35 });
    const at = s * (ARM + LENGTH / 2);
    prism(g, WING.map(([z, y]) => [z, y - HINGE.y]), LENGTH, m.black, at);
    prism(g, [[0.37, -HINGE.y], [0.455, -HINGE.y], [0.455, 0.012 - HINGE.y], [0.42, 0.045 - HINGE.y]], LENGTH, tip, at);
    // Barra de cremallera roja, con dientes.
    const box = boxMaker(g);
    box(ARM + 0.14, 0.06, 0.035, m.red, s * ((ARM + 0.14) / 2), -0.05, 0.19);
    for (let i = 0; i < 4; i++) box(0.025, 0.022, 0.035, m.red, s * (0.05 + i * 0.06), -0.009, 0.19);
  });
}

export const brickKit: RobotKit = { body, motors, wheels, centerBlade, sideBlades };
