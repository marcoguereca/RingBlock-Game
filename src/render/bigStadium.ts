import * as THREE from 'three';
import { t } from '../i18n';
import { BoxBatch } from './boxBatch';
import { put } from './streetAreas';
import { board, C, glowMat, npc, rand, type Step } from './streetPieces';

// El gran estadio que rodea la calle del menú: tribunas llenas, pantallas gigantes, banderines,
// reflectores y la gente que trabaja en el torneo. Todo queda atrás (z negativa), menos la barrera del frente.

const GROUND = -0.5;
const SKINS = [0xf2c9a0, 0xc98f62, 0x8d5a3b];
const SHIRTS = [C.red, C.blue, C.yellow, C.green, C.cream, C.purple, 0xf07a1a];

export interface BigStadium {
  /** El público en cuatro grupos: con pocos recursos se esconden dos. */
  crowd: THREE.Object3D[];
  beams: THREE.Object3D[];
  steps: Step[];
}

function ground(b: BoxBatch, glow: BoxBatch, r: () => number): void {
  b.add(220, 0.4, 120, 30, -0.75, -30, 0x9b6f48);
  for (let i = 0; i < 90; i++) b.add(3.4, 0.05, 0.9, -50 + r() * 160, -0.53, -20 + r() * 30, r() < 0.5 ? 0xa87a50 : 0x8f6540);
  // Pasillos bajo los puentes.
  for (const x of [11.5, 30.5, 43.5, 58]) {
    b.add(2.2, 0.1, 26, x, -0.5, -6, 0x2a2f45);
    for (const d of [-0.9, 0.9]) glow.add(0.12, 0.12, 26, x + d, -0.46, -6, C.yellow);
  }
}

/** Nueve secciones, cada una con su color y su playera favorita. */
function stands(g: THREE.Group, b: BoxBatch, r: () => number, steps: Step[]): THREE.Object3D[] {
  const groups = [0, 1, 2, 3].map(() => new BoxBatch());
  const colors = [0x8a3542, 0x34508a, 0x3b6f56, 0x7a5a2c, 0x5a3f82, 0x8a3542, 0x2f6a7a, 0x7d4a2f];
  for (let s = 0; s < 9; s++) {
    const x0 = -36 + s * 15;
    const favorite = SHIRTS[s % 7];
    for (let row = 0; row < 9; row++) {
      const y = 0.4 + row * 1.02;
      const z = -19.5 - row * 1.8;
      b.add(13.4, y + 1, 1.8, x0 + 6.6, (y - 1) / 2 + 0.1, z, new THREE.Color(colors[s % 8]).multiplyScalar(row % 2 ? 1 : 1.15).getHex());
      b.add(1.6, y + 0.5, 1.8, x0 + 14.2, (y - 1) / 2, z, C.stoneDark); // escalera
      for (let x = 0.7; x < 13; x += 0.98) {
        if (r() < 0.08) continue; // lugar vacío
        const p = groups[Math.floor(r() * 4)];
        p.add(0.64, 0.72, 0.5, x0 + x, y + 0.85, z, r() < 0.45 ? favorite : SHIRTS[Math.floor(r() * 7)]);
        p.add(0.46, 0.46, 0.46, x0 + x, y + 1.42, z, SKINS[Math.floor(r() * 3)]);
        if (r() < 0.07) p.add(1.3, 0.6, 0.08, x0 + x, y + 2.05, z + 0.3, [C.cream, C.yellow, favorite][Math.floor(r() * 3)]); // cartulina
      }
    }
  }
  b.add(200, 14, 1, 30, 13, -38, 0x2a3357); // pared del fondo
  for (let x = -40; x < 104; x += 8) b.add(1, 16, 0.8, x, 12, -37.2, 0x3a4675);
  return groups.map((p, i) => {
    const m = p.build(false);
    g.add(m);
    steps.push((time) => (m.position.y = Math.max(0, Math.sin(time * 3.4 + i * 1.6)) * 0.3));
    return m;
  });
}

function screens(g: THREE.Group, b: BoxBatch): void {
  for (const [x, y, w, id, bg] of [
    [1, 6, 9, 'bout', '#7a1f3a'],
    [21, 6.6, 7.6, 'final', '#10142c'],
    [41, 6.4, 8, 'live', '#3a2a7a'],
    [62, 6.4, 9, 'champ', '#6a4a10'],
  ] as const) {
    // «Gran final» va sin subtítulo: cabe justo entre los botones de área y el techo del ring.
    const sub = id === 'final' ? undefined : t(`stadium.${id}.sub`);
    const h = (w * (sub ? 230 : 150)) / 640;
    b.add(w + 0.6, h + 0.6, 0.5, x, y, -17.4, C.ink);
    put(g, board(t(`stadium.${id}`), w, { sub, bg }), x, y, -17.1);
    for (const d of [-w / 3, w / 3]) b.add(0.12, 12, 0.12, x + d, y + 6 + h / 2, -17.4, C.steel);
  }
}

/** Banderines colgados, todos con un dibujo distinto. */
function banners(b: BoxBatch): void {
  const cloth = (x: number, color: number) => {
    const v = b.at(x, 5.8, -16.6);
    v(2, 5, 0.12, 0, 0, 0, color);
    v(2.2, 0.2, 0.3, 0, 2.5, 0, C.gold);
    return v;
  };
  cloth(-8, C.red)(1.1, 1.1, 0.14, 0, 0.6, 0.03, C.cream, 0, 0.78);
  const stripes = cloth(10.6, C.green);
  for (let k = 0; k < 4; k++) stripes(1.4, 0.3, 0.14, 0, 1.4 - k * 0.8, 0.03, C.cream);
  const cross = cloth(31, C.yellow);
  cross(1.2, 0.36, 0.14, 0, 0.6, 0.03, C.red);
  cross(0.36, 1.2, 0.15, 0, 0.6, 0.03, C.red);
  const steps = cloth(50.6, C.blue);
  for (let k = 0; k < 3; k++) steps(1.2 - k * 0.3, 0.4, 0.14, 0, 0.2 + k * 0.5, 0.03, C.yellow);
  const eye = cloth(73, C.purple);
  eye(1.3, 1.3, 0.14, 0, 0.6, 0.03, C.gold);
  eye(0.6, 0.6, 0.16, 0, 0.6, 0.03, C.ink);
}

function spotlights(g: THREE.Group, steps: Step[]): THREE.Object3D[] {
  return Array.from({ length: 5 }, (_, i) => {
    const material = new THREE.MeshBasicMaterial({ color: [0xfff3c0, 0x9fe0ff, 0xffb0d0][i % 3], transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 2.6, 24, 4).translate(0, -12, 0), material);
    put(g, beam, 2 + i * 15, 17, -15);
    steps.push((time) => {
      beam.rotation.z = Math.sin(time * 0.6 + i * 1.3) * 0.5;
      beam.rotation.x = 0.25 + Math.sin(time * 0.4 + i) * 0.2;
    });
    return beam;
  });
}

/** A nivel de piso: tambores, jueces, cámara con grúa, túnel de robots, tabla de resultados y podio. */
function crew(g: THREE.Group, b: BoxBatch, glow: BoxBatch, steps: Step[]): void {
  [C.red, 0x7a2f3a, C.blue].forEach((color, i) => {
    const v = b.at(-8 + i * 2.2, GROUND, -10);
    v(1.4, 1.4, 1.2, 0, 1.2, 0, color);
    v(1.1, 1.1, 1.3, 0, 1.2, 0, C.cream);
    v(1.6, 0.4, 0.8, 0, 0.2, 0, C.woodDark);
  });

  const table = b.at(4, GROUND, -11.6);
  table(6, 1.2, 1.2, 0, 0.6, 0, 0x2a3a6a);
  put(g, board(t('stadium.judges'), 2.6), 4, 0.15, -10.95);
  [C.ink, C.red, C.ink, C.blue].forEach((shirt, i) => {
    table(0.6, 0.8, 0.5, -2.2 + i * 1.5, 1.5, -0.3, shirt);
    table(0.46, 0.46, 0.46, -2.2 + i * 1.5, 2.1, -0.3, SKINS[i % 2]);
  });

  const arm = new BoxBatch();
  arm.add(7, 0.24, 0.24, 2.6, 0, 0, C.yellow);
  arm.add(1, 0.8, 0.8, 6.2, -0.4, 0, C.ink);
  arm.add(0.4, 0.4, 0.4, 6.2, -0.4, 0.5, 0x5cc8ff);
  arm.add(0.9, 0.8, 0.7, -1, 0, 0, C.ink);
  const camera = arm.build(false);
  put(g, camera, 31, 3.4, -9.4);
  b.add(0.4, 4, 0.4, 31, 1.5, -9.4, C.steel);
  b.add(2, 0.3, 1.6, 31, -0.3, -9.4, C.ink);
  steps.push((time) => {
    camera.rotation.y = Math.sin(time * 0.5) * 0.6;
    camera.rotation.z = Math.sin(time * 0.7) * 0.16;
  });

  const tunnel = b.at(47, GROUND, -14.6);
  tunnel(7, 4.4, 1, 0, 2.2, 0, 0x34406e);
  tunnel(4, 3.2, 1.1, 0, 1.6, 0.05, C.ink);
  for (let i = 0; i < 6; i++) glow.add(0.3, 0.3, 0.1, 44.2 + (i % 2) * 5.6, 0.4 + Math.floor(i / 2) * 1.2, -14, C.yellow);
  put(g, board(t('stadium.tunnel'), 4.6), 47, 4.4, -13.9);

  const results = b.at(56, GROUND, -11);
  results(3.6, 2.6, 0.3, 0, 1.6, 0, C.ink);
  results(1.6, 0.5, 1.2, 0, 0.3, 1, C.steel);
  glow.add(3.2, 0.3, 0.06, 56, 1.9, -10.8, C.green);
  glow.add(2.2, 0.3, 0.06, 55.5, 1.3, -10.8, C.red);
  glow.add(2.8, 0.3, 0.06, 55.8, 0.7, -10.8, C.blue);

  for (const [x, h, color] of [[71, 1.4, C.gold], [69.4, 1, C.steel], [72.6, 0.7, 0xb5754a]]) b.add(1.5, h, 1.5, x, GROUND + h / 2, -9, color);
  npc(g, 'brick', 71, 0.92, -9, 0.3, 1);
  npc(g, 'koi', 69.4, 0.52, -9, 0.3);
}

/** Barrera con anuncios de marcas inventadas. */
function barrier(g: THREE.Group, b: BoxBatch, glow: BoxBatch): void {
  t('stadium.ads').split('|').forEach((text, i) => {
    const x = -9 + i * 11;
    b.add(9.6, 0.86, 0.3, x, -0.3, 4.4, C.ink);
    put(g, board(text, 3.2, { bg: ['#b02a35', '#1f56a8', '#2b7a4a', '#5a3a94'][i % 4], fg: '#ffffff' }), x, -0.28, 4.57);
    for (const d of [-3.4, 3.4]) glow.add(1.8, 0.1, 0.05, x + d, -0.28, 4.56, C.yellow);
  });
}

/** Gente que va y viene entre la calle y las tribunas. */
function walkers(g: THREE.Group, steps: Step[]): void {
  const r = rand(10);
  const width = 92;
  for (let i = 0; i < 5; i++) {
    const b = new BoxBatch();
    b.add(0.5, 0.7, 0.36, 0, 0.6, 0, SHIRTS[i]);
    b.add(0.4, 0.4, 0.38, 0, 1.15, 0, SKINS[i % 2]);
    b.add(0.44, 0.14, 0.42, 0, 1.38, 0, i % 3 ? 0x2a2020 : C.straw);
    b.add(0.42, 0.3, 0.3, 0, 0.14, 0, C.ink);
    const m = b.build(false);
    g.add(m);
    const speed = (i % 2 ? 1 : -1) * (0.7 + r() * 0.6);
    const offset = r() * 100;
    const z = -8.6 - r() * 1.4;
    steps.push((time) => m.position.set(-14 + ((((time * speed + offset) % width) + width) % width), GROUND + Math.abs(Math.sin(time * 6 + offset)) * 0.09, z));
  }
}

export function buildBigStadium(g: THREE.Group): BigStadium {
  const b = new BoxBatch();
  const glow = new BoxBatch();
  const steps: Step[] = [];
  const r = rand(9);
  ground(b, glow, r);
  const crowd = stands(g, b, r, steps);
  screens(g, b);
  banners(b);
  const beams = spotlights(g, steps);
  crew(g, b, glow, steps);
  barrier(g, b, glow);
  walkers(g, steps);
  g.add(b.build(false), glow.build(false, glowMat()));
  return { crowd, beams, steps };
}
