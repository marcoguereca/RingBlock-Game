import * as THREE from 'three';
import { boxMaker, prism, std } from './kit';
import { ARM, bladeProfile, discWheels, glowing, HINGE, HingedBlades, LENGTH, lipProfile, type RobotKit } from './parts';

// Titan por piezas, lo más parecido posible al mini-sumo de Marco (diseño 2, gris y cobre): costados
// grises con frente inclinado y líneas grabadas en diagonal, parte trasera color cobre sobre el arco
// de la rueda con ventana negra alargada, la tarjeta electrónica a la vista arriba, cuchilla central
// de cobre que sube hasta el techo y cuchillas laterales grises con escalón, agujeros y brazo de
// cobre. Sin el logo del felino.

const C = {
  gray: 0x97989c, // color principal (lo cambian las pinturas)
  copper: 0xc26a14, // color de detalle (lo cambian las pinturas)
  dark: 0x1b1c20,
  black: 0x0b0c0e,
  steel: 0x8f9298,
  lip: 0x8d93a6,
  board: 0x1f5f55,
  trace: 0x2f9fd0,
  metal: 0xc2c6cc,
  hub: 0xa4a6aa,
};

const paintGray = () => std(C.gray, { roughness: 0.55, metalness: 0.2 });
const paintCopper = () => std(C.copper, { roughness: 0.45, metalness: 0.35 });
const metalMat = () => std(C.metal, { metalness: 0.65, roughness: 0.35 });
const darkMat = () => std(C.dark, { roughness: 0.8 });

function body(): THREE.Group {
  const g = new THREE.Group();
  const box = boxMaker(g);
  const gray = paintGray();
  const copper = glowing(paintCopper(), 0.7);
  const dark = darkMat();
  const black = std(C.black, { roughness: 0.6 });
  const board = std(C.board, { roughness: 0.7 });
  const trace = std(C.trace, { roughness: 0.5 });
  const metal = metalMat();

  box(0.44, 0.11, 0.52, dark, 0, 0.095, -0.1); // bloque negro de abajo
  // Cuerpo gris: atrás alto y al frente inclinado.
  prism(g, [[-0.4, 0.15], [0.16, 0.15], [0.16, 0.24], [0.03, 0.43], [-0.4, 0.43]], 0.47, gray);
  for (const s of [-1, 1]) {
    prism(g, [[-0.06, 0.09], [0.17, 0.09], [0.17, 0.25], [0.04, 0.44], [-0.06, 0.44]], 0.095, gray, s * 0.282);
    // Las dos líneas grabadas en diagonal del costado.
    for (const drop of [0, 0.065]) {
      const x = s * 0.33;
      box(0.008, 0.012, 0.05, dark, x, 0.355 - drop, -0.035);
      const slope = box(0.008, 0.012, 0.15, dark, x, 0.309 - drop, 0.045);
      slope.rotation.x = 0.7;
      box(0.008, 0.012, 0.06, dark, x, 0.261 - drop, 0.13);
    }
    // Trasera color cobre sobre la rueda, con su ventana negra alargada.
    prism(g, [[-0.43, 0.355], [-0.05, 0.355], [-0.05, 0.445], [-0.43, 0.445]], 0.1, copper, s * 0.285);
    prism(g, [[-0.08, 0.1], [-0.05, 0.1], [-0.05, 0.355], [-0.08, 0.355], [-0.1, 0.33], [-0.08, 0.27]], 0.1, copper, s * 0.285);
    prism(g, [[-0.38, 0.37], [-0.19, 0.377], [-0.12, 0.425], [-0.38, 0.425]], 0.008, black, s * 0.337);
    // Eje redondo de las cuchillas laterales, al frente.
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10), metal);
    axle.rotation.x = Math.PI / 2;
    axle.position.set(s * 0.295, 0.17, 0.175);
    g.add(axle);
  }
  // Placa trasera con la ventana larga.
  box(0.66, 0.1, 0.025, copper, 0, 0.395, -0.425);
  box(0.54, 0.05, 0.008, black, 0, 0.395, -0.44);

  // Techo: marco de cobre al frente con dos ventanas oscuras y tornillos.
  box(0.66, 0.025, 0.15, copper, 0, 0.45, -0.035);
  for (const s of [-1, 1]) {
    box(0.17, 0.008, 0.08, black, s * 0.18, 0.465, -0.025);
    box(0.035, 0.03, 0.035, black, s * 0.295, 0.475, -0.085);
  }
  // La tarjeta electrónica atrás, con sus componentes.
  box(0.66, 0.012, 0.31, copper, 0, 0.445, -0.27);
  box(0.61, 0.016, 0.27, board, 0, 0.458, -0.27);
  for (const x of [-0.19, 0.2]) box(0.15, 0.004, 0.012, trace, x, 0.468, -0.17);
  for (const x of [-0.19, 0.2]) box(0.15, 0.004, 0.012, trace, x, 0.468, -0.36);
  for (const [x, z] of [[-0.2, -0.21], [-0.2, -0.33], [0.22, -0.33]]) box(0.14, 0.022, 0.022, black, x, 0.477, z);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.085, 10), metal);
  cap.position.set(-0.03, 0.51, -0.27);
  g.add(cap);
  box(0.035, 0.035, 0.035, metal, -0.02, 0.485, -0.2);
  for (const x of [0.07, 0.155]) {
    box(0.065, 0.05, 0.05, metal, x, 0.49, -0.29);
    box(0.04, 0.012, 0.025, black, x, 0.52, -0.29);
  }
  for (const s of [-1, 1]) box(0.035, 0.035, 0.035, black, s * 0.29, 0.482, -0.385);
  return g;
}

function motors(): THREE.Group {
  const g = new THREE.Group();
  const box = boxMaker(g);
  const dark = darkMat();
  const metal = metalMat();
  for (const s of [-1, 1]) {
    box(0.15, 0.13, 0.12, dark, s * 0.115, 0.2, -0.38);
    box(0.07, 0.07, 0.02, metal, s * 0.115, 0.2, -0.448);
  }
  return g;
}

function wheels(): THREE.Group[] {
  return discWheels({ radius: 0.17, width: 0.1, x: 0.29, z: -0.25, hub: C.hub });
}

/** Cuchilla central de cobre: sube en medio hasta el techo; soportes grises en triángulo. */
function centerBlade(): THREE.Group {
  const g = new THREE.Group();
  const copper = glowing(paintCopper(), 0.5);
  const lip = std(C.lip, { metalness: 0.6, roughness: 0.3 });
  const steel = std(C.steel, { metalness: 0.5, roughness: 0.4 });
  for (const x of [-0.225, 0.225]) prism(g, bladeProfile(0.22), 0.21, copper, x);
  prism(g, bladeProfile(0.262), 0.24, copper);
  prism(g, [[0.04, 0.448], [0.065, 0.458], [0.235, 0.262], [0.2, 0.245]], 0.15, copper); // hasta el techo
  prism(g, lipProfile(), 0.66, lip);
  for (const s of [-1, 1]) prism(g, [[0.15, 0.02], [0.42, 0.02], [0.24, 0.265], [0.2, 0.265]], 0.022, steel, s * 0.337);
  return g;
}

/** Cuchillas laterales grises: la orilla de afuera sube en un escalón; tres agujeros y brazo de cobre. */
function sideBlades(): HingedBlades {
  return new HingedBlades(HINGE, (s, g) => {
    const gray = paintGray();
    const lip = std(C.lip, { metalness: 0.6, roughness: 0.3 });
    const copper = paintCopper();
    const hole = std(C.black, { roughness: 0.7 });
    const box = boxMaker(g);
    const at = (from: number, width: number) => s * (ARM + from + width / 2);
    for (const [from, width, top] of [
      [0, 0.33, 0.17],
      [0.33, 0.05, 0.21],
      [0.38, 0.28, 0.25],
    ]) {
      prism(g, bladeProfile(top, -HINGE.y), width, gray, at(from, width));
    }
    prism(g, lipProfile(-HINGE.y), LENGTH, lip, at(0, LENGTH));
    // Tres agujeros en la cara inclinada.
    for (const d of [0.4, 0.49, 0.58]) {
      const dot = box(0.028, 0.032, 0.012, hole, s * (ARM + d), 0.1 - HINGE.y, 0.386);
      dot.rotation.x = -0.71;
    }
    // Brazo de cobre con sus tornillos, detrás de la hoja.
    box(ARM + 0.2, 0.075, 0.035, copper, s * ((ARM + 0.2) / 2), -0.06, 0.18);
    for (const d of [ARM + 0.06, ARM + 0.15]) box(0.03, 0.03, 0.012, hole, s * d, -0.06, 0.158);
  });
}

export const titanKit: RobotKit = { body, motors, wheels, centerBlade, sideBlades };
