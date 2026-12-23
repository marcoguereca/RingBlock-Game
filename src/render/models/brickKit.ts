import * as THREE from 'three';
import { brickMaterials } from './brickVariants';
import { boxMaker, prism, std } from './kit';
import { ARM, discWheels, glowing, HINGE, HingedBlades, LENGTH, type RobotKit } from './parts';

// Brick por piezas (inspirado en el mini-sumo negro con franjas rojas de Marco, diseño 3): caja baja
// con cantos biselados, placa atornillada a los costados, engranes al frente, cuchilla central negra
// con su placa gris y muesca roja, y cuchillas laterales negras lisas sobre la cremallera roja.

const W = 0.6;
const PLATE = 0x9a9ca1;
const SIDE = 0x2c2d32;
const HUB = 0xd0d2d6;

/** Engranes a la vista en un hueco del frente: rojos los de las orillas, oscuros los de en medio. */
function gears(g: THREE.Group, red: THREE.Material, dark: THREE.Material): void {
  const box = boxMaker(g);
  const steel = std(0x45474d, { metalness: 0.5, roughness: 0.45 });
  box(0.4, 0.095, 0.012, dark, 0, 0.235, 0.184);
  for (const [x, mat] of [
    [-0.12, red],
    [-0.04, steel],
    [0.04, steel],
    [0.12, red],
  ] as const) {
    const gear = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.022, 10), mat);
    gear.rotation.x = Math.PI / 2;
    gear.position.set(x, 0.232, 0.2);
    g.add(gear);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const tooth = box(0.018, 0.018, 0.02, mat, x + Math.cos(a) * 0.036, 0.232 + Math.sin(a) * 0.036, 0.2);
      tooth.rotation.z = a;
    }
  }
}

function body(): THREE.Group {
  const g = new THREE.Group();
  const box = boxMaker(g);
  const m = brickMaterials();
  glowing(m.red, 0.9);
  box(0.4, 0.04, 0.66, m.dark, 0, 0.06, -0.03);
  // Parte de abajo: al frente a todo lo ancho; atrás angosta, para dejar el hueco de las llantas.
  prism(g, [[-0.03, 0.08], [-0.03, 0.27], [0.17, 0.27], [0.18, 0.26], [0.18, 0.08]], W, m.black);
  box(0.38, 0.22, 0.31, m.black, 0, 0.19, -0.175);
  for (const s of [-1, 1]) {
    box(0.11, 0.025, 0.3, m.black, s * 0.245, 0.29, -0.175); // salpicadera
    prism(g, [[-0.075, 0.28], [-0.03, 0.28], [-0.03, 0.225]], 0.11, m.black, s * 0.245);
  }
  // Arriba, una tapa más angosta con los cantos biselados.
  prism(g, [[-0.32, 0.27], [-0.32, 0.28], [-0.25, 0.35], [0.08, 0.35], [0.17, 0.27]], W - 0.12, m.black);
  for (const s of [-1, 1]) {
    const bevel = box(0.1, 0.02, 0.4, m.black, s * 0.268, 0.305, -0.11);
    bevel.rotation.z = -s * 0.93;
  }
  // Dos franjas rojas: techo y bisel del frente.
  for (const x of [-0.11, 0.11]) {
    prism(g, [[-0.25, 0.352], [0.08, 0.352], [0.18, 0.262], [0.18, 0.276], [0.08, 0.364], [-0.25, 0.364]], 0.07, m.red, x);
  }
  // Placa atornillada de cada costado, como en el original.
  const side = std(SIDE, { roughness: 0.5, metalness: 0.2 });
  for (const s of [-1, 1]) {
    prism(g, [[-0.04, 0.09], [0.16, 0.09], [0.14, 0.245], [-0.02, 0.245]], 0.012, side, s * (W / 2 + 0.004));
    for (const [z, y] of [[-0.012, 0.115], [0.132, 0.115], [-0.006, 0.17], [0.126, 0.17], [0, 0.22], [0.12, 0.22]]) {
      box(0.008, 0.022, 0.022, m.edge, s * (W / 2 + 0.012), y, z);
    }
  }
  gears(g, m.red, m.dark);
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

/** Las mismas llantas que Speedy y Titan, en los huecos de atrás. */
function wheels(): THREE.Group[] {
  return discWheels({ radius: 0.145, width: 0.09, x: 0.275, z: -0.2, hub: HUB });
}

/** Frente inclinado de la cuchilla central: qué tan al frente está a cada altura. */
const slope = (y: number) => 0.43 - (y - 0.03) * (0.18 / 0.16);
/** Lámina pegada sobre el frente inclinado, de la altura `y0` a la `y1`. */
const sheet = (y0: number, y1: number): [number, number][] => [
  [slope(y0), y0],
  [slope(y0) + 0.014, y0 + 0.004],
  [slope(y1) + 0.014, y1 + 0.004],
  [slope(y1), y1],
];

/** Cuchilla central: negra, pareja hasta abajo, con la placa gris y su muesca roja en medio. */
function centerBlade(): THREE.Group {
  const g = new THREE.Group();
  const m = brickMaterials();
  const plate = glowing(std(PLATE, { metalness: 0.45, roughness: 0.4 }), 0.5);
  const tip = std(0x34353b, { metalness: 0.5, roughness: 0.35 });
  prism(g, [[0.18, 0.004], [0.43, 0.004], [0.43, 0.03], [0.25, 0.19], [0.18, 0.19]], W, m.black);
  prism(g, [[0.37, 0], [0.45, 0], [0.45, 0.012], [0.415, 0.047]], W, tip);
  // La placa gris: muesca al centro y esquinas de abajo recortadas.
  prism(g, sheet(0.072, 0.142), 0.2, plate);
  prism(g, sheet(0.142, 0.156), 0.2, m.red);
  for (const s of [-1, 1]) {
    prism(g, sheet(0.07, 0.161), 0.03, plate, s * 0.115);
    prism(g, sheet(0.161, 0.175), 0.03, m.red, s * 0.115);
    prism(g, sheet(0.07, 0.18), 0.1, plate, s * 0.18);
    prism(g, sheet(0.09, 0.18), 0.03, plate, s * 0.245);
    prism(g, sheet(0.112, 0.18), 0.024, plate, s * 0.272);
  }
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
    box(ARM + 0.14, 0.045, 0.03, m.red, s * ((ARM + 0.14) / 2), 0.005, 0.215);
    for (let i = 0; i < 4; i++) box(0.022, 0.018, 0.03, m.red, s * (0.05 + i * 0.06), 0.035, 0.215);
  });
}

export const brickKit: RobotKit = { body, motors, wheels, centerBlade, sideBlades };
