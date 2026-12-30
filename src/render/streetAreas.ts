import * as THREE from 'three';
import { stockBuild, withSides } from '../data/parts';
import { t } from '../i18n';
import type { BoxBatch } from './boxBatch';
import { buildFlags } from './flags';
import { buildLook } from './models';
import { board, C, crane, dish, dohyo, drum, duel, falling, follower, lantern, nobori, npc, pit, sakura, servers, tiledRoof, tyres, type Step } from './streetPieces';

// Lo que hay en cada área de la calle del menú: Taller, Estadio, Online, Festival y las dos estatuas doradas.

const CONFETTI = [C.red, C.yellow, C.blue, C.green];

export function put(g: THREE.Group, m: THREE.Object3D, x: number, y: number, z: number): void {
  m.position.set(x, y, z);
  g.add(m);
}

function gild(m: THREE.Object3D): void {
  const gold = new THREE.MeshStandardMaterial({ color: 0xffcf4a, roughness: 0.35, metalness: 0.45, emissive: 0x5a3a00 });
  m.traverse((o) => {
    if (o instanceof THREE.Mesh) o.material = gold;
  });
}

/** Pedestal de dos escalones con su placa al frente. */
function plinth(g: THREE.Group, b: BoxBatch, x: number, z: number, w: number, text: string): void {
  b.add(w + 0.8, 0.4, 3, x, 0.2, z, C.stoneDark);
  b.add(w, 0.6, 2.3, x, 0.7, z, C.cream);
  b.add(w + 0.1, 0.1, 2.4, x, 0.98, z, 0x8e2f36);
  put(g, board(text, w * 0.8), x, 0.52, z + 1.52);
}

/** El mini-sumo dorado al inicio y, al final, el Yokozuna: Titan con sus tres cuchillas abiertas. */
function statues(g: THREE.Group, b: BoxBatch): void {
  plinth(g, b, -5.4, -3.3, 3, t('stadium.statue'));
  gild(npc(g, 'speedy', -5.4, 1.03, -3.4, 0.6, 2.2));
  plinth(g, b, 64, -3.4, 4.2, t('area.yokozuna'));
  const robot = buildLook(withSides(stockBuild('titan'), true));
  const sides = robot.addSideBlades();
  for (let i = 0; i < 90; i++) sides.update(true, []); // hasta que terminan de abrirse
  gild(robot.root);
  robot.root.rotation.y = 0.25;
  robot.root.scale.setScalar(2.7);
  put(g, robot.root, 64, 1.03, -3.5);
  nobori(b.at(59.9, 0, -4), C.red);
  nobori(b.at(67.7, 0, -4), C.blue);
}

/** Mesa de práctica: un seguidor de línea dando vueltas. */
function practiceTable(g: THREE.Group, b: BoxBatch): Step {
  const [x, z] = [2.1, -3.9];
  b.add(2, 0.5, 1.5, x, 0.25, z, C.woodDark);
  b.add(2, 0.08, 1.5, x, 0.54, z, 0xf4f4ef);
  const turn = (a: number) => -Math.atan2(Math.cos(a) * 0.48, -Math.sin(a) * 0.7);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    b.add(0.13, 0.03, 0.07, x + Math.cos(a) * 0.7, 0.59, z + Math.sin(a) * 0.48, C.ink, turn(a));
  }
  const f = follower(C.green);
  g.add(f);
  return (time) => {
    const a = time * 2.4;
    f.position.set(x + Math.cos(a) * 0.7, 0.57, z + Math.sin(a) * 0.48);
    f.rotation.y = turn(a);
  };
}

function workshop(g: THREE.Group, b: BoxBatch, glow: BoxBatch): Step {
  pit(b, glow, 6, -5.2, 6, C.blue);
  put(g, board(t('area.taller'), 2.4, { bg: '#2f8cff', fg: '#ffffff' }), 6, 3.36, -3.46);
  crane(b, -1.6, -3.4);
  tyres(b.at(10, 0, -3.8), 3, C.red);
  npc(g, 'brick', 5.4, 0.05, -5, 0.5);
  const hung = npc(g, 'koi', 1, 1.85, -3.4, 0.5, 0.8);
  return (time) => (hung.rotation.y = Math.sin(time) * 0.6);
}

function ring(g: THREE.Group, b: BoxBatch): Step[] {
  b.add(7.8, 0.44, 6.8, 21, 0.06, -6.5, C.clayDark);
  dohyo(b, 21, -6.5, 0.5, 2.6);
  // Techo de santuario con borlas, atrás para no tapar a los robots.
  const roof = b.at(21, 5.6, -9.8);
  roof(5, 0.18, 2.2, 0, -0.1, 0, C.gold);
  tiledRoof(roof, 6, 3, 0, 0x4a5a48, 4);
  roof(0.34, 1.1, 0.34, -2.4, -0.7, 0.9, C.cream);
  roof(0.34, 1.1, 0.34, 2.4, -0.7, 0.9, C.red);
  nobori(b.at(13.6, 0, -8, 0, 1.1), C.red);
  nobori(b.at(28.4, 0, -8, 0, 1.1), C.blue);
  const flags = buildFlags(0);
  flags.scale.setScalar(0.86);
  put(g, flags, 21, 0, -10.1);
  return [duel(g, 'titan', 'jaguar', 21, 0.52, -7.2), falling(g, 70, 0.14, CONFETTI, [13, 29, -11, 1, 8])];
}

function online(g: THREE.Group, b: BoxBatch, glow: BoxBatch): Step {
  for (const [x, color, h] of [[33.4, 0xff4fa3, 3], [40.6, 0x4fe0ff, 3], [37, 0x8d6bff, 4.4]] as const) {
    b.add(3, h, 0.4, x, h / 2, -5.8, 0x14162e);
    glow.add(2.7, h * 0.55, 0.06, x, h * 0.62, -5.56, color);
  }
  b.add(2.2, 0.7, 2, 37, 0.3, -4.7, 0x14162e);
  glow.add(2.3, 0.08, 2.1, 37, 0.6, -4.7, 0x4fe0ff);
  dish(b.at(34.8, 0, -4.6, 0.4));
  dish(b.at(39.4, 0, -4.6, -0.4));
  servers(b, glow, 32.4, -3.6);
  servers(b, glow, 41.6, -3.6);
  npc(g, 'quetzal', 34.4, 0, -2, Math.PI / 2);
  npc(g, 'koi', 39.6, 0, -2, -Math.PI / 2);
  // Mensajes que saltan de una antena a otra.
  const data = Array.from({ length: 6 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x4fe0ff : 0xff4fa3, toneMapped: false }));
    g.add(m);
    return m;
  });
  return (time) =>
    data.forEach((m, i) => {
      const k = (time * 0.35 + i / 6) % 1;
      m.position.set(34.8 + k * 4.6, 2.8 + Math.sin(k * Math.PI) * 1.8, -4);
    });
}

function festival(g: THREE.Group, b: BoxBatch, glow: BoxBatch): Step {
  for (let i = 0; i < 10; i++) lantern(glow, b, 45.9 + i * 1.13, 4.2 - Math.sin((i / 9) * Math.PI) * 0.5, -5, i % 2 ? 0xffb050 : 0xff5a4a);
  for (const x of [45.4, 56.6]) b.add(0.18, 4.6, 0.18, x, 2.2, -5, C.woodDark);
  drum(b, 51, -4.6, 0);
  sakura(b.at(45.8, 0, -4.4, 0, 0.85));
  sakura(b.at(56.8, 0, -4, 0, 0.85));
  return falling(g, 50, 0.14, [C.pink, C.pink2], [44, 58, -6, 3, 6]);
}

/** Arma toda la calle. Devuelve lo que se mueve. */
export function buildAreas(g: THREE.Group, b: BoxBatch, glow: BoxBatch): Step[] {
  // Base de la calle y orilla de color de cada área.
  b.add(79, 0.5, 3.6, 30.5, -0.47, 1, C.stoneDark);
  for (const [x, half, depth, color] of [[4, 6, 4.6, C.yellow], [21, 8, 9.6, C.red], [37, 5, 4.6, 0x4fe0ff], [51, 6, 4.6, 0xf28bab]]) {
    b.add(half * 2 + 1.4, 0.42, depth, x, -0.42, -0.4 - depth / 2, color);
  }
  b.add(6.6, 0.42, 4.6, -5.5, -0.42, -2.7, C.gold);
  b.add(11.6, 0.42, 4.6, 64, -0.42, -2.7, C.gold);
  // Barandales con farol en cada puente.
  for (const x of [11.5, 30.5, 43.5, 58]) {
    for (const z of [-0.55, 2.5]) {
      b.add(2.4, 0.14, 0.12, x, 0.6, z, C.red);
      for (const side of [-1.1, 1.1]) {
        b.add(0.16, 0.9, 0.16, x + side, 0.35, z, C.red);
        glow.add(0.24, 0.24, 0.24, x + side, 0.95, z, 0xffc45a);
      }
    }
  }
  statues(g, b);
  return [practiceTable(g, b), workshop(g, b, glow), ...ring(g, b), online(g, b, glow), festival(g, b, glow)];
}
