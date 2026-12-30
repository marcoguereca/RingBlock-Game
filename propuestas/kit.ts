import * as THREE from 'three';
import { BoxBatch } from '../src/render/boxBatch';
import { buildLook } from '../src/render/models';
import { stockBuild, type PartSource } from '../src/data/parts';

// Piezas de bloques que comparten las propuestas.

export type Id = 'torneo' | 'solo' | 'online' | 'retos' | 'referee' | 'royale' | 'garaje' | 'config';
export interface Cell { y: number; color: number; block?: boolean }
export interface Place {
  id: Id;
  at: [number, number];
  /** Objeto que la identifica (x, y, z, escala); sin él, el propio lugar ya lo explica. */
  icon?: [number, number, number, number];
  tag: [number, number, number];
}
export interface View { x: number; y: number; z: number; dist: number; tilt: number }
export interface World {
  sky: number;
  fog: [number, number];
  hemi: [number, number, number];
  sun: [number, number];
  cells: Map<string, Cell>;
  start: Id;
  places: Place[];
  view(x: number, y: number, z: number): View;
  zones?: { name: string; at: [number, number]; has(x: number, z: number): boolean }[];
  signs?: Sign[];
  build(scene: THREE.Group): (time: number) => void;
}

export const C = {
  ink: 0x1d2330, cream: 0xf3ecdc, red: 0xc8352b, gold: 0xe5b53a, wood: 0x9a6b3f, woodDark: 0x5d3d26, roof: 0x34405c,
  stone: 0x9a9384, stoneDark: 0x6f695e, clay: 0xc99a5f, clayDark: 0xa87a45, straw: 0xe6cf8f, blue: 0x2f8cff, yellow: 0xffd23f,
  green: 0x3fbf77, purple: 0x7a4bb0, steel: 0xb4bac4, pink: 0xf7a8c0, pink2: 0xf28bab, grass: 0x7fb069, grass2: 0x74a65f,
};
export const key = (x: number, z: number) => `${x},${z}`;
/** Rectángulo de casillas para rodar. */
export function floor(cells: Map<string, Cell>, x0: number, x1: number, z0: number, z1: number, color: (x: number, z: number) => number, y = 0): void {
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) cells.set(key(x, z), { y, color: color(x, z) });
}
export function block(cells: Map<string, Cell>, x0: number, x1: number, z0: number, z1: number): void {
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const c = cells.get(key(x, z)); if (c) c.block = true; }
}
export function rand(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
export const glowMat = () => new THREE.MeshBasicMaterial({ toneMapped: false });
type Put = ReturnType<BoxBatch['at']>;

export function torii(v: Put): void {
  for (const x of [-1.5, 1.5]) { v(0.34, 3.2, 0.34, x, 1.6, 0, C.red); v(0.5, 0.35, 0.5, x, 0.17, 0, C.ink); }
  v(3.5, 0.24, 0.26, 0, 2.55, 0, C.red);
  v(4.2, 0.3, 0.4, 0, 3.3, 0, C.red);
  v(4.6, 0.18, 0.5, 0, 3.54, 0, C.ink);
  v(0.42, 0.55, 0.12, 0, 2.94, 0.12, C.gold);
}
/** Banderola alta de los torneos de sumo. */
export function nobori(v: Put, color: number, light = C.cream): void {
  v(0.1, 3.8, 0.1, 0, 1.9, 0, C.woodDark);
  v(0.75, 2.9, 0.06, 0.42, 2.25, 0, color);
  v(0.75, 0.3, 0.08, 0.42, 3.5, 0, light);
  for (let i = 0; i < 4; i++) { v(0.42, 0.12, 0.08, 0.42, 3 - i * 0.55, 0, light); v(0.12, 0.34, 0.08, 0.42, 2.95 - i * 0.55, 0, light); }
}
export function lantern(g: BoxBatch, b: BoxBatch, x: number, y: number, z: number, color = 0xff6a4a): void {
  g.add(0.42, 0.5, 0.42, x, y, z, color);
  for (const dy of [-0.28, 0.28]) b.add(0.3, 0.08, 0.3, x, y + dy, z, C.ink);
}
export function tiledRoof(v: Put, w: number, d: number, y: number, color: number, layers = 4): void {
  for (let i = 0; i < layers; i++) v(w - i * (w * 0.17), 0.22, d - i * (d * 0.22), 0, y + i * 0.22, 0, i % 2 ? color : new THREE.Color(color).multiplyScalar(0.82).getHex());
  v(w * 0.42, 0.16, 0.3, 0, y + layers * 0.22, 0, C.gold);
}
/** Casa de madera con cortinas; el frente mira a la cámara. */
export function house(v: Put, w: number, d: number, h: number, cloth: number, roof = C.roof): void {
  v(w, h, d, 0, h / 2, 0, C.cream);
  for (const x of [-w / 2, 0 - w * 0.22, w * 0.22, w / 2]) v(0.16, h, 0.12, x, h / 2, d / 2 + 0.04, C.woodDark);
  v(w * 0.42, h * 0.74, 0.1, 0, h * 0.37, d / 2 + 0.02, 0x3a2a22);
  for (const x of [-1, 0, 1]) v(w * 0.13, 0.5, 0.06, x * w * 0.14, h * 0.74, d / 2 + 0.12, cloth);
  for (const x of [-1, 1]) { v(w * 0.17, h * 0.4, 0.06, x * w * 0.36, h * 0.5, d / 2 + 0.03, 0xffe2a0); v(0.05, h * 0.4, 0.1, x * w * 0.36, h * 0.5, d / 2 + 0.03, C.woodDark); }
  tiledRoof(v, w + 0.9, d + 0.9, h + 0.1, roof);
}
export function sakura(v: Put): void {
  v(0.36, 1.7, 0.36, 0, 0.85, 0, C.woodDark);
  v(1.8, 0.8, 1.5, 0, 2, 0, C.pink);
  v(1.2, 0.7, 1.2, 0.5, 2.6, -0.1, C.pink2);
  v(1.1, 0.6, 1, -0.6, 2.55, 0.1, 0xffc3d4);
  v(0.7, 0.4, 0.7, 0, 3.05, 0, C.pink);
}
export function pine(v: Put): void {
  v(0.3, 0.8, 0.3, 0, 0.4, 0, C.woodDark);
  [1.7, 1.3, 0.9, 0.5].forEach((w, i) => v(w, 0.5, w, 0, 0.95 + i * 0.5, 0, i % 2 ? 0x4b7f4f : 0x3f6f47));
}
/** Dohyo: tarima de barro, círculo de paja y las dos líneas. */
export function dohyo(b: BoxBatch, x: number, z: number, y: number, r: number): void {
  const n = Math.round(r * 9);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; b.add(0.62, 0.16, 0.24, x + Math.sin(a) * r, y + 0.07, z + Math.cos(a) * r, i % 2 ? C.straw : 0xd8bd78, a); }
  for (const s of [-1, 1]) b.add(0.12, 0.03, r * 0.42, x + s * r * 0.3, y + 0.02, z, C.cream);
}
export function globe(): THREE.Group {
  const b = new BoxBatch();
  const s = 0.2;
  for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) {
    const d = Math.hypot(x, y, z);
    if (d > 4.3 || d < 3.2) continue;
    const land = Math.sin(x * 0.9 + 1) + Math.cos(y * 1.1 + z * 0.8) + Math.sin(z * 1.3 - x * 0.4) > 0.75;
    b.add(s, s, s, x * s, y * s, z * s, Math.abs(y) === 4 ? 0xf4f8ff : land ? 0x4fbf5c : 0x2f8cff);
  }
  const g = new THREE.Group();
  const ball = b.build();
  ball.name = 'globo';
  g.add(ball);
  return g;
}
/** Público en dos grupos que brincan por turnos. */
export function crowd(scene: THREE.Group, seats: [number, number, number][]): (t: number) => void {
  const shirts = [0xe8483f, 0x2f8cff, 0xffd23f, 0x3fbf77, 0xf3ecdc, 0xa56be0, 0xf07a1a];
  const skins = [0xf2c9a0, 0xc98f62, 0x8d5a3b, 0xe0ac7e];
  const parts = [0, 1, 2].map((k) => {
    const b = new BoxBatch();
    seats.forEach(([x, y, z], i) => {
      if (i % 3 !== k) return;
      b.add(0.42, 0.46, 0.34, x, y + 0.23, z, shirts[(i * 13 + Math.floor(i / 7) * 3) % 7]);
      b.add(0.3, 0.3, 0.3, x, y + 0.61, z, skins[(i * 5) % 4]);
      b.add(0.32, 0.1, 0.32, x, y + 0.79, z, [0x2a2020, 0x5d3d26, 0x1d2330][i % 3]);
    });
    const m = b.build(false);
    scene.add(m);
    return m;
  });
  return (t) => parts.forEach((m, k) => (m.position.y = Math.max(0, Math.sin(t * 4 + k * 2.1)) * 0.12));
}
export function npc(scene: THREE.Group, id: PartSource, x: number, y: number, z: number, turn: number, scale = 0.9): THREE.Object3D {
  const m = buildLook(stockBuild(id)).root;
  m.position.set(x, y, z);
  m.rotation.y = turn;
  m.scale.setScalar(scale);
  scene.add(m);
  return m;
}
/** Dos robots que se embisten sin parar. */
export function duel(scene: THREE.Group, a: PartSource, b: PartSource, x: number, y: number, z: number, scale = 0.9): (t: number) => void {
  const l = npc(scene, a, x, y, z, Math.PI / 2, scale);
  const r = npc(scene, b, x, y, z, -Math.PI / 2, scale);
  return (time) => {
    const t = (time % 2.4) / 2.4;
    const gap = scale * (t < 0.55 ? 1.05 + t * 0.4 : t < 0.68 ? 1.27 - ((t - 0.55) / 0.13) * 0.72 : 0.55 + ((t - 0.68) / 0.32) * 0.5);
    const push = Math.sin(time * 0.7) * 0.35;
    l.position.x = x - gap + push;
    r.position.x = x + gap + push;
  };
}
/** Pétalos, nieve o confeti que caen por todo el lugar. */
export function falling(scene: THREE.Group, n: number, size: number, colors: number[], area: [number, number, number, number, number]): (t: number) => void {
  const b = new BoxBatch();
  const r = rand(77);
  const [x0, x1, z0, z1, top] = area;
  const seeds = Array.from({ length: n }, () => [x0 + r() * (x1 - x0), r() * top, z0 + r() * (z1 - z0), 0.4 + r() * 0.6]);
  seeds.forEach(([x, y, z], i) => b.add(size, size * 0.3, size, x, y, z, colors[i % colors.length], i));
  const m = b.build(false);
  m.frustumCulled = false;
  scene.add(m);
  return (t) => {
    const a = m.instanceMatrix.array as Float32Array;
    seeds.forEach(([x, y, , v], i) => {
      a[i * 16 + 12] = x + Math.sin(t * v + i) * 0.7;
      a[i * 16 + 13] = (((y - t * v) % top) + top) % top;
    });
    m.instanceMatrix.needsUpdate = true;
  };
}

export type Way = 'arriba' | 'abajo' | 'izquierda' | 'derecha';
export interface Sign { at: [number, number, number]; text: string; sub: string; way: Way; to: [number, number]; size?: number }

/** Tablero con texto (y flecha, si lleva a algún lado). Mide `w` de ancho. */
export function board(text: string, w: number, opt: { sub?: string; way?: Way; bg?: string; fg?: string } = {}): THREE.Mesh {
  const { sub, way, bg = '#1a2549', fg = '#ffd23f' } = opt;
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = sub ? 230 : 150;
  const g = c.getContext('2d')!;
  g.fillStyle = fg; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = bg; g.fillRect(12, 12, c.width - 24, c.height - 24);
  const side = way === 'izquierda' ? -1 : 1;
  const room = way ? 425 : 600;
  const mid = way ? 320 - side * 75 : 320;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
  const fit = (t: string, font: string, size: number, y: number) => { do g.font = font.replace('#', String(size)); while (g.measureText(t).width > room && (size -= 4) > 20); g.fillText(t, mid, y); };
  fit(text, 'italic 900 #px "Rumble Titular", sans-serif', 96, sub ? 88 : 80);
  if (sub) { g.fillStyle = '#ffffff'; fit(sub, '800 #px "Rumble Texto", sans-serif', 50, 170); }
  if (way) {
    g.save(); g.translate(320 + side * 235, c.height / 2);
    g.rotate({ derecha: 0, abajo: Math.PI / 2, izquierda: Math.PI, arriba: -Math.PI / 2 }[way]);
    g.fillStyle = fg; g.beginPath(); g.moveTo(58, 0); g.lineTo(0, -58); g.lineTo(0, -24); g.lineTo(-52, -24); g.lineTo(-52, 24); g.lineTo(0, 24); g.lineTo(0, 58); g.fill(); g.restore();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, (w * c.height) / c.width), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
}
/** Cartel de madera con dos patas que dice a dónde lleva el camino. */
export function signpost(s: Sign): THREE.Group {
  const g = new THREE.Group();
  const w = s.size ?? 2.7;
  const h = (w * 230) / 640;
  const b = new BoxBatch();
  for (const x of [-w * 0.36, w * 0.36]) b.add(0.14, 0.9, 0.14, x, 0.45, -0.1, C.woodDark);
  b.add(w + 0.14, h + 0.14, 0.12, 0, 0.8 + h / 2, -0.08, C.woodDark, 0, 0, -0.32);
  const p = board(s.text, w, { sub: s.sub, way: s.way });
  p.position.set(0, 0.82 + h / 2, 0);
  p.rotation.x = -0.32;
  g.add(b.build(), p);
  g.position.set(...s.at);
  return g;
}
/** Flechas en el piso que se prenden una tras otra hacia donde lleva el camino. */
export function chevrons(scene: THREE.Group, list: [number, number, Way][], color = 0xffd23f): (t: number) => void {
  const dir = { arriba: Math.PI, abajo: 0, izquierda: -Math.PI / 2, derecha: Math.PI / 2 };
  const parts = [0, 1, 2].map((k) => {
    const b = new BoxBatch();
    list.forEach(([x, z, way], i) => { if (i % 3 !== k) return; const v = b.at(x, 0.03, z, dir[way]); v(0.62, 0.03, 0.18, -0.2, 0, 0, color, -0.75); v(0.62, 0.031, 0.18, 0.2, 0, 0, color, 0.75); });
    const m = b.build(false, new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true }));
    scene.add(m);
    return m;
  });
  return (t) => parts.forEach((m, k) => ((m.material as THREE.MeshBasicMaterial).opacity = 0.3 + 0.7 * Math.max(0, Math.sin(t * 4 - k * 1.6))));
}
export function tyres(v: Put, n = 3, stripe = C.red): void {
  for (let i = 0; i < n; i++) { v(0.7, 0.28, 0.7, 0, 0.15 + i * 0.3, 0, C.ink); v(0.5, 0.29, 0.74, 0, 0.15 + i * 0.3, 0, 0x2b2f3a); v(0.74, 0.06, 0.5, 0, 0.15 + i * 0.3, 0, stripe); }
}
/** Gradas con público mirando a la cámara. */
export function stand(b: BoxBatch, seats: [number, number, number][], x0: number, x1: number, z: number, rows: number, color = 0x5a6183): void {
  for (let i = 0; i < rows; i++) { const y = 0.5 + i * 0.65; b.add(x1 - x0 + 1, y + 1, 1.05, (x0 + x1) / 2, y / 2 - 0.5, z - i * 1.05, i % 2 ? color : new THREE.Color(color).multiplyScalar(1.2).getHex()); for (let x = x0; x <= x1; x += 0.72) seats.push([x, y, z - i * 1.05]); }
}
