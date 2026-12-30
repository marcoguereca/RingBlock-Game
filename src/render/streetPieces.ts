import * as THREE from 'three';
import { stockBuild, type PartSource } from '../data/parts';
import { BoxBatch } from './boxBatch';
import { buildLook } from './models';

// Piezas de bloques con las que se arma la calle del menú y el gran estadio.

export type Step = (time: number) => void;
export type Put = ReturnType<BoxBatch['at']>;

export const C = {
  ink: 0x1d2330, cream: 0xf3ecdc, red: 0xc8352b, gold: 0xe5b53a, wood: 0x9a6b3f, woodDark: 0x5d3d26, roof: 0x34405c,
  stone: 0x9a9384, stoneDark: 0x6f695e, clay: 0xc99a5f, clayDark: 0xa87a45, straw: 0xe6cf8f, blue: 0x2f8cff, yellow: 0xffd23f,
  green: 0x3fbf77, purple: 0x7a4bb0, steel: 0xb4bac4, pink: 0xf7a8c0, pink2: 0xf28bab, 
};

export function rand(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
export const glowMat = () => new THREE.MeshBasicMaterial({ toneMapped: false });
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
export function sakura(v: Put): void {
  v(0.36, 1.7, 0.36, 0, 0.85, 0, C.woodDark);
  v(1.8, 0.8, 1.5, 0, 2, 0, C.pink);
  v(1.2, 0.7, 1.2, 0.5, 2.6, -0.1, C.pink2);
  v(1.1, 0.6, 1, -0.6, 2.55, 0.1, 0xffc3d4);
  v(0.7, 0.4, 0.7, 0, 3.05, 0, C.pink);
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
export function tyres(v: Put, n = 3, stripe = C.red): void {
  for (let i = 0; i < n; i++) { v(0.7, 0.28, 0.7, 0, 0.15 + i * 0.3, 0, C.ink); v(0.5, 0.29, 0.74, 0, 0.15 + i * 0.3, 0, 0x2b2f3a); v(0.74, 0.06, 0.5, 0, 0.15 + i * 0.3, 0, stripe); }
}
export function dish(v: ReturnType<BoxBatch['at']>): void {
  v(0.24, 1.5, 0.24, 0, 0.75, 0, C.steel); v(1.7, 1.2, 0.14, 0, 1.9, 0.1, C.cream, 0, 0, -0.5); v(1.2, 1.7, 0.13, 0, 1.9, 0.1, C.cream, 0, 0, -0.5); v(0.12, 0.12, 0.9, 0, 2.1, 0.55, C.red, 0, 0, -0.5);
}
/** Box de equipo: taller abierto al frente, con herramienta y llantas. */
export function pit(b: BoxBatch, glow: BoxBatch, x: number, z: number, w: number, color: number): void {
  const v = b.at(x, 0, z);
  v(w, 3, 0.2, 0, 1.5, -1.5, 0x3b4152); v(w, 0.04, 3, 0, 0.02, 0, 0x8b93a3);
  for (const s of [-1, 1]) v(0.24, 3, 3.1, s * w * 0.5, 1.5, 0, C.cream);
  v(w + 0.4, 0.22, 3.4, 0, 3.1, -0.1, 0x2a2f3d); v(w + 0.4, 0.95, 0.2, 0, 3.35, 1.62, color);
  v(w * 0.5, 0.9, 0.5, -w * 0.18, 0.45, -1.15, color); for (let i = 0; i < 3; i++) v(w * 0.46, 0.05, 0.04, -w * 0.18, 0.2 + i * 0.28, -0.88, C.steel);
  for (let i = 0; i < 5; i++) v(0.12, 0.5 + (i % 2) * 0.2, 0.08, -w * 0.34 + i * 0.35, 1.85, -1.36, [C.steel, 0xf07a1a, C.yellow, C.steel, C.blue][i]);
  glow.add(w * 0.7, 0.07, 0.2, x, 2.94, z + 0.4, 0xfff4d0);
  tyres(b.at(x + w * 0.34, 0, z - 0.8, 0.2), 3, color);
}
export function drum(b: BoxBatch, x: number, z: number, turn = 0.4): void {
  const v = b.at(x, 0, z, turn); v(1.5, 0.3, 0.9, 0, 0.25, 0, C.woodDark); v(1.3, 1.3, 1, 0, 1.05, 0, C.red); v(1.5, 0.9, 0.9, 0, 1.05, 0, C.red); v(1, 1, 0.1, 0, 1.05, 0.52, C.cream); v(0.3, 0.3, 0.12, 0, 1.05, 0.54, C.ink);
}
export function crane(b: BoxBatch, x: number, z: number): void { const v = b.at(x, 0, z); v(0.4, 4.4, 0.4, 0, 2.2, 0, C.yellow); v(3.4, 0.34, 0.4, 1.4, 4.4, 0, C.yellow); v(0.7, 0.7, 0.7, -0.4, 4.3, 0, C.ink); v(0.06, 1.6, 0.06, 2.6, 3.6, 0, C.ink); v(0.9, 0.12, 0.9, 2.6, 2.78, 0, C.steel); }
export function servers(b: BoxBatch, glow: BoxBatch, x: number, z: number): void { b.add(1, 2, 1, x, 1, z, 0x14162e); for (let i = 0; i < 5; i++) glow.add(0.66, 0.07, 0.05, x, 0.4 + i * 0.34, z + 0.52, i % 2 ? 0x4dff9a : 0x4fe0ff); }
/** Seguidor de línea: tarjeta plana, dos llantas atrás y una barra ancha de sensores al frente. Mira a +x. */
export function follower(color: number): THREE.Group {
  const b = new BoxBatch();
  b.add(0.62, 0.06, 0.5, -0.12, 0.16, 0, color);
  b.add(0.5, 0.05, 0.1, 0.36, 0.14, 0, color);
  b.add(0.12, 0.07, 0.78, 0.62, 0.13, 0, color);
  b.add(0.3, 0.13, 0.26, -0.2, 0.26, 0, 0x2f6fd0);
  b.add(0.14, 0.06, 0.14, 0.08, 0.22, 0, C.ink);
  for (const z of [-0.33, 0.33]) { b.add(0.3, 0.3, 0.13, -0.26, 0.15, z, C.ink); b.add(0.14, 0.14, 0.15, -0.26, 0.15, z, C.cream); }
  const l = new BoxBatch();
  for (let i = -2; i <= 2; i++) l.add(0.06, 0.05, 0.07, 0.63, 0.19, i * 0.15, 0xff4a3a);
  l.add(0.07, 0.07, 0.07, -0.4, 0.23, 0, 0x5dff8a);
  const g = new THREE.Group();
  g.add(b.build(), l.build(false, glowMat()));
  g.scale.setScalar(0.5);
  return g;
}
/** Tablero con texto (y flecha, si lleva a algún lado). Mide `w` de ancho. */
export function board(text: string, w: number, opt: { sub?: string; way?: 'izquierda' | 'derecha'; bg?: string; fg?: string } = {}): THREE.Mesh {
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
    if (side < 0) g.rotate(Math.PI);
    g.fillStyle = fg; g.beginPath(); g.moveTo(58, 0); g.lineTo(0, -58); g.lineTo(0, -24); g.lineTo(-52, -24); g.lineTo(-52, 24); g.lineTo(0, 24); g.lineTo(0, 58); g.fill(); g.restore();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, (w * c.height) / c.width), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
}
/** Cartel de madera con dos patas que dice a dónde lleva el camino. */
export function signpost(at: [number, number, number], text: string, sub: string, way: 'izquierda' | 'derecha'): THREE.Group {
  const g = new THREE.Group();
  const w = 2.7;
  const h = (w * 230) / 640;
  const b = new BoxBatch();
  for (const x of [-w * 0.36, w * 0.36]) b.add(0.14, 0.9, 0.14, x, 0.45, -0.1, C.woodDark);
  b.add(w + 0.14, h + 0.14, 0.12, 0, 0.8 + h / 2, -0.08, C.woodDark, 0, 0, -0.32);
  const p = board(text, w, { sub, way });
  p.position.set(0, 0.82 + h / 2, 0);
  p.rotation.x = -0.32;
  g.add(b.build(), p);
  g.position.set(...at);
  return g;
}
