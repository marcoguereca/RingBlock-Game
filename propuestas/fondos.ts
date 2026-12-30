import * as THREE from 'three';
import { BoxBatch } from '../src/render/boxBatch';
import { base, pagoda, put, villa, type Backdrop } from './lineas';
import { board, C, glowMat, house, lantern, npc, pine, rand, sakura, tiledRoof, torii, type World } from './kit';

// Propuestas 13 a 17: la misma calle en cinco lugares. En cada fondo no se repite ninguna pieza grande,
// hay varias capas hasta el horizonte y siempre algo se mueve.

type Step = (t: number) => void;
type Put = ReturnType<BoxBatch['at']>;
const GAPS = [11.5, 30.5, 43.5, 58];
const S = -0.5; // altura del suelo alrededor de la calle

/** Pieza que se mueve aparte del resto. */
function part(g: THREE.Object3D, make: (b: BoxBatch) => void, glow = false): THREE.InstancedMesh {
  const b = new BoxBatch(); make(b); const m = b.build(false, glow ? glowMat() : undefined); m.frustumCulled = false; g.add(m); return m;
}
function smoke(g: THREE.Group, x: number, y: number, z: number, size = 0.7, color = 0xffffff): Step {
  const puffs = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false })); g.add(m); return { m, i }; });
  return (t) => puffs.forEach(({ m, i }) => { const k = (t * 0.22 + i / 5) % 1; m.position.set(x + Math.sin(k * 5 + i) * 0.35 * size, y + k * 3.4 * size, z); m.scale.setScalar(size * (0.35 + k * 0.8)); (m.material as THREE.MeshBasicMaterial).opacity = 0.65 * (1 - k); });
}
/** Gente que va y viene por un camino. */
function walkers(g: THREE.Group, n: number, z: number, x0: number, x1: number, y = S): Step {
  const r = rand(5 + n); const shirts = [C.red, C.blue, C.yellow, C.green, C.cream, C.purple];
  const all = Array.from({ length: n }, (_, i) => ({ m: part(g, (b) => { b.add(0.5, 0.7, 0.36, 0, 0.6, 0, shirts[i % 6]); b.add(0.4, 0.4, 0.38, 0, 1.15, 0, i % 2 ? 0xf2c9a0 : 0xc98f62); b.add(0.44, 0.14, 0.42, 0, 1.38, 0, i % 3 ? 0x2a2020 : C.straw); b.add(0.42, 0.3, 0.3, 0, 0.14, 0, C.ink); }), s: (i % 2 ? 1 : -1) * (0.7 + r() * 0.6), o: r() * 100, dz: r() * 1.4 }));
  const w = x1 - x0;
  return (t) => all.forEach(({ m, s, o, dz }) => m.position.set(x0 + ((((t * s + o) % w) + w) % w), y + Math.abs(Math.sin(t * 6 + o)) * 0.09, z - dz));
}
function clouds(g: THREE.Group, y: number, z: number, color = 0xffffff): Step {
  const m = new THREE.MeshBasicMaterial({ color, fog: false });
  const all = Array.from({ length: 9 }, (_, i) => { const b = new BoxBatch(); const w = 5 + (i % 4) * 2; b.add(w, 0.8, 1, 0, 0, 0, 0xffffff); b.add(w * 0.55, 0.8, 1, w * 0.1 * (i % 3 - 1), 0.7, 0, 0xffffff); const c = b.build(false, m); c.position.set(0, y + (i % 3) * 1.3, z - i); g.add(c); return c; });
  return (t) => all.forEach((c, i) => (c.position.x = ((t * 0.5 + i * 17) % 150) - 45));
}
/** Cerro escalonado de bloques. */
function hill(b: BoxBatch, x: number, z: number, w: number, h: number, color: number, top = color, n = 7): void {
  for (let i = 0; i < n; i++) { const k = 1 - i / n; b.add(w * k + 1, h / n + 0.04, w * 0.3 * k + 2, x + Math.sin(i * 2.3 + x) * w * 0.02, S + (i + 0.5) * (h / n), z, i >= n - 2 ? top : new THREE.Color(color).multiplyScalar(0.92 + (i % 2) * 0.1).getHex()); }
}
function maple(v: Put, c = 0xd9562b): void { v(0.34, 1.6, 0.34, 0, 0.8, 0, C.woodDark); v(1.7, 0.9, 1.5, 0, 2, 0, c); v(1.1, 0.8, 1.1, 0.45, 2.7, 0, 0xe8812f); v(0.8, 0.6, 0.8, -0.5, 2.6, 0.1, 0xf0a53a); }

// 13. La aldea de la montaña
const aldeaFondo: Backdrop = {
  low: true, look: { sky: 0x9fd6f2, fog: [58, 150], hemi: [0xf6fbff, 0x75805a, 1.55], sun: [0xfff0d4, 2.5] },
  build(g, b, glow) {
    const r = rand(41); const steps = base(g, b);
    b.add(220, 0.4, 120, 30, -0.75, -30, C.grass);
    for (let i = 0; i < 240; i++) b.add(1.6, 0.05, 1.6, -45 + r() * 150, -0.53, -22 + r() * 34, r() < 0.5 ? C.grass2 : 0x8abb72);
    // El monte sube en terrazas hasta el volcán nevado.
    [[-27, 1.2, 0x74a65f], [-33, 2.6, 0x679a58], [-39, 4, 0x5a8c55]].forEach(([z, h, c]) => { b.add(200, h, 12, 30, S + h / 2, z, c); for (let i = 0; i < 26; i++) b.add(3 + r() * 5, 0.5, 1, -60 + i * 7.4 + r() * 3, S + h - 0.1, z + 6.1, C.stone); });
    for (let i = 0; i < 12; i++) b.add(46 - i * 3.6, 0.8, 10, 46, 3 + i * 0.76, -66, i > 6 ? 0xffffff : i === 6 ? 0xc9d8ea : 0x6f86b5);
    for (const [x, w, h, c] of [[-30, 40, 8, 0x7f9fc0], [2, 34, 9.5, 0x86a8c6], [88, 44, 9, 0x7f9fc0], [22, 26, 7, 0x6f9a8a]]) hill(b, x, -60, w, h, c);
    // Arroyos de arena y caminos.
    for (const x of GAPS) { b.add(2.3, 0.1, 30, x, -0.5, -7, 0xefe5cb); for (const d of [-0.7, 0, 0.7]) b.add(0.12, 0.12, 30, x + d, -0.49, -7, 0xd8cba8); }
    b.add(150, 0.08, 2.6, 30, -0.5, -9, 0xd8bd8c);
    // Molino con rueda de agua.
    const m = b.at(-9, S, -12); m(5, 3.4, 3.4, 0, 1.7, 0, 0xa5734a); m(5.1, 0.24, 3.5, 0, 1.7, 0, C.woodDark); m(1.1, 1.8, 0.1, -1, 0.9, 1.72, 0x3a2a22); m(0.9, 0.9, 0.1, 1.1, 2.3, 1.72, 0xffe2a0); for (let i = 0; i < 5; i++) m(6 - i * 1.15, 0.5, 4.4, 0, 3.6 + i * 0.45, 0, i % 2 ? 0xb99a55 : 0xcaa961);
    const wheel = part(g, (w) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; w.add(0.24, 1, 1.1, Math.cos(a) * 1.8, Math.sin(a) * 1.8, 0, i % 2 ? C.wood : C.woodDark, 0, a); w.add(0.14, 3.6, 0.14, 0, 0, 0.3, C.woodDark, 0, a); } }); wheel.position.set(-5.2, 1.5, -11.2); steps.push((t) => (wheel.rotation.z = -t * 0.9)); b.add(6, 0.1, 5, -5, -0.48, -10.8, 0x59b4dc);
    // Bambú, puesto de sopa con humo, cerezo gigante y pagoda.
    for (let i = 0; i < 26; i++) { const h = 3.4 + r() * 3; const x = -2 + r() * 5; const z = -12 - r() * 4; b.add(0.2, h, 0.2, x, S + h / 2, z, i % 2 ? 0x7dbb52 : 0x6aa546); b.add(0.9, 0.2, 0.5, x + 0.2, S + h - 0.4, z, 0x5f9e45, r() * 3, 0.3); b.add(0.8, 0.2, 0.4, x - 0.2, S + h * 0.7, z, 0x74b352, r() * 3, -0.3); }
    const soup = b.at(7.2, S, -12.6); soup(4, 1.2, 1.8, 0, 0.6, 0, C.wood); soup(4.4, 0.2, 2.1, 0, 1.25, 0, C.cream); for (const x of [-1.9, 1.9]) soup(0.18, 3.2, 0.18, x, 1.6, 0.8, C.woodDark); for (let i = 0; i < 6; i++) soup(0.72, 0.8, 0.08, -1.8 + i * 0.72, 2.7, 0.95, i % 2 ? C.cream : C.red); tiledRoof(soup, 5, 3, 3.2, 0x7a2f2a, 3); soup(1, 0.6, 1, 1, 1.6, 0, C.ink); steps.push(smoke(g, 8.2, 1.6, -12.6));
    pagoda(b, 12.6, -23, 1.35);
    // Castillo blanco sobre roca, detrás del estadio.
    const k = b.at(25, 0.6, -29); for (let i = 0; i < 4; i++) k(15 - i * 1.4, 0.9, 7 - i * 0.6, 0, 0.45 + i * 0.9, 0, i % 2 ? C.stone : C.stoneDark); [[10, 2.2], [7.4, 2], [4.8, 1.8]].forEach(([w, h], i) => { const y = 3.6 + i * 2.5; k(w, h, w * 0.5, 0, y + h / 2, 0, C.cream); for (let x = -w / 2 + 0.9; x < w / 2; x += 1.3) k(0.4, 0.8, 0.1, x, y + h * 0.55, w * 0.25 + 0.03, C.ink); tiledRoof(k, w + 1.8, w * 0.5 + 1.8, y + h, 0x3f6f78, 2); });
    // Camino de arcos que sube al monte.
    for (let i = 0; i < 7; i++) { const z = -10.5 - i * 3.6; torii(b.at(33.6 + Math.sin(i * 0.7) * 1.6, S + Math.max(0, i - 3) * 1.15, z, 0, 1.1 + i * 0.09)); b.add(3, 0.2, 3.4, 33.6 + Math.sin(i * 0.7) * 1.6, S + 0.1 + Math.max(0, i - 3) * 1.1, z, C.stone); }
    // Aguas termales con vapor, linterna y una señora capibara.
    const o = b.at(41.4, S, -12.6); o(6.4, 0.5, 4, 0, 0.2, 0, C.stoneDark); o(5.4, 0.54, 3, 0, 0.22, 0, 0x74d0d6); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; o(1, 0.8, 0.9, Math.cos(a) * 3, 0.4, Math.sin(a) * 1.8, i % 2 ? C.stone : 0xb0a998, a); } o(1.3, 0.7, 0.8, -1, 0.7, 0, 0x8a5f3c); o(0.7, 0.6, 0.6, -0.2, 1.1, 0, 0x9a6d47); o(0.24, 0.2, 0.24, -0.2, 1.5, 0, 0xf07a1a); steps.push(smoke(g, 40, 0.4, -12.6, 1), smoke(g, 43, 0.4, -13.2, 0.8));
    // Terrazas de arroz con espantapájaros.
    for (let i = 0; i < 5; i++) { b.add(11 - i, 0.55, 2.4, 50, S + 0.25 + i * 0.5, -11.6 - i * 2, 0x8d7048); b.add(10.4 - i, 0.1, 2, 50, S + 0.56 + i * 0.5, -11.6 - i * 2, 0x9ad4d0); for (let x = 0; x < 13; x++) b.add(0.14, 0.5, 0.14, 45.6 + i * 0.4 + x * 0.72, S + 0.8 + i * 0.5, -11.6 - i * 2 + (x % 2) * 0.6, 0x8fc94c); }
    const e = b.at(52.6, 1, -16.4); e(0.14, 2, 0.14, 0, 0.8, 0, C.woodDark); e(1.8, 0.4, 0.3, 0, 1.4, 0, C.blue); e(0.5, 0.5, 0.5, 0, 1.95, 0, C.straw); e(1.1, 0.14, 1.1, 0, 2.25, 0, 0xb99a55);
    // Carpas de tela que nadan en el viento.
    b.add(0.18, 8.4, 0.18, 57.4, S + 4.2, -12, C.woodDark);
    [C.ink, C.red, C.blue].forEach((c, i) => { const f = part(g, (q) => { q.add(2.6 - i * 0.3, 0.7, 0.4, 1.5, 0, 0, c); q.add(0.5, 0.74, 0.44, 0.5, 0, 0, C.cream); q.add(0.2, 0.2, 0.46, 0.55, 0.1, 0, C.ink); for (const s of [-1, 1]) q.add(0.7, 0.3, 0.2, 3 - i * 0.3, s * 0.22, 0, c, 0, s * 0.5); }); f.position.set(57.5, 7.2 - i * 1.15, -12); steps.push((t) => { f.rotation.y = Math.sin(t * 1.6 + i) * 0.25; f.rotation.z = Math.sin(t * 2.2 + i * 0.8) * 0.13; }); });
    // Torre de tambor y casa de té sobre un estanque.
    const d = b.at(66, S, -13.4); for (const x of [-1.4, 1.4]) for (const z of [-1.2, 1.2]) d(0.3, 5, 0.3, x, 2.5, z, C.red); d(3.6, 0.3, 3.2, 0, 3, 0, C.wood); d(1.5, 1.5, 1.7, 0, 4, 0, 0x9a2f2a); d(1.2, 1.2, 1.8, 0, 4, 0, C.cream); tiledRoof(d, 5, 4.4, 5, 0x4a5a48, 4);
    b.add(9, 0.1, 6, 76, S + 0.05, -10, 0x59b4dc); const h = b.at(76, S, -14); h(6, 0.4, 3.6, 0, 0.7, 0, C.wood); h(5, 2, 2.6, 0, 1.9, -0.2, 0xfff3d2); for (let x = -2; x <= 2; x++) h(0.12, 2, 0.1, x * 1.1, 1.9, 1.12, C.woodDark); tiledRoof(h, 7.4, 4.8, 3, 0x6b3a3a, 5);
    for (const [x, z, s] of [[2.4, -20, 1.4], [18, -21, 1.6], [38, -17.4, 1.3], [61.6, -11, 1.4], [71, -18, 1.6], [-14, -15, 1.4]]) maple(b.at(x, S, z, r() * 3, s));
    for (const [x, z, s] of [[10.6, -11, 1.2], [29.4, -12, 1.4], [46.6, -8.4, 1], [62, -7.6, 1.1], [70, -6, 1.2], [-11, -4, 1.2], [73.5, -1, 1.2]]) sakura(b.at(x, S, z, r(), s));
    for (let i = 0; i < 34; i++) { const q = i % 3; const v = b.at(-40 + i * 4.2 + r() * 2.4, S + [1.2, 2.6, 4][q], -26 - q * 6 + r() * 3, r() * 3, 0.7 + r() * 0.8); const k = r(); if (k < 0.34) pine(v); else if (k < 0.6) maple(v, r() < 0.5 ? 0xd9562b : 0xe0a030); else if (k < 0.8) sakura(v); else { v(0.3, 1.2, 0.3, 0, 0.6, 0, C.woodDark); v(2.4, 1.4, 2, 0, 1.9, 0, 0x6aa85c); v(1.5, 0.8, 1.4, 0.2, 2.9, 0, 0x7dbb62); } }
    house(b.at(59, 2.1, -32), 6, 4, 3, C.purple, 0x3f5878); house(b.at(5, 0.7, -26), 5, 3, 2.4, C.red, 0x6b3a3a);
    garden(b, glow, r); steps.push(clouds(g, 11, -72), walkers(g, 7, -8.4, -14, 78));
    return steps;
  },
};
function garden(b: BoxBatch, glow: BoxBatch, r: () => number): void {
  for (let x = -16; x < 78; x += 0.9) { if (GAPS.some((s) => Math.abs(x - s) < 1.5)) continue; const k = r(); if (k < 0.3) b.add(0.9, 0.3 + r() * 0.3, 0.7, x, -0.35, 3.4 + r() * 0.5, r() < 0.5 ? 0x4f8f50 : 0x6aa85c, r()); else if (k < 0.7) for (let i = 0; i < 3; i++) { const [fx, fz] = [x + r() * 0.8, 3.2 + r() * 1.8]; b.add(0.06, 0.4, 0.06, fx, -0.35, fz, 0x4f8f50); b.add(0.2, 0.14, 0.2, fx, -0.12, fz, [C.pink, C.red, C.yellow, C.cream, C.purple][Math.floor(r() * 5)]); } else if (k < 0.8) b.add(0.8, 0.5, 0.7, x, -0.4, 3.6 + r(), C.stone, r() * 3); }
  for (const x of [-1, 14.6, 33, 46.6, 61]) { b.add(0.5, 0.5, 0.5, x, -0.25, 4, C.stone); glow.add(0.34, 0.26, 0.34, x, 0.12, 4, 0xffd98a); b.add(0.66, 0.14, 0.66, x, 0.32, 4, C.stoneDark); }
}

// 14. Dentro del gran estadio
const estadioFondo: Backdrop = {
  low: true, look: { sky: 0x1c2340, fog: [60, 170], hemi: [0xf0f3ff, 0x5a4a52, 1.6], sun: [0xfff3dc, 2.2] },
  build(g, b, glow) {
    const r = rand(9); const steps = base(g, b);
    b.add(220, 0.4, 120, 30, -0.75, -30, 0x9b6f48); for (let i = 0; i < 90; i++) b.add(3.4, 0.05, 0.9, -50 + r() * 160, -0.53, -20 + r() * 30, r() < 0.5 ? 0xa87a50 : 0x8f6540);
    for (const x of GAPS) { b.add(2.2, 0.1, 26, x, -0.5, -6, 0x2a2f45); for (const d of [-0.9, 0.9]) glow.add(0.12, 0.12, 26, x + d, -0.46, -6, C.yellow); }
    // Tribunas enormes por secciones, cada una con su color, carteles y porras.
    const people = [0, 1, 2, 3].map(() => new BoxBatch()); const shirts = [C.red, C.blue, C.yellow, C.green, C.cream, C.purple, 0xf07a1a];
    const sect = [0x8a3542, 0x34508a, 0x3b6f56, 0x7a5a2c, 0x5a3f82, 0x8a3542, 0x2f6a7a, 0x7d4a2f];
    for (let s = 0; s < 9; s++) {
      const x0 = -36 + s * 15; const fav = shirts[s % 7];
      for (let i = 0; i < 9; i++) { const [y, z] = [0.4 + i * 1.02, -19.5 - i * 1.8]; b.add(13.4, y + 1, 1.8, x0 + 6.6, (y - 1) / 2 + 0.1, z, new THREE.Color(sect[s % 8]).multiplyScalar(i % 2 ? 1 : 1.15).getHex()); b.add(1.6, y + 0.5, 1.8, x0 + 14.2, (y - 1) / 2, z, C.stoneDark);
        for (let x = 0.7; x < 13; x += 0.98) { if (r() < 0.08) continue; const p = people[Math.floor(r() * 4)]; const c = r() < 0.45 ? fav : shirts[Math.floor(r() * 7)]; p.add(0.64, 0.72, 0.5, x0 + x, y + 0.85, z, c); p.add(0.46, 0.46, 0.46, x0 + x, y + 1.42, z, [0xf2c9a0, 0xc98f62, 0x8d5a3b][Math.floor(r() * 3)]); if (r() < 0.07) p.add(1.3, 0.6, 0.08, x0 + x, y + 2.05, z + 0.3, [C.cream, C.yellow, fav][Math.floor(r() * 3)]); } }
    }
    people.forEach((p, i) => { const m = p.build(false); g.add(m); steps.push((t) => (m.position.y = Math.max(0, Math.sin(t * 3.4 + i * 1.6)) * 0.3)); });
    b.add(200, 14, 1, 30, 13, -38, 0x2a3357); for (let x = -40; x < 104; x += 8) b.add(1, 16, 0.8, x, 12, -37.2, 0x3a4675);
    // Pantallas gigantes, cada una con algo distinto.
    for (const [x, y, w, t, sub, bg] of [[1, 6, 9, 'Combate 12', 'Tanuki contra Koi', '#7a1f3a'], [21, 7.6, 10, 'Gran final', 'Mejor de tres asaltos', '#10142c'], [41, 6.4, 8, 'En vivo', 'Rivales de todo el mundo', '#3a2a7a'], [62, 6.4, 9, 'Yokozuna', 'Invicto esta temporada', '#6a4a10']] as const) { const h = (w * 230) / 640; b.add(w + 0.6, h + 0.6, 0.5, x, y, -17.4, C.ink); put(g, board(t, w, { sub, bg, fg: '#ffd23f' }), x, y, -17.1); for (const d of [-w / 3, w / 3]) b.add(0.12, 12, 0.12, x + d, y + 6 + h / 2, -17.4, C.steel); }
    // Banderines verticales de campeones, todos diferentes.
    [[-8, C.red], [10.6, C.green], [31, C.yellow], [50.6, C.blue], [73, C.purple]].forEach(([x, c], i) => { const v = b.at(x, 5.8, -16.6); v(2, 5, 0.12, 0, 0, 0, c); v(2.2, 0.2, 0.3, 0, 2.5, 0, C.gold); [() => { v(1.1, 1.1, 0.14, 0, 0.6, 0.03, C.cream, 0, 0.78); }, () => { for (let k = 0; k < 4; k++) v(1.4, 0.3, 0.14, 0, 1.4 - k * 0.8, 0.03, C.cream); }, () => { v(1.2, 0.36, 0.14, 0, 0.6, 0.03, C.red); v(0.36, 1.2, 0.15, 0, 0.6, 0.03, C.red); }, () => { for (let k = 0; k < 3; k++) v(1.2 - k * 0.3, 0.4, 0.14, 0, 0.2 + k * 0.5, 0.03, C.yellow); }, () => { v(1.3, 1.3, 0.14, 0, 0.6, 0.03, C.gold); v(0.6, 0.6, 0.16, 0, 0.6, 0.03, C.ink); }][i](); });
    // Reflectores que barren el estadio.
    for (let i = 0; i < 5; i++) { const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 2.6, 24, 4).translate(0, -12, 0), new THREE.MeshBasicMaterial({ color: [0xfff3c0, 0x9fe0ff, 0xffb0d0][i % 3], transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide })); beam.position.set(2 + i * 15, 17, -15); g.add(beam); steps.push((t) => { beam.rotation.z = Math.sin(t * 0.6 + i * 1.3) * 0.5; beam.rotation.x = 0.25 + Math.sin(t * 0.4 + i) * 0.2; }); }
    // A nivel de piso: banda de tambores, mesa de jueces, cámara con grúa, túnel de salida y camerino.
    for (let i = 0; i < 3; i++) { const v = b.at(-8 + i * 2.2, S, -10); v(1.4, 1.4, 1.2, 0, 1.2, 0, [C.red, 0x7a2f3a, C.blue][i]); v(1.1, 1.1, 1.3, 0, 1.2, 0, C.cream); v(1.6, 0.4, 0.8, 0, 0.2, 0, C.woodDark); }
    const j = b.at(4, S, -11.6); j(6, 1.2, 1.2, 0, 0.6, 0, 0x2a3a6a); put(g, board('Jueces', 2.6), 4, 0.15, -10.95); [C.ink, C.red, C.ink, C.blue].forEach((c, i) => { j(0.6, 0.8, 0.5, -2.2 + i * 1.5, 1.5, -0.3, c); j(0.46, 0.46, 0.46, -2.2 + i * 1.5, 2.1, -0.3, i % 2 ? 0xf2c9a0 : 0xc98f62); });
    const cam = part(g, (q) => { q.add(7, 0.24, 0.24, 2.6, 0, 0, C.yellow); q.add(1, 0.8, 0.8, 6.2, -0.4, 0, C.ink); q.add(0.4, 0.4, 0.4, 6.2, -0.4, 0.5, 0x5cc8ff); q.add(0.9, 0.8, 0.7, -1, 0, 0, C.ink); }); cam.position.set(31, 3.4, -9.4); b.add(0.4, 4, 0.4, 31, 1.5, -9.4, C.steel); b.add(2, 0.3, 1.6, 31, -0.3, -9.4, C.ink); steps.push((t) => { cam.rotation.y = Math.sin(t * 0.5) * 0.6; cam.rotation.z = Math.sin(t * 0.7) * 0.16; });
    const u = b.at(47, S, -14.6); u(7, 4.4, 1, 0, 2.2, 0, 0x34406e); u(4, 3.2, 1.1, 0, 1.6, 0.05, C.ink); for (let i = 0; i < 6; i++) glow.add(0.3, 0.3, 0.1, 44.2 + (i % 2) * 5.6, 0.4 + Math.floor(i / 2) * 1.2, -14, C.yellow); put(g, board('Entrada de robots', 4.6), 47, 4.4, -13.9);
    const s = b.at(56, S, -11); s(3.6, 2.6, 0.3, 0, 1.6, 0, C.ink); s(1.6, 0.5, 1.2, 0, 0.3, 1, C.steel); glow.add(3.2, 0.3, 0.06, 56, 1.9, -10.8, C.green); glow.add(2.2, 0.3, 0.06, 55.5, 1.3, -10.8, C.red); glow.add(2.8, 0.3, 0.06, 55.8, 0.7, -10.8, C.blue);
    [1.4, 1, 0.7].forEach((h, i) => b.add(1.5, h, 1.5, 71 + [0, -1.6, 1.6][i], S + h / 2, -9, [C.gold, C.steel, 0xb5754a][i])); npc(g, 'brick', 71, 0.92, -9, 0.3, 1); npc(g, 'koi', 69.4, 0.52, -9, 0.3, 0.9);
    // Barrera de publicidad al frente.
    ['Mini Rumble', 'Partes de repuesto', 'Voltio', 'Las mejores llantas', 'Mini Rumble', 'Taller 24 horas', 'Rueda y Gana', 'Voltio'].forEach((t, i) => { const x = -9 + i * 11; b.add(9.6, 0.86, 0.3, x, -0.3, 4.4, C.ink); put(g, board(t, 3.2, { bg: ['#b02a35', '#1f56a8', '#2b7a4a', '#5a3a94'][i % 4], fg: '#ffffff' }), x, -0.28, 4.57); for (const d of [-3.4, 3.4]) glow.add(1.8, 0.1, 0.05, x + d, -0.28, 4.56, C.yellow); });
    steps.push(walkers(g, 5, -8.6, -14, 78));
    return steps;
  },
};

// 15. La mesa del taller (los robots son chiquitos y todo lo demás es gigante)
const mesaFondo: Backdrop = {
  low: true, look: { sky: 0xf3e3c4, fog: [70, 220], hemi: [0xfffaf0, 0x8a6a48, 1.55], sun: [0xffe9c0, 2.5] },
  build(g, b, glow) {
    const r = rand(23); const steps = base(g, b);
    b.add(220, 0.4, 70, 30, -0.75, -16, 0xc08a55); for (let i = 0; i < 14; i++) b.add(220, 0.42, 0.14, 30, -0.75, 10 - i * 4.4, 0xa87443); for (let i = 0; i < 70; i++) b.add(5 + r() * 7, 0.05, 0.18, -50 + r() * 160, -0.53, -44 + r() * 52, 0xb27c49);
    // Cables de colores bajo los puentes.
    for (const x of GAPS) [C.red, 0xf07a1a, C.yellow, C.green, C.blue, C.purple].forEach((c, i) => b.add(0.3, 0.24, 34, x - 0.85 + i * 0.34, -0.45, -8, c));
    // Pared con tablero de herramientas, repisa y ventana.
    b.add(220, 26, 1, 30, 12, -46, 0xdcc39a); b.add(56, 15, 0.6, -2, 11, -45, 0x9c7348); for (let x = -28; x < 25; x += 2.2) for (let y = 5; y < 18; y += 2.2) b.add(0.3, 0.3, 0.1, x, y, -44.65, 0x6f4f30);
    const tool = (x: number, y: number) => b.at(x, y, -44.2);
    let v = tool(-20, 9.4); v(1.2, 7, 0.6, 0, 0, 0, C.wood, 0, 0.2); v(5, 1.8, 1.2, -0.8, 3.8, 0, C.steel, 0, 0.2);
    v = tool(-10, 9.6); for (const s of [-1, 1]) { v(0.9, 5, 0.6, s * 1, -1.6, 0, C.red, 0, s * 0.2); v(0.8, 2.6, 0.6, s * 0.35, 2, 0, C.steel, 0, -s * 0.12); }
    v = tool(1, 9.8); v(1, 6.4, 0.5, 0, 0, 0, C.steel); for (const s of [-1, 1]) { v(0.8, 1.6, 0.5, s * 0.8, 3.6, 0, C.steel); v(0.8, 1.6, 0.5, s * 0.8, -3.6, 0, C.steel); }
    v = tool(13, 10); v(7, 2.6, 0.3, 0, 0, 0, C.steel, 0, 0.12); v(2.6, 3, 0.6, 4, 0.6, 0, 0xf07a1a, 0, 0.12); for (let i = 0; i < 9; i++) v(0.5, 0.5, 0.3, -3 + i * 0.7, -1.6 + i * 0.08, 0, 0x8f97a3, 0, 0.78);
    glow.add(24, 13, 0.2, 48, 13, -45.4, 0xa9dcf5); glow.add(24, 3.4, 0.22, 48, 8, -45.35, 0x8fc97c); b.add(26, 0.8, 1.4, 48, 6.2, -45, C.cream); for (const x of [36, 48, 60]) b.add(0.8, 14, 0.8, x, 13, -45, C.cream); b.add(24, 0.6, 0.6, 48, 13, -45, C.cream);
    b.add(30, 0.8, 5, 82, 8, -43.5, C.wood); [[70, 4, C.red], [71.6, 5, C.blue], [73, 4.4, C.green], [74.6, 5.4, C.yellow], [76.4, 4.6, C.purple]].forEach(([x, h, c]) => { b.add(1.3, h, 3.4, x, 8.4 + h / 2, -43, c); b.add(1.34, 0.4, 3.42, x, 8.4 + h * 0.75, -43, C.cream); }); b.add(3, 4, 3, 83, 10.4, -43, C.gold); b.add(1, 2, 1, 83, 8.8, -43, 0xb08420);
    // Impresora 3D trabajando.
    v = b.at(-9, S, -16); v(9, 1.2, 7, 0, 0.6, 0, C.ink); for (const x of [-4, 4]) v(0.7, 9, 0.9, x, 5.4, 0, C.steel); v(9, 0.8, 1, 0, 9.8, 0, C.ink); v(6, 0.3, 5, 0, 1.6, 0.4, 0x3a3f4d); [3, 2.6, 2.2].forEach((w, i) => v(w, 0.9, w * 0.8, 0, 2.2 + i * 0.9, 0.4, 0xf07a1a)); const head = part(g, (q) => { q.add(8, 0.4, 0.5, 0, 0, -0.6, C.steel); }); const noz = part(g, (q) => { q.add(1.2, 1.4, 1.2, 0, 0, 0, C.red); q.add(0.4, 0.6, 0.4, 0, -0.9, 0, C.gold); }); head.position.set(-9, 5.6, -15.6); steps.push((t) => noz.position.set(-9 + Math.sin(t * 2.2) * 1.4, 5.6, -15.4 + Math.sin(t * 3.1) * 0.3));
    // Pinza, cautín con humo y rollo de soldadura.
    v = b.at(4, S, -13); v(3, 0.6, 3, 0, 0.3, 0, C.blue); for (let i = 0; i < 6; i++) v(2.2, 0.28, 2.2, 0, 0.8 + i * 0.5, 0, i % 2 ? C.steel : 0x8f97a3); v(8, 0.9, 0.9, 1, 4.4, 0, 0x2f6fd0, 0, 0.42); v(3.4, 0.4, 0.4, 5.6, 6.6, 0, C.steel, 0, 0.42); steps.push(smoke(g, 11.4, 6.8, -13, 0.9, 0xd8d8d8));
    // Laptop con código, detrás del estadio.
    v = b.at(20, S, -22); v(22, 0.8, 9, 0, 0.4, 3, 0x8f97a3); v(22, 13, 0.7, 0, 7.2, -2, 0x3a3f4d); glow.add(20.6, 11.4, 0.1, 20, S + 7.3, -23.6, 0x161c33); for (let i = 0; i < 12; i++) { let x = 11 + (i % 4) * 1.1; for (let k = 0; k < 4; k++) { const w = 1 + r() * 2.8; if (x + w > 29) break; glow.add(w, 0.42, 0.1, x + w / 2, 12 - i * 0.86, -23.52, [0x7fe0a0, 0xffc45a, 0x7fc8ff, 0xff8fb0][Math.floor(r() * 4)]); x += w + 0.5; } }
    const cursor = part(g, (q) => q.add(0.4, 0.6, 0.1, 0, 0, 0, 0xffffff), true); cursor.position.set(25, 11.2, -23.4); steps.push((t) => (cursor.visible = t % 1 < 0.5));
    // Taza humeante, placa electrónica con luces y pilas.
    v = b.at(36.6, S, -16); for (let i = 0; i < 6; i++) { v(5, 0.9, 3.6, 0, 0.45 + i * 0.9, 0, i === 3 ? C.cream : C.red); v(3.6, 0.9, 5, 0, 0.45 + i * 0.9, 0, i === 3 ? C.cream : C.red); } v(3.8, 0.1, 3.6, 0, 5.42, 0, 0x4a2c1a); v(1.4, 0.7, 0.8, 3, 4, 0, C.red); v(1.4, 0.7, 0.8, 3, 1.6, 0, C.red); v(0.7, 3, 0.8, 3.6, 2.8, 0, C.red); steps.push(smoke(g, 36.6, 5, -16, 1.5));
    v = b.at(47.4, S, -11.6, 0.12); v(8, 0.3, 5, 0, 0.3, 0, 0x1f7a86); v(2.6, 0.4, 1, 0.4, 0.6, 0.4, C.ink); v(1.4, 1, 1.6, -3.6, 0.9, -1.2, C.steel); v(1, 0.8, 1.2, -3.4, 0.8, 1.4, C.ink); for (let i = 0; i < 12; i++) { v(0.36, 0.6, 0.36, -1.4 + i * 0.44, 0.7, -2.1, C.ink); v(0.36, 0.6, 0.36, -1.4 + i * 0.44, 0.7, 2.1, C.ink); } const leds = [C.green, 0xff5a4a, C.yellow].map((c, i) => { const l = part(g, (q) => q.add(0.44, 0.3, 0.44, 0, 0, 0, c), true); l.position.set(49.6 + i * 0.7, 0.2, -11.2); return l; }); steps.push((t) => leds.forEach((l, i) => (l.visible = (t * 2 + i * 0.7) % 2 < 1)));
    [[53.6, C.green], [56, 0xf07a1a]].forEach(([x, c]) => { v = b.at(x, S, -15.6); v(1.9, 6, 1.5, 0, 3, 0, c); v(1.5, 6, 1.9, 0, 3, 0, c); v(1.94, 1.2, 1.54, 0, 5.2, 0, C.ink); v(0.8, 0.4, 0.8, 0, 6.2, 0, C.steel); });
    // Multímetro, frasco de tornillos, bote con desarmadores y carretes de cable.
    v = b.at(63.4, S, -18); v(6.6, 10, 2, 0, 5, 0, C.yellow); v(5.4, 8.8, 2.1, 0, 5, 0.04, 0x2b2f3a); glow.add(4.4, 2.2, 0.1, 63.4, S + 7.9, -16.9, 0xb9d8a8); const num = board('12.6 V', 3.6, { bg: '#b9d8a8', fg: '#1d2330' }); put(g, num, 63.4, S + 7.9, -16.8); v(2.6, 2.6, 0.5, 0, 4, 1.2, C.ink, 0, 0.78); v(0.4, 1.4, 0.3, 0.3, 4.4, 1.5, C.cream, 0, -0.5); v(0.7, 0.7, 0.4, -1.4, 1.4, 1.2, C.red); v(0.7, 0.7, 0.4, 1.4, 1.4, 1.2, C.ink);
    v = b.at(74, S, -13); for (let i = 0; i < 26; i++) { v(0.9, 0.5, 0.9, (r() - 0.5) * 3, 0.5 + r() * 3.2, (r() - 0.5) * 2.4, i % 3 ? C.steel : C.gold, r() * 3); } v(4.6, 0.7, 4, 0, 4.7, 0, C.red); const jar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.4, 3.8), new THREE.MeshStandardMaterial({ color: 0xcfefff, transparent: true, opacity: 0.28, depthWrite: false })); jar.position.set(74, S + 2.2, -13); g.add(jar);
    v = b.at(30.4, S, -14); v(3, 3.6, 3, 0, 1.8, 0, 0x5a3a94); [[-0.8, C.red, 7], [0.1, C.yellow, 8.4], [0.9, C.green, 6.6]].forEach(([x, c, h]) => { v(0.3, h, 0.3, x, h / 2, 0, C.steel, 0, -x * 0.1); v(0.9, 2.4, 0.9, x * 1.6, h + 0.6, 0, c, 0, -x * 0.1); });
    [[69, -21, C.blue], [-17, -10, C.red]].forEach(([x, z, c]) => { v = b.at(x, S, z); v(4, 0.5, 4, 0, 0.25, 0, C.cream); v(4, 0.5, 4, 0, 3.4, 0, C.cream); for (let i = 0; i < 6; i++) v(3 - (i % 2) * 0.2, 0.44, 3 - (i % 2) * 0.2, 0, 0.7 + i * 0.44, 0, c); });
    // Plantita, engranes y tuercas regados.
    v = b.at(12, S, -18.5); v(3, 2.6, 3, 0, 1.3, 0, 0xb5623a); for (let i = 0; i < 8; i++) { const a = i * 0.785; v(0.7, 3.4, 0.4, Math.cos(a) * 1.1, 4.2, Math.sin(a) * 0.9, i % 2 ? 0x4f9a50 : 0x65b35c, a, -Math.cos(a) * 0.45); }
    const gears = [[8.8, 1.5, -10.4, 1.5, C.gold], [42.4, 1.2, -9.4, 1.3, C.steel]].map(([x, y, z, q, c]) => { const m = part(g, (o) => { for (let i = 0; i < 4; i++) o.add(q * 2.3, q * 0.5, 0.5, 0, 0, 0, c, 0, (i * Math.PI) / 4); for (let i = 0; i < 4; i++) o.add(q * 1.6, q * 1.6 * 0.42, 0.56, 0, 0, 0, c, 0, (i * Math.PI) / 4 + 0.39); o.add(q * 0.6, q * 0.6, 0.7, 0, 0, 0, C.ink); }); m.position.set(x, y, z); return m; }); steps.push((t) => gears.forEach((m, i) => (m.rotation.z = t * (i ? -0.6 : 0.5))));
    for (let i = 0; i < 26; i++) { const [x, z] = [-14 + r() * 92, r() < 0.6 ? 3.6 + r() * 0.6 : -8.6 - r() * 1.6]; const w = b.at(x, S, z, r() * 3); if (i % 2) { w(0.7, 0.24, 0.7, 0, 0.14, 0, C.steel); w(0.3, 0.25, 0.3, 0, 0.15, 0, C.ink); } else { w(1.3, 0.2, 0.2, 0, 0.16, 0, C.steel); w(0.24, 0.5, 0.5, -0.7, 0.26, 0, 0x8f97a3); } }
    // Regla gigante al frente.
    b.add(100, 0.24, 1.5, 31, -0.42, 5.4, C.yellow); for (let i = 0; i < 200; i++) b.add(0.07, 0.26, i % 10 ? (i % 5 ? 0.35 : 0.6) : 0.9, -18 + i * 0.5, -0.41, 4.7 + (i % 10 ? (i % 5 ? 0.17 : 0.3) : 0.45), C.ink);
    return steps;
  },
};

// 16. La ciudad robot, al atardecer
const ciudadFondo: Backdrop = {
  low: true, look: { sky: 0xffb98a, fog: [60, 150], hemi: [0xffe9d6, 0x6a5a80, 1.5], sun: [0xffc98a, 2.6] },
  build(g, b, glow) {
    const r = rand(63); const steps = base(g, b);
    b.add(220, 0.4, 120, 30, -0.75, -30, 0x6d6f8c); for (let x = -50; x < 110; x += 3) b.add(0.08, 0.41, 40, x, -0.74, -10, 0x5f617d); b.add(180, 0.1, 5, 30, -0.52, -10, 0x4a4c66); for (let x = -50; x < 110; x += 3) b.add(1.4, 0.12, 0.16, x, -0.51, -10, C.yellow);
    for (const x of GAPS) { b.add(2.2, 0.1, 14, x, -0.49, -1, 0x34364f); for (const d of [-0.6, 0, 0.6]) glow.add(0.12, 0.1, 14, x + d, -0.44, -1, 0x4fe0ff); }
    // Sol enorme y dos capas de siluetas al fondo.
    for (let y = -5; y <= 5; y++) glow.add(Math.sqrt(30 - y * y) * 2, 1, 0.2, 27, 8.5 + y, -78, y > 1 ? 0xfff0b0 : y > -2 ? 0xffd98a : 0xffb870);
    for (let i = 0; i < 44; i++) { const h = 6 + r() * 5; const x = -46 + i * 3.6; b.add(2.4 + r() * 2, h, 3, x, h / 2, -64, i % 2 ? 0xb87a96 : 0xc68a9a); if (i % 4 === 0) b.add(0.3, 3, 0.3, x, h + 1.4, -64, 0xb87a96); if (i % 5 === 0) b.add(1.4, 1.2, 1.4, x, h + 0.6, -64, 0xa86c8a); }
    for (let i = 0; i < 24; i++) { const h = 4 + r() * 5; const [x, w] = [-40 + i * 6.2 + r() * 2, 3 + r() * 2]; b.add(w, h, 3, x, h / 2, -44, [0x7a5a86, 0x86648c, 0x6d5480][i % 3]); for (let k = 0; k < 7; k++) glow.add(0.4, 0.5, 0.1, x + (r() - 0.5) * (w - 1), 1 + r() * (h - 2), -42.45, 0xffe2a0); }
    const win = (x: number, z: number, w: number, y0: number, y1: number, c = 0xffe2a0, d = 1.1) => { for (let y = y0; y < y1; y += 1.1) for (let q = -w / 2 + 0.7; q < w / 2 - 0.3; q += d) if (r() < 0.72) glow.add(0.5, 0.6, 0.06, x + q, y, z, c); };
    // Edificio con cara de robot que parpadea.
    let v = b.at(-9, S, -19); v(8, 4.4, 5, 0, 2.2, 0, 0x4f7f9a); v(6.4, 4, 4.6, 0, 6.6, 0, 0x6fa6bf); v(4.6, 0.5, 0.2, 0, 5.6, 2.35, C.ink); for (const x of [-3.6, 3.6]) v(0.8, 1.8, 1.8, x, 6.8, 0, 0xf07a1a); v(0.24, 1.4, 0.24, 0, 9.2, 0, C.steel); win(-9, -16.45, 8, 1, 3.4); const eyes = part(g, (q) => { for (const x of [-1.5, 1.5]) q.add(1.3, 1.3, 0.2, x, 0, 0, 0x9ff5ff); }, true); eyes.position.set(-9, 6.7, -16.6); steps.push((t) => (eyes.scale.y = t % 3.4 < 0.16 ? 0.1 : 1));
    // Torre reloj de engranes.
    v = b.at(3, S, -20); v(4.4, 8.4, 4, 0, 4.2, 0, 0xa85a48); for (let i = 0; i < 4; i++) v(4.8, 0.3, 4.4, 0, 0.8 + i * 1.1, 0, 0xc98a6a); tiledRoof(v, 6, 5.4, 8.4, 0x3f5878, 5); const gear = part(g, (o) => { for (let i = 0; i < 6; i++) o.add(4.4, 0.7, 0.4, 0, 0, 0, C.gold, 0, (i * Math.PI) / 6); o.add(2.6, 2.6, 0.5, 0, 0, 0, C.cream); o.add(0.2, 1.4, 0.1, 0, 0.5, 0.3, C.ink); o.add(1, 0.2, 0.1, 0.4, 0, 0.3, C.ink); }); gear.position.set(3, 6.3, -17.7); steps.push((t) => (gear.rotation.z = -t * 0.35));
    // Invernadero redondo y edificio de cajas torcidas.
    v = b.at(10.6, S, -15); for (let i = 0; i < 4; i++) v(5 - i * 1.1, 1, 4 - i * 0.8, 0, 0.5 + i, 0, i % 2 ? 0x8fe0c0 : 0x74cfae); v(5.4, 0.3, 4.4, 0, 0.1, 0, C.cream);
    [[4.6, 0x5a4a9a, 0.1], [4, 0xe0457b, -0.15], [4.6, 0xf0a53a, 0.12], [3.6, 0x3fa0a0, -0.1]].forEach(([w, c, a], i) => { b.at(14.6, S, -26)(w, 2.6, 4, a * 5, 1.3 + i * 2.6, 0, c, a); win(14.6 + a * 5, -23.7, w, 1 + i * 2.6, 2 + i * 2.6); });
    // Domo del estadio grande detrás de las tribunas.
    for (let i = 0; i < 6; i++) b.add(16 - i * 2.4, 1.1, 8, 25.6, 1 + i * 1.1, -30, i % 2 ? 0xe8e2ea : 0xcfc6d6); for (let i = 0; i < 7; i++) glow.add(1.1, 0.6, 0.1, 19.4 + i * 2.05, 1.2, -25.9, 0xffd98a);
    // Robot gigante en construcción con grúa.
    v = b.at(37, S, -20, 0, 0.8); for (const x of [-1.6, 1.6]) { v(1.6, 4, 1.8, x, 2, 0, 0x8f97a3); v(2.2, 0.8, 2.6, x, 0.4, 0.3, C.red); } v(5.4, 3.6, 2.8, 0, 5.8, 0, C.red); v(3, 1.6, 0.3, 0, 6, 1.5, C.gold); v(2.4, 2, 2.2, 0, 8.8, 0, C.cream); glow.add(1.4, 0.36, 0.1, 37, 6.7, -19.1, 0x9ff5ff); v(1.4, 4.4, 1.6, 3.6, 5.2, 0, 0x8f97a3); for (const x of [-4.8, 5.4]) for (let y = 0; y < 5; y++) { v(0.14, 2, 0.14, x, 1 + y * 2, 1.8, C.yellow); v(1.6, 0.14, 0.14, x, 2 + y * 2, 1.8, C.yellow); }
    b.add(0.6, 10.4, 0.6, 29.6, 4.7, -21, C.yellow); const jib = part(g, (q) => { q.add(12, 0.4, 0.5, 4, 0, 0, C.yellow); q.add(1.4, 1, 1, -2.4, -0.2, 0, C.ink); q.add(0.08, 3, 0.08, 7, -1.6, 0, C.ink); q.add(1.4, 1.6, 1.4, 7, -3.6, 0, 0x8f97a3); }); jib.position.set(29.6, 9.4, -21); steps.push((t) => (jib.rotation.y = Math.sin(t * 0.35) * 0.4));
    // Rascacielos espiral, fábrica con humo y torre de antenas.
    for (let i = 0; i < 9; i++) b.at(46.6, S, -22, i * 0.14)(4.4 - i * 0.22, 1.3, 4.4 - i * 0.22, 0, 0.7 + i * 1.3, 0, i % 2 ? 0x6fc0d6 : 0x9fdcea);
    v = b.at(55, S, -17); v(8, 3, 4, 0, 1.5, 0, 0x8a4a4a); for (let i = 0; i < 4; i++) v(1.4, 1.3, 4, -3 + i * 2, 3.4, 0, 0xa86a5a, 0, 0.5); [[-2.6, 7], [2.8, 8.4]].forEach(([x, h]) => { v(1.1, h, 1.1, x, h / 2, -1.4, C.cream); v(1.2, 0.7, 1.2, x, h - 0.9, -1.4, C.red); }); win(55, -14.95, 8, 0.6, 2); steps.push(smoke(g, 52.4, 6.6, -18.4, 1.5, 0xfff0e6), smoke(g, 57.8, 8, -18.4, 1.4, 0xfff0e6));
    for (let i = 0; i < 8; i++) { const w = 3.4 - i * 0.4; for (const s of [-1, 1]) b.add(0.24, 1.6, 0.24, 64.6 + s * w * 0.5, 0.3 + i * 1.5, -23, i % 2 ? C.red : C.cream, 0, s * 0.12); b.add(w, 0.2, 0.24, 64.6, 1 + i * 1.5, -23, i % 2 ? C.red : C.cream); } for (const y of [6, 9]) b.at(64.6, y, -22.4)(1.5, 1.5, 0.4, y - 7.5, 0, 0, C.cream);
    v = b.at(74, S, -18); v(7, 8, 5, 0, 4, 0, 0x3a4680); win(74, -15.45, 7, 1, 5, 0x9fe8ff); put(g, board('Voltio', 6, { bg: '#e0457b', fg: '#ffffff', sub: 'Pilas para campeones' }), 74, 6.8, -15.3); b.add(6.4, 2.6, 0.3, 74, 6.8, -15.5, C.ink);
    // Tren elevado que cruza todo.
    b.add(200, 0.4, 1.2, 30, 3.7, -14.4, 0xd8d2de); for (let x = -40; x < 104; x += 9) if (x < 13 || x > 30) b.add(0.7, 4.4, 0.7, x, 1.6, -14.4, 0xb8b0c4);
    const train = part(g, (q) => { for (let i = 0; i < 4; i++) { q.add(3.8, 1.5, 1.4, -i * 4.1, 0, 0, i ? C.cream : C.red); q.add(3.82, 0.3, 1.42, -i * 4.1, -0.45, 0, C.red); for (let k = -1; k <= 1; k++) q.add(0.8, 0.6, 1.44, -i * 4.1 + k * 1.1, 0.2, 0, 0x5cc8ff); } }); steps.push((t) => train.position.set(((t * 9) % 170) - 45, 4.7, -14.4));
    // Drones con paquete.
    for (let i = 0; i < 4; i++) { const d = part(g, (q) => { q.add(0.7, 0.24, 0.5, 0, 0, 0, C.ink); for (const x of [-0.6, 0.6]) for (const z of [-0.5, 0.5]) q.add(0.7, 0.06, 0.16, x, 0.16, z, C.steel, x + z); q.add(0.5, 0.44, 0.44, 0, -0.4, 0, [C.gold, C.green, C.red, C.blue][i]); }); steps.push((t) => { d.position.set(((t * (2 + i * 0.5) + i * 24) % 96) - 16, 5.6 + i * 0.6 + Math.sin(t * 2 + i) * 0.3, -9 - i); d.rotation.z = -0.1; }); }
    // Banqueta del frente: macetas, hidrante, botes y luminarias, sin repetir el orden.
    for (const [x, k] of [[-10, 0], [-3.6, 1], [2, 2], [7.6, 3], [16, 1], [21, 0], [26.4, 2], [34, 3], [38.6, 0], [47.6, 2], [52.4, 1], [62, 0], [67, 3], [73, 2]]) { const w = b.at(x, S, 4); if (k === 0) { w(1.8, 0.5, 0.7, 0, 0.25, 0, 0x8a4a4a); for (let i = 0; i < 4; i++) w(0.36, 0.4, 0.4, -0.6 + i * 0.4, 0.66, 0, i % 2 ? 0x5fa85a : C.pink2); } else if (k === 1) { w(0.44, 0.7, 0.44, 0, 0.35, 0, C.red); w(0.7, 0.16, 0.2, 0, 0.45, 0, C.red); w(0.3, 0.2, 0.3, 0, 0.78, 0, C.gold); } else if (k === 2) { w(0.6, 0.8, 0.6, 0, 0.4, 0, 0x3a7ac0); w(0.7, 0.14, 0.7, 0, 0.84, 0, C.ink); w(0.6, 0.8, 0.6, 0.8, 0.4, 0, 0x4a9a5a); w(0.7, 0.14, 0.7, 0.8, 0.84, 0, C.ink); } else { w(1.6, 0.12, 0.5, 0, 0.45, 0, C.wood); w(1.6, 0.4, 0.1, 0, 0.7, 0.2, C.wood); for (const d of [-0.6, 0.6]) w(0.12, 0.44, 0.44, d, 0.22, 0, C.ink); } }
    steps.push(walkers(g, 7, -7.6, -14, 78), clouds(g, 12, -74, 0xffdcc0));
    return steps;
  },
};

// 17. El parque de los robots
const parqueFondo: Backdrop = {
  low: true, look: { sky: 0x8fd3f5, fog: [62, 160], hemi: [0xffffff, 0x7f8a5a, 1.55], sun: [0xfff3d8, 2.5] },
  build(g, b, glow) {
    const r = rand(17); const steps = base(g, b); const mixc = [C.red, C.yellow, C.blue, C.green, C.purple, 0xf07a1a];
    b.add(220, 0.4, 120, 30, -0.75, -30, 0x8cc673); for (let i = 0; i < 160; i++) b.add(1.6, 0.05, 1.6, -45 + r() * 150, -0.53, -34 + r() * 46, r() < 0.5 ? 0x7fba68 : 0x99cf80); b.add(160, 0.08, 3, 30, -0.5, -9.4, 0xf0d9ae);
    for (const x of GAPS) for (let i = 0; i < 16; i++) b.add(2.2, 0.1, 1, x, -0.49, 6 - i, i % 2 ? C.cream : 0xf28bab);
    for (const [x, w, h, c] of [[-28, 40, 8, 0x6fae78], [6, 36, 9.4, 0x7dbb7a], [40, 44, 8.4, 0x64a574], [80, 46, 10, 0x74b47c]]) hill(b, x, -62, w, h, c, 0x8fcc86); for (let i = 0; i < 34; i++) { const v = b.at(-46 + i * 4.6 + r() * 2, S, -44 - r() * 7, r() * 3, 1.3 + r() * 1.2); const k = r(); if (k < 0.25) pine(v); else if (k < 0.4) maple(v); else if (k < 0.52) sakura(v); else { v(0.36, 1.4, 0.36, 0, 0.7, 0, C.woodDark); v(2.2, 1.6, 2, 0, 2.1, 0, k < 0.75 ? 0x5fa85a : 0x8cc45c); v(1.3, 0.8, 1.3, 0.2, 3.2, 0, k < 0.75 ? 0x74b866 : 0xa4d070); } }
    // Rueda de la fortuna.
    const wheel = new THREE.Group(); wheel.position.set(-7, 5.6, -19); g.add(wheel); part(wheel, (q) => { for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; for (const z of [-0.7, 0.7]) q.add(1.5, 0.26, 0.2, Math.cos(a) * 5.4, Math.sin(a) * 5.4, z, i % 2 ? C.cream : C.red, 0, a + Math.PI / 2); } for (let i = 0; i < 6; i++) q.add(10.8, 0.18, 0.18, 0, 0, 0, C.cream, 0, (i * Math.PI) / 6); q.add(1.4, 1.4, 1.8, 0, 0, 0, C.gold); });
    const cabs = Array.from({ length: 10 }, (_, i) => part(g, (q) => { q.add(1.4, 1, 1.1, 0, -0.7, 0, mixc[i % 6]); q.add(1.6, 0.24, 1.3, 0, 0.2, 0, C.cream); q.add(0.12, 0.8, 0.9, 0.6, 0, 0, C.ink); q.add(0.6, 0.5, 0.5, 0, -0.1, 0, 0x9ff5ff); })); steps.push((t) => { wheel.rotation.z = t * 0.25; cabs.forEach((c, i) => { const a = t * 0.25 + (i / 10) * Math.PI * 2; c.position.set(-7 + Math.cos(a) * 5.4, 5.6 + Math.sin(a) * 5.4, -19); }); }); for (const s of [-1, 1]) b.add(0.5, 8, 0.5, -7 + s * 2.2, 3, -20.2, C.blue, 0, s * 0.5);
    // Carpa de circo.
    let v = b.at(6.4, S, -17); for (let i = 0; i < 9; i++) v(1, 3, 6, -4 + i, 1.5, 0, i % 2 ? C.cream : C.red); for (let i = 0; i < 6; i++) v(10 - i * 1.7, 0.7, 7 - i, 0, 3.3 + i * 0.7, 0, i % 2 ? C.cream : C.red); v(0.14, 1.6, 0.14, 0, 8.2, 0, C.woodDark); v(1.1, 0.6, 0.08, 0.6, 8.6, 0, C.yellow); v(2, 2.2, 0.1, 0, 1.1, 3.03, 0x5a1f2a);
    // Montaña rusa que pasa detrás del estadio.
    const track = (u: number) => new THREE.Vector3(13 + u * 27, 6.2 + Math.sin(u * Math.PI * 4 + 0.6) * 2.6 + Math.sin(u * Math.PI * 2) * 1.2, -23 - Math.sin(u * Math.PI) * 5);
    for (let i = 0; i < 70; i++) { const p = track(i / 69); const q = track((i + 1) / 69); b.add(0.5, 0.2, 1, p.x, p.y, p.z, i % 2 ? 0xf07a1a : C.yellow, 0, Math.atan2(q.y - p.y, q.x - p.x)); if (i % 5 === 0) b.add(0.24, p.y + 0.4, 0.24, p.x, p.y / 2 - 0.3, p.z, C.cream); }
    const cars = [C.red, C.blue, C.green, C.purple].map((c) => part(g, (q) => { q.add(1, 0.6, 0.9, 0, 0.45, 0, c); q.add(0.4, 0.5, 0.4, 0, 0.95, 0, 0xf2c9a0); q.add(0.42, 0.14, 0.42, 0, 1.24, 0, C.ink); })); steps.push((t) => cars.forEach((c, i) => { const a = t * 0.16 - i * 0.045; const u = 0.5 - Math.cos(a * Math.PI) * 0.5; const p = track(u); const q = track(u + 0.01); c.position.copy(p); c.rotation.z = Math.atan2(q.y - p.y, q.x - p.x); }));
    // Carrusel de mini-sumos.
    v = b.at(36.6, S, -15); v(7, 0.4, 5, 0, 0.2, 0, C.cream); v(1.2, 4, 1.2, 0, 2.2, 0, C.gold); for (let i = 0; i < 4; i++) v(8 - i * 2, 0.6, 6 - i * 1.4, 0, 4.4 + i * 0.6, 0, i % 2 ? C.cream : C.purple); v(0.6, 0.6, 0.6, 0, 7, 0, C.gold);
    const ride = (['jaguar', 'koi', 'ryu', 'axolotl', 'brick'] as const).map((id) => npc(g, id, 0, 0, 0, 0, 1)); steps.push((t) => ride.forEach((m, i) => { const a = t * 0.6 + (i / 5) * Math.PI * 2; m.position.set(36.6 + Math.cos(a) * 2.8, 0.5 + Math.sin(t * 2 + i * 2) * 0.35, -15 + Math.sin(a) * 1.9); m.rotation.y = -a + Math.PI; }));
    // Torre de caída.
    b.add(1.2, 12, 1.2, 44.4, 5.5, -18, 0x3a7ac0); b.add(2.4, 0.8, 2.4, 44.4, 11.6, -18, C.yellow); const drop = part(g, (q) => { q.add(3.4, 0.6, 2.8, 0, 0, 0, C.red); for (let i = 0; i < 4; i++) { q.add(0.46, 0.7, 0.4, -1.2 + i * 0.8, 0.6, 1.2, mixc[i + 1]); q.add(0.38, 0.38, 0.38, -1.2 + i * 0.8, 1.1, 1.2, 0xf2c9a0); } }); steps.push((t) => { const k = (t % 6) / 6; drop.position.set(44.4, k < 0.6 ? 1 + (k / 0.6) * 8.6 : k < 0.72 ? 9.6 : 9.6 - Math.min(1, ((k - 0.72) / 0.12) ** 2) * 8.6, -18); });
    // Castillo de engranes y daruma inflable gigante.
    v = b.at(53, S, -20); v(7, 4, 4, 0, 2, 0, 0xd9c7f0); [[-3.6, 6.4], [3.6, 5.6], [0, 8]].forEach(([x, h], i) => { v(2.2, h, 2.2, x, h / 2, 0.4, [0xc3aee6, 0xf0c7dc, 0xe6daf7][i]); for (let k = 0; k < 4; k++) v(2.6 - k * 0.66, 0.6, 2.6 - k * 0.66, x, h + 0.3 + k * 0.6, 0.4, [C.purple, C.pink2, C.blue][i]); }); v(2, 2.6, 0.2, 0, 1.3, 2.1, 0x5a3a78); const cog = part(g, (o) => { for (let i = 0; i < 4; i++) o.add(2.6, 0.6, 0.3, 0, 0, 0, C.gold, 0, (i * Math.PI) / 4); o.add(0.9, 0.9, 0.4, 0, 0, 0, C.ink); }); cog.position.set(53, 5.4, -18.2); steps.push((t) => (cog.rotation.z = t * 0.8));
    const daruma = part(g, (q) => { q.add(4.6, 4.6, 4, 0, 2.6, 0, C.red); q.add(3.6, 5.6, 3.2, 0, 2.7, 0, C.red); q.add(3.2, 2.2, 0.3, 0, 3.4, 1.95, C.cream); for (const x of [-0.8, 0.8]) q.add(0.6, 0.7, 0.2, x, 3.7, 2.15, C.ink); q.add(1.4, 0.24, 0.2, 0, 2.7, 2.15, C.ink); q.add(1.8, 0.3, 0.2, 0, 1.4, 2.05, C.gold); }); daruma.position.set(64.6, S, -17); steps.push((t) => { daruma.rotation.z = Math.sin(t * 1.1) * 0.07; daruma.scale.y = 1 + Math.sin(t * 2.2) * 0.02; });
    // Puesto de algodón de azúcar, tren infantil y robot-globo.
    v = b.at(74, S, -13); v(4, 1.4, 2, 0, 0.7, 0, 0x4fc0c8); for (let i = 0; i < 6; i++) v(0.74, 0.2, 2.8, -1.85 + i * 0.74, 3.2, 0.2, i % 2 ? C.cream : 0x4fc0c8); for (const x of [-1.8, 1.8]) v(0.14, 2.4, 0.14, x, 2, 1, C.cream); [C.pink, 0x9fdcf5, C.pink2].forEach((c, i) => { v(0.9, 0.9, 0.7, -1.2 + i * 1.2, 2.3, 0.3, c); v(0.1, 0.8, 0.1, -1.2 + i * 1.2, 1.6, 0.3, C.cream); });
    const kid = part(g, (q) => { q.add(1.6, 0.9, 0.9, 0, 0.6, 0, C.green); q.add(0.8, 0.9, 0.9, -0.5, 1.3, 0, C.green); q.add(0.3, 0.7, 0.3, 0.5, 1.3, 0, C.ink); for (let i = 1; i < 4; i++) { q.add(1.4, 0.6, 0.9, -i * 1.8, 0.5, 0, mixc[i]); q.add(0.36, 0.5, 0.36, -i * 1.8, 1, 0, 0xf2c9a0); } }); steps.push((t) => kid.position.set(((t * 2.4) % 110) - 18, S, -11));
    // Globos aerostáticos, todos distintos.
    [[2, 9, -34, C.red], [22, 11, -42, C.blue], [40, 9.6, -36, C.yellow], [60, 10.6, -40, C.green], [74, 8.6, -34, C.purple]].forEach(([x, y, z, c], i) => { const m = part(g, (q) => { [2, 3, 3.4, 3, 2].forEach((w, k) => q.add(w, 0.8, w, 0, 2.4 + k * 0.8, 0, (k + i) % 2 ? c : C.cream)); q.add(1, 0.7, 1, 0, 0.4, 0, C.wood); for (const s of [-0.4, 0.4]) q.add(0.06, 1.4, 0.06, s, 1.3, 0, C.ink); }); steps.push((t) => m.position.set(x + Math.sin(t * 0.2 + i) * 2, y - 5 + Math.sin(t * 0.5 + i * 2) * 0.6, z)); });
    // Árboles de formas y colores distintos, faroles y flores al frente.
    for (const [x, z, k] of [[-13, -9, 0], [0.6, -12.4, 1], [12, -12.6, 2], [30, -11, 0], [41.6, -11.6, 1], [49, -12.6, 2], [59.4, -11.6, 0], [69.6, -10, 1], [73, -2, 2], [-11, -2, 1]]) { v = b.at(x, S, z); v(0.36, 1.6, 0.36, 0, 0.8, 0, C.woodDark); if (k === 0) { v(2, 2, 2, 0, 2.4, 0, 0x4f9a50); v(1.3, 0.8, 1.3, 0, 3.7, 0, 0x65b35c); } else if (k === 1) for (let i = 0; i < 4; i++) v(1.9 - i * 0.4, 0.7, 1.9 - i * 0.4, 0, 1.8 + i * 0.7, 0, i % 2 ? 0xf0a53a : 0xe8812f); else { v(2.2, 1, 1.8, 0, 2.1, 0, C.pink); v(1.2, 0.9, 1.2, 0.4, 2.9, 0, C.pink2); } }
    for (let i = 0; i < 30; i++) lantern(glow, b, -14 + i * 3.1, 4.6 + Math.sin(i * 1.9) * 0.2, -8.4, mixc[i % 6]); for (let i = 0; i < 9; i++) b.add(0.16, 5.4, 0.16, -14 + i * 11.4, 2, -8.4, C.cream);
    garden(b, glow, r); steps.push(clouds(g, 12, -72), walkers(g, 8, -8.8, -14, 78));
    return steps;
  },
};

export const aldea = (): World => villa(aldeaFondo);
export const granEstadio = (): World => villa(estadioFondo);
export const mesaTaller = (): World => villa(mesaFondo);
export const ciudadRobot = (): World => villa(ciudadFondo);
export const parque = (): World => villa(parqueFondo);
