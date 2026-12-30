import * as THREE from 'three';
import type { StationId } from '../data/street';
import { BoxBatch } from './boxBatch';
import { blockFlame, refereeBooth } from './refereeView';
import { globe } from './streetPieces';

// El objeto que identifica cada opción del menú.

const C = {
  stoneDark: 0x4d463d,
  pad: 0xf3ecdc,
  gold: 0xe5b53a,
  goldDark: 0xb08420,
  red: 0xc8352b,
  ink: 0x1d2330,
  wood: 0x9a6b3f,
  blue: 0x2f8cff,
  yellow: 0xffd23f,
  steel: 0x9aa0aa,
};

const mats = new Map<number, THREE.MeshStandardMaterial>();
const mat = (color: number) => {
  let m = mats.get(color);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.05 });
    mats.set(color, m);
  }
  return m;
};

function box(parent: THREE.Object3D, w: number, h: number, d: number, color: number, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Control de videojuego de bloques, parado y mirando a la cámara. */
export function gamepad(body: number, grip: number): THREE.Group {
  const g = new THREE.Group();
  box(g, 0.78, 0.32, 0.16, body, 0, 0, 0); // cuerpo
  // Agarraderas un poco más delgadas que el cuerpo: con la misma cara, los dos colores parpadeaban.
  box(g, 0.26, 0.36, 0.14, grip, -0.34, -0.18, 0);
  box(g, 0.26, 0.36, 0.14, grip, 0.34, -0.18, 0);
  box(g, 0.22, 0.07, 0.05, C.ink, -0.2, 0.02, 0.09); // cruceta
  box(g, 0.07, 0.22, 0.05, C.ink, -0.2, 0.02, 0.09);
  box(g, 0.09, 0.09, 0.05, C.red, 0.26, 0.05, 0.09); // botones
  box(g, 0.09, 0.09, 0.05, 0x3fcf6b, 0.15, -0.05, 0.09);
  g.rotation.x = -0.3; // un poco inclinado hacia atrás, como en un exhibidor
  return g;
}

/** Puesto de la tienda: barra, toldo a rayas, cajas de regalo y focos. */
function shopBooth(g: THREE.Group): void {
  // Juntos en pocos dibujos: el menú ya tiene muchas piezas.
  const b = new BoxBatch();
  for (let i = 0; i < 6; i++) b.add(0.24, 0.5, 0.5, -0.6 + i * 0.24, 0.25, 0, i % 2 ? C.pad : C.red);
  b.add(1.5, 0.08, 0.6, 0, 0.54, 0, C.wood);
  for (const x of [-0.68, 0.68]) b.add(0.08, 1.1, 0.08, x, 1.05, -0.2, C.wood);
  for (let i = 0; i < 6; i++) b.add(0.26, 0.1, 0.7, -0.65 + i * 0.26, 1.62, -0.05, i % 2 ? C.pad : C.red, 0, 0, 0.25);
  [C.blue, C.yellow, 0x3fbf77].forEach((color, i) => {
    b.add(0.26, 0.26, 0.26, -0.4 + i * 0.4, 0.71, 0.05, color);
    b.add(0.06, 0.28, 0.28, -0.4 + i * 0.4, 0.71, 0.05, C.pad);
  });
  g.add(b.build());
  // Focos: dos grupos que se prenden por turnos.
  for (const half of [0, 1]) {
    const lights = new BoxBatch();
    for (let i = half; i < 9; i += 2) lights.add(0.1, 0.1, 0.1, -0.68 + i * 0.17, 1.5, 0.34, C.yellow);
    const bulbs = lights.build(false, new THREE.MeshBasicMaterial({ toneMapped: false }));
    bulbs.name = `bulbs${half}`;
    g.add(bulbs);
  }
}

/** Objeto de bloques que identifica cada estación (se tiene que entender sin leer el letrero). */
export function stationProp(id: StationId): THREE.Group {
  const g = new THREE.Group();
  switch (id) {
    case 'retos':
      shopBooth(g);
      break;
    case 'referee': {
      g.add(refereeBooth());
      for (const [name, mood] of [['fire-on', 'happy'], ['fire-off', 'sad']] as const) {
        const flame = blockFlame(mood);
        flame.name = name;
        flame.position.y = 2.45;
        g.add(flame);
      }
      break;
    }
    case 'torneo': {
      // Podio de 3 escalones (oro, plata y bronce) con una copa en el primer lugar.
      box(g, 0.42, 0.5, 0.45, 0xf3ecdc, 0, 0.25, 0);
      box(g, 0.42, 0.06, 0.45, C.gold, 0, 0.53, 0);
      box(g, 0.42, 0.34, 0.45, 0xf3ecdc, -0.44, 0.17, 0);
      box(g, 0.42, 0.06, 0.45, 0xc9ced6, -0.44, 0.37, 0);
      box(g, 0.42, 0.24, 0.45, 0xf3ecdc, 0.44, 0.12, 0);
      box(g, 0.42, 0.06, 0.45, 0xc7803a, 0.44, 0.27, 0);
      box(g, 0.28, 0.08, 0.22, C.goldDark, 0, 0.6, 0); // copa: base,
      box(g, 0.08, 0.16, 0.08, C.gold, 0, 0.72, 0); // tallo,
      box(g, 0.36, 0.3, 0.3, C.gold, 0, 0.95, 0); // vaso
      box(g, 0.08, 0.2, 0.08, C.gold, -0.23, 0.98, 0); // y asas
      box(g, 0.08, 0.2, 0.08, C.gold, 0.23, 0.98, 0);
      break;
    }
    case 'solo': {
      // Un control de videojuego: juegas tú solo.
      box(g, 0.1, 0.45, 0.1, C.stoneDark, 0, 0.22, 0);
      const pad = gamepad(0xf3ecdc, C.blue);
      pad.position.y = 0.66;
      g.add(pad);
      break;
    }
    case 'dos':
      g.add(globe());
      break;
    case 'config': {
      // Engrane de bloques parado, que gira despacio.
      const gear = new THREE.Group();
      gear.name = 'gear';
      box(gear, 0.6, 0.6, 0.16, C.steel, 0, 0, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const t = box(gear, 0.18, 0.18, 0.16, C.steel, Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0);
        t.rotation.z = a;
      }
      box(gear, 0.2, 0.2, 0.2, C.ink, 0, 0, 0);
      gear.position.y = 0.75;
      box(g, 0.12, 0.45, 0.12, C.stoneDark, 0, 0.22, 0);
      g.add(gear);
      break;
    }
  }
  return g;
}
