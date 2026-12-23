import * as THREE from 'three';
import { stockBuild } from '../data/parts';
import { buildLook, type BuiltRobot } from './models';

// Estadio de torneo de robots (menú de inicio, versión 1.3): piso con pistas, el ring de Battle Royale
// al centro con cuatro robots peleando, gradas con público atrás y a los lados, y torres de luz. Todo de bloques.
// La cámara mira desde el frente (+z): adelante no hay nada alto.

const mats = new Map<number, THREE.MeshStandardMaterial>();
const mat = (color: number, glow = 0) => {
  const key = color + glow * 0x1000000;
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.05, emissive: glow ? color : 0x000000, emissiveIntensity: glow });
    mats.set(key, m);
  }
  return m;
};

/** Muchas cajas del mismo material en un solo dibujo. */
function instances(parent: THREE.Object3D, size: [number, number, number], places: [number, number, number][], colors: number[]): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(...size), new THREE.MeshStandardMaterial({ roughness: 0.8 }), places.length);
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  places.forEach(([x, y, z], i) => {
    mesh.setMatrixAt(i, m.makeTranslation(x, y, z));
    mesh.setColorAt(i, c.setHex(colors[i % colors.length]));
  });
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function box(parent: THREE.Object3D, w: number, h: number, d: number, color: number, x: number, y: number, z: number, glow = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, glow));
  m.position.set(x, y, z);
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export interface Stadium {
  group: THREE.Group;
  update(time: number): void;
}

export function buildStadium(pathCells: ReadonlySet<string>): Stadium {
  const group = new THREE.Group();
  group.name = 'estadio';
  box(group, 60, 0.2, 60, 0x2b3150, 0, -0.62, 0); // suelo de fuera

  // Pista: baldosas, con el camino entre estaciones en color arena.
  const tiles: [number, number, number][] = [];
  const tileColors: number[] = [];
  for (let z = -5; z <= 5; z++) {
    for (let x = -6; x <= 6; x++) {
      tiles.push([x, -0.25, z]);
      const edge = Math.abs(x) === 6 || z === -5 || z === 5;
      tileColors.push(pathCells.has(`${x},${z}`) ? 0xd9c48f : edge ? 0xc8453a : (x + z) % 2 ? 0x8d93a8 : 0x848aa0);
    }
  }
  instances(group, [0.98, 0.5, 0.98], tiles, tileColors);
  box(group, 13.3, 0.3, 11.3, 0xf3ecdc, 0, -0.42, 0); // orilla

  // Gradas: tres escalones atrás y a cada lado, con público.
  const heads: [number, number, number][] = [];
  const bodies: [number, number, number][] = [];
  const seat = (x: number, y: number, z: number) => {
    bodies.push([x, y + 0.2, z]);
    heads.push([x, y + 0.52, z]);
  };
  for (let i = 0; i < 3; i++) {
    const top = 0.25 + i * 0.55;
    const h = top + 0.5;
    const stair = i % 2 ? 0x5a6183 : 0x666e92;
    const backZ = -6.1 - i * 0.95;
    box(group, 19.6, h, 0.95, stair, 0, top - h / 2, backZ);
    for (let x = -9.4; x <= 9.4; x += 0.52) seat(x, top, backZ);
    for (const s of [-1, 1]) {
      const sideX = s * (7.3 + i * 0.95);
      box(group, 0.95, h, 9.4, stair, sideX, top - h / 2, -1.1);
      for (let z = -5.4; z <= 3.2; z += 0.56) seat(sideX, top, z);
    }
  }
  // Colores fijos y revueltos, para que el público no salga en rayas.
  const shirt = [0xe8483f, 0x2f8cff, 0xffd23f, 0x3fbf77, 0xf3ecdc, 0xa56be0, 0xf07a1a];
  const skin = [0xf2c9a0, 0xc98f62, 0x8d5a3b, 0xe0ac7e];
  const mix = (list: number[], n: number) => Array.from({ length: n }, (_, i) => list[(i * 13 + Math.floor(i / 7) * 3) % list.length]);
  const crowd = new THREE.Group();
  instances(crowd, [0.32, 0.4, 0.26], bodies, mix(shirt, bodies.length));
  const faces = instances(crowd, [0.22, 0.22, 0.22], heads, mix(skin, heads.length));
  group.add(crowd);

  // Pared del fondo con estandartes y torres de luz en las esquinas.
  box(group, 20.6, 2.6, 0.35, 0x1d2340, 0, 1.2, -8.95);
  [0xc8352b, 0x2f8cff, 0xffd23f, 0x3fbf77, 0x2f8cff, 0xc8352b].forEach((color, i) => {
    const x = -7 + i * 2.8;
    box(group, 1.1, 1.3, 0.08, color, x, 1.75, -8.72);
    box(group, 0.45, 0.45, 0.06, 0xf3ecdc, x, 1.85, -8.66).rotation.z = Math.PI / 4;
  });
  for (const [x, z] of [[-9.9, -6.8], [9.9, -6.8], [-9.9, 3.6], [9.9, 3.6]] as const) {
    box(group, 0.3, 4.2, 0.3, 0x3a4160, x, 1.6, z);
    box(group, 1.3, 0.7, 0.35, 0x3a4160, x, 3.9, z);
    for (const dx of [-0.38, 0, 0.38]) box(group, 0.28, 0.42, 0.06, 0xfff4c8, x + dx, 3.9, z + 0.2, 0.9);
  }

  // Ring del centro (la zona de Battle Royale): cuatro robots que se embisten.
  const ring = new THREE.Group();
  ring.position.set(0, 0, 0.7);
  const disc = (r: number, h: number, color: number, y: number) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8), mat(color));
    m.position.y = y;
    m.rotation.y = Math.PI / 8;
    m.receiveShadow = true;
    ring.add(m);
  };
  disc(1.75, 0.2, 0xf3ecdc, 0.1);
  disc(1.55, 0.02, 0x23262f, 0.21);
  // Cada uno sale de un lado (izquierda, derecha, fondo y frente), mirando al centro.
  const SIDES = [[-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2], [0, -1, 0], [0, 1, Math.PI]] as const;
  const fighters: BuiltRobot[] = (['speedy', 'titan', 'brick', 'koi'] as const).map((id, i) => {
    const robot = buildLook(stockBuild(id));
    robot.root.scale.setScalar(0.72);
    robot.root.rotation.y = SIDES[i][2];
    robot.root.position.y = 0.22;
    ring.add(robot.root);
    return robot;
  });
  group.add(ring);

  const rest = new Float32Array(faces.instanceMatrix.array);
  return {
    group,
    update(time: number): void {
      // Cada 2.4 s toman vuelo, chocan al centro y rebotan.
      const t = (time % 2.4) / 2.4;
      const gap = t < 0.55 ? 0.92 + (t / 0.55) * 0.14 : t < 0.68 ? 1.06 - ((t - 0.55) / 0.13) * 0.52 : 0.54 + ((t - 0.68) / 0.32) * 0.38;
      fighters.forEach((r, i) => {
        r.root.position.x = SIDES[i][0] * gap;
        r.root.position.z = SIDES[i][1] * gap;
        r.spinWheels(time * (t > 0.55 && t < 0.68 ? 20 : 3));
      });
      // El público brinca, cada quien a su tiempo.
      const array = faces.instanceMatrix.array as Float32Array;
      for (let i = 0; i < faces.count; i++) array[i * 16 + 13] = rest[i * 16 + 13] + Math.max(0, Math.sin(time * 3 + i * 1.7)) * 0.07;
      faces.instanceMatrix.needsUpdate = true;
    },
  };
}
