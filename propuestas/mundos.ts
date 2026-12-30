import * as THREE from 'three';
import { BoxBatch } from '../src/render/boxBatch';
import { aldea, ciudadRobot, granEstadio, mesaTaller, parque } from './fondos';
import { barrioSumo, expo, mundo, noche, villaLinea } from './lineas';
import { paddock, villaTematica } from './mezclas';
import { buildFlags } from '../src/render/flags';
import { block, C, crowd, dohyo, duel, falling, floor, globe, glowMat, house, key, lantern, nobori, npc, pine, rand, sakura, tiledRoof, torii, type Cell, type World } from './kit';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const done = (g: THREE.Group, b: BoxBatch, glow?: BoxBatch) => { g.add(b.build()); if (glow) g.add(glow.build(false, glowMat())); };

// 1. El Gran Dohyo: el recinto de sumo tradicional. Todo alrededor del ring.
function granDohyo(): World {
  const cells = new Map<string, Cell>();
  floor(cells, -9, 9, -5, 6, (x, z) => (Math.abs(x) === 9 || z === 6 || z === -5 ? C.red : (x + z) % 2 ? 0xb98d5a : 0xb0834f));
  floor(cells, -3, 3, -3, 3, (x, z) => ((x + z) % 2 ? C.clay : 0xc3935a), 0.8);
  // Escalones de los cuatro lados.
  for (const [x, z] of [[-4, 0], [4, 0], [0, 4], [0, -4]]) cells.set(key(x, z), { y: 0.4, color: C.straw });
  for (const x of [-9, -8, 8, 9]) block(cells, x, x, -1, 0);
  return {
    sky: 0x2a1c1c, fog: [34, 62], hemi: [0xfff0da, 0x5a3426, 1.7], sun: [0xffe6bc, 2.2], cells, start: 'solo',
    places: [
      { id: 'solo', at: [-6, 0], icon: [-7.9, 0, -0.9, 1.7], tag: [-7.4, 2.3, 0] },
      { id: 'online', at: [6, 0], icon: [8, 1.15, -0.8, 1.05], tag: [7.4, 2.55, 0] },
      { id: 'royale', at: [0, 0], tag: [0, 1.15, 2.3] },
      { id: 'torneo', at: [-5, -4], icon: [-6.6, 0, -5.2, 1.6], tag: [-5.6, 2.5, -4.6] },
      { id: 'retos', at: [5, -4], icon: [6.7, 0, -5.2, 1.3], tag: [5.9, 2.7, -4.6] },
      { id: 'garaje', at: [-6, 4], icon: [-8, 0, 4.4, 1.25], tag: [-7.2, 2.1, 4.6] },
      { id: 'referee', at: [0, 5], tag: [2.3, 0.5, 5.4] },
      { id: 'config', at: [6, 4], icon: [7.8, 0, 4.2, 1.4], tag: [7.1, 2.3, 4.4] },
    ],
    view: (x, y, z) => ({ x: clamp(x * 0.45, -2.6, 2.6), y: 0.3, z: clamp(z * 0.4, -1.4, 1.4) + 0.5, dist: 23, tilt: 39 }),
    build(g) {
      const b = new BoxBatch();
      const glow = new BoxBatch();
      b.add(60, 0.4, 50, 0, -0.42, 0, 0x4a2f28);
      // Tarima del dohyo, más ancha abajo.
      b.add(7.5, 0.5, 7.5, 0, 0.12, 0, C.clayDark);
      dohyo(b, 0, 0, 0.8, 2.75);
      // Techo colgante de santuario, con una borla de color en cada esquina.
      const v = b.at(0, 4.9, -0.4);
      v(5, 0.18, 3.4, 0, -0.1, 0, C.gold);
      tiledRoof(v, 5.8, 4.2, 0, 0x4a5a48, 5);
      for (const [x, z, c] of [[-2.3, -1.5, 0x22242c], [2.3, -1.5, 0x2f9a6a], [-2.3, 1.5, C.cream], [2.3, 1.5, C.red]]) { v(0.34, 1.1, 0.34, x, -0.7, z, c); v(0.44, 0.16, 0.44, x, -0.2, z, C.gold); }
      v(4.6, 0.5, 0.06, 0, -0.42, 1.62, C.purple);
      // Entradas del oeste y del este: cortinas de colores.
      for (const [x, c] of [[-9.9, 0xf3ecdc], [9.9, C.red]]) { const e = b.at(x, 0, -0.5, x < 0 ? Math.PI / 2 : -Math.PI / 2); e(3.6, 0.35, 0.4, 0, 3, 0, C.woodDark); for (const d of [-1.7, 1.7]) e(0.3, 3, 0.3, d, 1.5, 0, C.woodDark); for (let i = 0; i < 4; i++) e(0.7, 1.1, 0.08, -1.1 + i * 0.74, 2.3, 0, i % 2 ? c : C.purple); }
      // Gradas de cojines, atrás y a los lados.
      const seats: [number, number, number][] = [];
      const r = rand(9);
      for (let i = 0; i < 4; i++) {
        const y = 0.2 + i * 0.6;
        b.add(30 + i * 2, y + 0.6, 1.25, 0, y / 2 - 0.3, -6.5 - i * 1.25, i % 2 ? 0x6b4433 : 0x75503c);
        for (let x = -13.5; x <= 13.5; x += 0.95) { b.add(0.8, 0.1, 0.8, x, y + 0.05, -6.5 - i * 1.25, i % 2 ? C.purple : C.red); if (r() < 0.86) seats.push([x, y + 0.1, -6.5 - i * 1.25]); }
        for (const s of [-1, 1]) {
          const x = s * (11 + i * 1.25);
          b.add(1.25, y + 0.6, 13, x, y / 2 - 0.3, 1, i % 2 ? 0x6b4433 : 0x75503c);
          for (let z = -4.6; z <= 6.4; z += 0.95) { b.add(0.8, 0.1, 0.8, x, y + 0.05, z, i % 2 ? C.purple : C.red); if (r() < 0.86) seats.push([x, y + 0.1, z]); }
        }
      }
      b.add(44, 7, 0.4, 0, 2, -11.8, 0x5a3a2c);
      for (let x = -15; x <= 15; x += 2.5) lantern(glow, b, x, 3.9, -11, x % 5 ? 0xffb060 : 0xff6a4a);
      // La mesa del juez, al frente.
      b.add(1.5, 0.55, 0.6, -1.7, 0.28, 5.7, C.wood); b.add(1.1, 0.1, 0.5, -1.7, 0.6, 5.7, C.gold);
      for (const x of [-4.2, 4.2]) { b.add(0.9, 0.5, 0.9, x, 0.25, 4.4, C.wood); b.add(0.6, 0.35, 0.6, x, 0.65, 4.4, 0xffffff); }
      done(g, b, glow);
      for (const [id, x, z, a] of [['titan', -2, -1.6, 0.8], ['brick', 2, -1.6, -0.8], ['koi', 2, 1.4, -2.3]] as const) npc(g, id, x, 0.82, z, a);
      return crowd(g, seats);
    },
  };
}

// 2. La calle del sumo: se avanza de lado; cada opción es una casa.
function calle(): World {
  const cells = new Map<string, Cell>();
  floor(cells, -4, 46, -1, 2, (x, z) => (z === -1 || z === 2 ? 0xa79f8d : (x + z) % 2 ? 0xcabf9f : 0xc2b694));
  return {
    sky: 0xf9d9c4, fog: [38, 80], hemi: [0xfff4ec, 0x7a6a58, 1.55], sun: [0xffe2bd, 2.4], cells, start: 'solo',
    places: [
      { id: 'garaje', at: [0, 0], icon: [1.6, 0, -1.9, 1.1], tag: [0, 3.55, -2.4] },
      { id: 'config', at: [6, 0], icon: [7.3, 0, -1.9, 1.2], tag: [6, 3.35, -2.4] },
      { id: 'solo', at: [12, 0], icon: [13.7, 0, -1.9, 1.4], tag: [12, 3.6, -2.4] },
      { id: 'online', at: [18, 0], icon: [18, 4.1, -3.6, 1.15], tag: [18, 2.75, -2.2] },
      { id: 'royale', at: [25, 0], tag: [25, 3.9, -4.4] },
      { id: 'retos', at: [32, 0], icon: [32, 0, -2.6, 1.9], tag: [32, 3.5, -2.4] },
      { id: 'referee', at: [37, 0], icon: [37, 0, -3, 0.85], tag: [37, 0.5, -1.3] },
      { id: 'torneo', at: [43, 0], icon: [45, 0, -1.9, 1.5], tag: [43, 4.9, -3] },
    ],
    view: (x) => ({ x: clamp(x + 0.5, 4, 40), y: 2.1, z: -0.8, dist: 18.5, tilt: 17 }),
    build(g) {
      const b = new BoxBatch();
      const glow = new BoxBatch();
      const r = rand(5);
      b.add(110, 0.4, 60, 21, -0.62, -6, C.grass);
      for (let i = 0; i < 160; i++) b.add(1, 0.1, 1, -20 + r() * 84, -0.4, -10 + r() * 15, r() < 0.5 ? C.grass2 : 0x8cbb74);
      b.add(52, 0.3, 4.4, 21, -0.36, 0.5, 0x857c6b);
      // Montaña nevada y cerros al fondo.
      for (let i = 0; i < 12; i++) b.add(30 - i * 2.35, 0.95, 5, 24, -1 + i * 0.95, -34, i > 8 ? 0xffffff : i > 7 ? 0xdde6f2 : 0x8fa3c9);
      for (let i = 0; i < 16; i++) { const h = 1 + r() * 1.6; b.add(6, h, 3, -16 + i * 5.2, h / 2 - 0.5, -20 - r() * 6, i % 2 ? 0x9cc08a : 0x8ab47c); }
      // Casas.
      house(b.at(0, 0, -4.4), 4.2, 2.8, 2.3, C.blue);
      house(b.at(6, 0, -4.4), 3.6, 2.6, 2.1, C.green, 0x5a4a3a);
      house(b.at(12, 0, -4.4), 4.4, 2.8, 2.4, C.red);
      // Online: torre de señales con antena.
      const t = b.at(18, 0, -4.4);
      house(t, 3.6, 2.6, 2.1, C.purple, 0x3a4f7a);
      for (const x of [-2.3, 2.3]) { t(0.14, 4.6, 0.14, x, 2.3, 0, C.steel); for (let i = 0; i < 3; i++) t(1 - i * 0.28, 0.1, 0.1, x, 3.6 + i * 0.4, 0, C.red); }
      // Battle Royale: dohyo al aire libre.
      b.add(6, 0.7, 4.8, 25, 0.35, -4.6, C.clayDark); b.add(5.6, 0.08, 4.4, 25, 0.74, -4.6, C.clay);
      dohyo(b, 25, -4.6, 0.78, 1.95);
      // Torneo: el gran recinto, al final de la calle.
      const a = b.at(43, 0, -5.4);
      house(a, 6.4, 3.4, 2.6, C.purple, 0x4a5a48); a(4.6, 1, 2.6, 0, 3.7, 0, C.cream); tiledRoof(a, 5.8, 3.6, 4.2, 0x4a5a48, 5);
      torii(b.at(-3.2, 0, -1.9, 0.5)); torii(b.at(39.9, 0, -2.4));
      // Banderolas, cerezos, faroles y barda.
      for (const [x, c] of [[9.2, C.red], [15.1, C.blue], [21.4, C.purple], [28.9, C.green], [29.8, C.red], [47.4, C.gold]]) nobori(b.at(x, 0, -2.4), c);
      for (const x of [3.1, 21, 28.6, 34.8, 48.6, -5.6]) sakura(b.at(x, 0, -4.6, x, 1.1));
      for (let x = -4; x < 47; x += 3) { const h = 3.35 - Math.abs(((x + 4) % 6) - 3) * 0.12; if (Math.abs(x - 18) > 2) lantern(glow, b, x + 1.4, h + 0.5, -2.2); }
      for (let x = -5; x <= 47; x += 2) { b.add(0.14, 0.5, 0.14, x, 0, 3.1, C.woodDark); b.add(2, 0.1, 0.08, x + 1, 0.15, 3.1, C.wood); }
      done(g, b, glow);
      const fight = duel(g, 'titan', 'tanuki', 25, 0.78, -4.6, 0.85);
      npc(g, 'axolotl', 9.4, 0, -1, 0.5, 0.8); npc(g, 'kitsune', 22, 0, -1, -0.4, 0.8); npc(g, 'brick', 35, 0, -1, 0.3, 0.8);
      const petals = falling(g, 150, 0.14, [C.pink, C.pink2, 0xffdbe6], [-8, 50, -8, 4, 7]);
      return (time) => { fight(time); petals(time); };
    },
  };
}

// 3. La montaña del campeón: terrazas en zigzag hasta la cima.
function montana(): World {
  const cells = new Map<string, Cell>();
  const levels = [[-8, 8, 4, 6, 0], [-7, 7, -1, 1, 1.6], [-6, 6, -6, -4, 3.2], [-4, 4, -12, -9, 4.8]] as const;
  const tone = [[C.grass, C.grass2], [0x9fc07c, 0x93b571], [0xc3b48f, 0xb9a983], [0xf4f7fb, 0xe6edf5]];
  levels.forEach(([x0, x1, z0, z1, y], i) => floor(cells, x0, x1, z0, z1, (x, z) => tone[i][(x + z) & 1], y));
  // Escaleras: dos escalones entre terraza y terraza, de lados alternados.
  for (const [x, z, y] of [[6, 3, 0], [-5, -2, 1.6], [0, -7, 3.2]]) for (const dx of [0, 1]) for (const k of [0, 1])
    cells.set(key(x + dx, z - k), { y: y + (k + 1) * 0.533, color: k ? 0xd8cfba : 0xc9bfa8 });
  return {
    sky: 0xa9d4ee, fog: [40, 90], hemi: [0xf6fbff, 0x5f7a52, 1.5], sun: [0xfff1d8, 2.4], cells, start: 'solo',
    places: [
      { id: 'garaje', at: [-5, 5], icon: [-7, 0, 4.4, 1.35], tag: [-6.2, 2.4, 4.4] },
      { id: 'solo', at: [0, 5], icon: [1.7, 0, 3.9, 1.5], tag: [0.8, 1.9, 3.9] },
      { id: 'config', at: [4, 5], icon: [5.3, 0, 5.8, 1], tag: [4.7, 0.4, 6.4] },
      { id: 'online', at: [3, 0], icon: [5.6, 2.8, -0.4, 1.1], tag: [4.4, 4.2, -0.4] },
      { id: 'royale', at: [-3, 0], tag: [-1.5, 2, 1.4] },
      { id: 'retos', at: [-2, -5], icon: [-4.2, 3.2, -5.4, 1.4], tag: [-3.4, 6, -5.2] },
      { id: 'referee', at: [3, -5], icon: [4.9, 3.2, -5.6, 0.8], tag: [4.2, 5.9, -5.2] },
      { id: 'torneo', at: [0, -10], icon: [2.6, 4.8, -10.2, 1.5], tag: [0, 8.9, -11.6] },
    ],
    view: (x, y, z) => ({ x: clamp(x * 0.35, -2, 2), y: y * 0.95 + 0.9, z: clamp(z, -9.5, 5) - 1.4, dist: 21, tilt: 33 }),
    build(g) {
      const b = new BoxBatch();
      const glow = new BoxBatch();
      const r = rand(21);
      // Cuerpo de la montaña: un escalón de roca por terraza, más ancho que ella.
      levels.forEach(([x0, x1, , z1, y], i) => {
        const next = levels[i + 1];
        const back = next ? next[3] : z1 - 7;
        const h = y + 5;
        b.add(x1 - x0 + 1.2, h, z1 - back + 1.4, 0, y - 0.42 - h / 2, (z1 + back) / 2 + 0.2, i > 2 ? 0x8b97a8 : [0x8c7a5c, 0x857457, 0x7d715d][i]);
        for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const w = 1 + r() * 1.8; const t = y - 0.6 - r() * 1.2; b.add(w, t + 5, 1.6, s * (x1 + 0.6 + r() * 1.6), (t - 5) / 2, z1 - r() * (z1 - back + 2), [0x8c7a5c, 0x7d6c50, 0x7fa564][k % 3]); }
        // Farolitos en la orilla.
        for (let x = x0; x <= x1; x += 4) if (!(i === 1 && x > 4)) { b.add(0.14, 0.7, 0.14, x, y + 0.35, z1 + 0.42, C.woodDark); glow.add(0.26, 0.3, 0.26, x, y + 0.8, z1 + 0.42, 0xffb050); }
      });
      b.add(90, 0.5, 60, 0, -3.4, 0, 0x6fa35c);
      for (let i = 0; i < 26; i++) { const h = 1 + r() * 5; const x = (r() < 0.5 ? -1 : 1) * (15 + r() * 22); b.add(5, h, 5, x, h / 2 - 3.3, -24 + r() * 26, i % 2 ? 0x7fb069 : 0x8ebc78); }
      // Dohyo de la segunda terraza.
      dohyo(b, -4.4, 0, 1.6, 1.35);
      torii(b.at(6.5, 0, 3.9, 0, 0.72)); torii(b.at(-4.5, 1.6, -1.2, 0, 0.72)); torii(b.at(0.5, 3.2, -6.2, 0, 0.72));
      for (const [x, y, z] of [[-8, 0, 6], [8.2, 0, 4], [-7, 1.6, -1], [7, 1.6, 1], [6.4, 3.2, -4]]) pine(b.at(x, y, z, 0, 0.8));
      for (const [x, y, z] of [[-2.6, 0, 3.7], [0.4, 1.6, -1.2], [-6.2, 3.2, -4]]) sakura(b.at(x, y, z, x, 0.8));
      // Pagoda del torneo en la cima.
      const p = b.at(0, 4.8, -13);
      for (let i = 0; i < 3; i++) { const w = 4 - i * 0.8; p(w, 1, w * 0.7, 0, 0.5 + i * 1.75, 0, i ? C.cream : 0xf3ecdc); for (const s of [-1, 1]) p(0.2, 1, w * 0.7 + 0.1, s * w * 0.5, 0.5 + i * 1.75, 0, C.red); tiledRoof(p, w + 1.3, w * 0.7 + 1.1, 1.05 + i * 1.75, C.red, 3); }
      p(1.1, 0.9, 0.1, 0, 0.45, 1.42, C.ink); p(0.16, 1.5, 0.16, 0, 6.2, 0, C.gold);
      for (const x of [-3.6, 3.9]) nobori(b.at(x, 4.8, -11.8, 0, 0.8), x < 0 ? C.red : C.blue);
      done(g, b, glow);
      block(cells, 1, 4, -12, -11); block(cells, -4, -1, -12, -11); block(cells, 0, 0, -12, -12);
      npc(g, 'titan', -5.1, 1.62, 0, Math.PI / 2, 0.62); npc(g, 'saru', -3.8, 1.62, 0.3, -Math.PI / 2, 0.62);
      block(cells, -6, -4, 0, 0);
      const clouds = Array.from({ length: 7 }, (_, i) => { const c = new BoxBatch(); c.add(3.4, 0.6, 1.4, 0, 0, 0, 0xffffff); c.add(1.9, 0.7, 1.2, 0.3, 0.5, 0, 0xffffff); c.add(1.4, 0.5, 1.2, -1.5, 0.2, 0.3, 0xeef6fc); const m = c.build(false); m.position.set(0, 1.5 + (i % 4) * 1.9, -15 + i * 1.6); g.add(m); return m; });
      const snow = falling(g, 60, 0.1, [0xffffff], [-6, 6, -14, -8, 11]);
      return (t) => { clouds.forEach((c, i) => { const x = ((t * 0.5 + i * 11) % 60) - 30; c.position.x = x; c.position.z = Math.abs(x) < 12 ? -17 - (i % 3) : -15 + i * 1.6; }); snow(t); };
    },
  };
}

// 4. La villa internacional: áreas separadas, cada una con su propio aspecto.
function villa(): World {
  const cells = new Map<string, Cell>();
  const zones = [
    { name: 'Plaza', c: [0, 0], w: 4, d: 3 }, { name: 'Estadio', c: [0, -14], w: 7, d: 4 }, { name: 'Online', c: [17, 0], w: 5, d: 3 },
    { name: 'Retos', c: [0, 12], w: 5, d: 3 }, { name: 'Taller', c: [-17, 0], w: 5, d: 3 },
  ] as const;
  const tone = [[0xe8dfca, 0xddd3bc], [0x8d93a8, 0x848aa0], [0x2c2f5c, 0x343870], [0xe9c87e, 0xe0bd70], [0xaab0ba, 0x9fa5b0]];
  const rim = [C.gold, C.red, 0x4fe0ff, 0xf07a1a, C.yellow];
  zones.forEach(({ c: [cx, cz], w, d }, i) => floor(cells, cx - w, cx + w, cz - d, cz + d, (x, z) => (Math.abs(x - cx) === w || Math.abs(z - cz) === d ? rim[i] : tone[i][(x + z) & 1])));
  const bridge = (x: number, z: number) => ((x + z) & 1 ? 0xc79a62 : 0xb98a52);
  floor(cells, 5, 11, -1, 1, bridge); floor(cells, -11, -5, -1, 1, bridge); floor(cells, -1, 1, 4, 8, bridge); floor(cells, -1, 1, -9, -4, bridge);
  block(cells, 0, 0, 0, 0);
  const zoneAt = (x: number, z: number) => zones.reduce((a, q) => (Math.hypot(q.c[0] - x, q.c[1] - z) < Math.hypot(a.c[0] - x, a.c[1] - z) ? q : a));
  return {
    sky: 0xbfe3f5, fog: [44, 90], hemi: [0xf4faff, 0x55708a, 1.55], sun: [0xfff3dc, 2.4], cells, start: 'solo',
    places: [
      { id: 'solo', at: [-4, -13], icon: [-5.7, 0, -14.4, 1.5], tag: [-4.9, 2.2, -14] },
      { id: 'royale', at: [0, -11], tag: [0, 0.4, -10.2] },
      { id: 'torneo', at: [4, -13], icon: [5.6, 0, -14.4, 1.5], tag: [4.9, 2.3, -14] },
      { id: 'online', at: [17, 1], icon: [17, 1.6, -1.6, 1.4], tag: [17, 3.4, -1.4] },
      { id: 'retos', at: [-3, 12], icon: [-3, 0, 10, 1.7], tag: [-3, 3.1, 10] },
      { id: 'referee', at: [3, 12], icon: [3.2, 0, 10, 0.85], tag: [3.2, 0.5, 11.2] },
      { id: 'garaje', at: [-19, 1], icon: [-19, 0, -1, 1.7], tag: [-19, 2.6, -1] },
      { id: 'config', at: [-14, 1], icon: [-14, 0, -1, 1.5], tag: [-14, 2.4, -1] },
    ],
    zones: zones.map((q) => ({ name: q.name, at: q.name === 'Plaza' ? [0, 2] : q.name === 'Estadio' ? [0, -11] : [q.c[0], q.c[1] + 1], has: (x, z) => zoneAt(x, z) === q })),
    view(x, _y, z) { const q = zoneAt(x, z); return { x: q.c[0] + (x - q.c[0]) * 0.15, y: 0.7, z: q.c[1] + (z - q.c[1]) * 0.15 + (q.name === 'Estadio' ? 0.4 : 0), dist: q.name === 'Estadio' ? 20 : 17.5, tilt: 38 }; },
    build(g) {
      const b = new BoxBatch();
      const glow = new BoxBatch();
      const r = rand(31);
      b.add(120, 0.4, 100, 0, -2.4, 0, 0x3f8fc4);
      for (let i = 0; i < 150; i++) b.add(1.4 + r() * 2, 0.08, 0.3, -45 + r() * 90, -2.15, -40 + r() * 70, r() < 0.5 ? 0x7fc0e4 : 0x5aa8d8);
      zones.forEach(({ c: [cx, cz], w, d }, i) => { b.add(w * 2 + 1.5, 1.9, d * 2 + 1.5, cx, -1.36, cz, C.stoneDark); b.add(w * 2 + 1.6, 0.25, d * 2 + 1.6, cx, -0.6, cz, rim[i]); });
      for (const [x, z, w, d] of [[8, 0, 6, 3], [-8, 0, 6, 3], [0, 6, 3, 4], [0, -7, 3, 5]]) for (const s of [-1, 1]) w > d ? b.add(w, 0.16, 0.14, x, 0.45, z + s * 1.55, C.red) : b.add(0.14, 0.16, d, x + s * 1.55, 0.45, z, C.red);
      // Plaza: globo en su fuente y mástiles.
      b.add(1.6, 0.5, 1.6, 0, 0.25, 0, C.cream); b.add(1, 0.5, 1, 0, 0.7, 0, C.gold);
      for (const [x, z] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) sakura(b.at(x, 0, z, 0, 0.7));
      // Estadio con gradas, luces y pista.
      const seats: [number, number, number][] = [];
      for (let i = 0; i < 4; i++) { const y = 0.3 + i * 0.6; b.add(17 + i * 1.6, y + 1.6, 1, 0, y / 2 - 0.8, -19 - i, i % 2 ? 0x5a6183 : 0x666e92); for (let x = -8; x <= 8; x += 0.7) seats.push([x, y, -19 - i]); for (const s of [-1, 1]) { b.add(1, y + 1.6, 9, s * (8.3 + i), y / 2 - 0.8, -14.6, i % 2 ? 0x5a6183 : 0x666e92); for (let z = -18; z <= -10.6; z += 0.75) seats.push([s * (8.3 + i), y, z]); } }
      for (const x of [-12.6, 12.6]) { b.add(0.4, 6, 0.4, x, 2, -20, 0x3a4160); glow.add(1.8, 0.9, 0.2, x, 5, -19.8, 0xfff4c8); }
      b.add(5.2, 0.3, 4.4, 0, 0.05, -14, C.cream); b.add(4.8, 0.06, 4, 0, 0.22, -14, 0x23262f);
      block(cells, -2, 2, -16, -12);
      // Online: noche de neón, pantallas y antenas.
      for (const [x, c, h] of [[13, 0xff4fa3, 2.6], [21, 0x4fe0ff, 2.6], [17, 0x7a5cff, 3.6]] as const) { b.add(2.6, h, 0.4, x, h / 2, -4, 0x14162e); glow.add(2.3, h * 0.55, 0.06, x, h * 0.62, -3.77, c); for (let k = 0; k < 3; k++) b.add(0.4, 0.4, 0.08, x - 0.6 + k * 0.6, h * 0.62, -3.73, 0x14162e); }
      for (const x of [14.6, 19.4]) { b.add(0.14, 4.4, 0.14, x, 2.2, -4, C.steel); glow.add(0.3, 0.3, 0.3, x, 4.5, -4, 0xff4a4a); }
      b.add(2, 0.5, 2, 17, 0.2, -1.6, 0x14162e); glow.add(2.1, 0.08, 2.1, 17, 0.42, -1.6, 0x4fe0ff);
      block(cells, 16, 18, -3, -1);
      // Retos: feria con banderines.
      for (const x of [-5.4, 5.4]) nobori(b.at(x, 0, 9.2), x < 0 ? C.blue : C.green);
      for (let i = 0; i < 17; i++) b.add(0.4, 0.4, 0.05, -4.8 + i * 0.6, 3.5 - Math.sin((i / 16) * Math.PI) * 0.7, 9.1, [C.red, C.yellow, C.blue, C.green][i % 4], 0, 0.78);
      block(cells, -4, -2, 9, 10); block(cells, 2, 4, 9, 10);
      // Taller: boxes con herramientas y llantas.
      for (const x of [-21.4, -16.5, -12.4]) { b.add(0.8, 1.2, 0.6, x, 0.6, -2.6, C.red); for (let k = 0; k < 3; k++) b.add(0.7, 0.06, 0.05, x, 0.3 + k * 0.35, -2.28, C.steel); }
      for (let k = 0; k < 3; k++) b.add(0.8, 0.28, 0.8, -21.4, 0.14 + k * 0.29, 1.8, C.ink, k * 0.2);
      block(cells, -22, -12, -3, -1);
      done(g, b, glow);
      const flags = buildFlags(0); flags.position.set(0, 0, -17.9); g.add(flags);
      const ball = globe(); ball.position.set(0, 1.9, 0); g.add(ball);
      const jump = crowd(g, seats);
      const fight = duel(g, 'titan', 'jaguar', 0, 0.25, -14, 1);
      npc(g, 'quetzal', 14, 0, 1, 0.5); npc(g, 'koi', 20, 0, 1, -0.5); npc(g, 'brick', -17, 0, 1.6, 0.4);
      const party = falling(g, 70, 0.14, [C.red, C.yellow, C.blue, C.green], [-9, 9, -19, -9, 8]);
      return (t) => { jump(t); fight(t); party(t); ball.children[0].rotation.y = t * 0.4; };
    },
  };
}

// 5. La mesa del torneo: tu robot de tamaño real, entre las cosas de una competencia de mini-sumo.
function mesa(): World {
  const cells = new Map<string, Cell>();
  floor(cells, -13, 13, -6, 6, (x, z) => { void x; return [0xc08a55, 0xb9834f, 0xc4905c, 0xb67f4b][((z % 4) + 4) % 4]; });
  // El dohyo de metal: disco negro con orilla blanca.
  for (let z = -3; z <= 3; z++) for (let x = -3; x <= 3; x++) if (Math.hypot(x, z) < 3.5) cells.set(key(x, z), { y: 0.3, color: 0x23262f });
  return {
    sky: 0x5c6c86, fog: [36, 74], hemi: [0xf6f9ff, 0x7a5c44, 1.7], sun: [0xfff4e0, 2.3], cells, start: 'solo',
    places: [
      { id: 'solo', at: [-2, 0], tag: [-2, 1.75, -1.3] },
      { id: 'royale', at: [2, 0], tag: [2, 1.75, -1.3] },
      { id: 'online', at: [8, -1], tag: [8.6, 4.7, -4] },
      { id: 'garaje', at: [-8, -1], tag: [-8.7, 4, -3.6] },
      { id: 'torneo', at: [0, -5], tag: [0, 1.15, -5.9] },
      { id: 'referee', at: [5, 5], tag: [7, 2.4, 4.9] },
      { id: 'retos', at: [-5, 5], tag: [-7.2, 2.2, 4.6] },
      { id: 'config', at: [11, 3], tag: [11.6, 2.6, 1.6] },
    ],
    view: (x, _y, z) => ({ x: clamp(x * 0.62, -5.5, 5.5), y: 0.8, z: clamp(z * 0.5, -2.2, 2) - 0.4, dist: 24, tilt: 37 }),
    build(g) {
      const b = new BoxBatch();
      const glow = new BoxBatch();
      const r = rand(41);
      b.add(28, 1.1, 14, 0, -0.96, 0, 0x8a5c34); b.add(28.4, 0.35, 14.4, 0, -0.6, 0, 0x9c6a3e);
      // Gimnasio al fondo, con duela, gradas y pancarta.
      b.add(120, 0.4, 90, 0, -9, -10, 0xb98a58);
      for (let i = 0; i < 9; i++) b.add(120, 0.42, 0.3, 0, -8.98, -40 + i * 8, i % 3 ? 0xa87a4a : C.cream);
      b.add(120, 40, 1, 0, 8, -46, 0x46536b);
      for (let i = 0; i < 5; i++) b.add(80, 2.4, 3, 0, -7 + i * 2.2, -30 - i * 3, i % 2 ? 0x3a4a78 : 0x445690);
      for (let i = 0; i < 90; i++) { const k = i % 5; b.add(1.1, 2, 1, -38 + r() * 76, -4.9 + k * 2.2, -30 - k * 3, [0xe8483f, 0x2f8cff, 0xffd23f, 0x3fbf77, 0xf3ecdc, 0xa56be0][Math.floor(r() * 6)]); }
      // Laptop: online.
      const l = b.at(8.8, 0, -4.2, -0.18);
      l(5.4, 0.3, 3, 0, 0.15, 0.6, 0x3a3f4c); l(5.4, 3.6, 0.25, 0, 2, -1.05, 0x2a2e39);
      for (let z = 0; z < 4; z++) for (let x = 0; x < 11; x++) l(0.36, 0.1, 0.3, -2.1 + x * 0.42, 0.34, 0 + z * 0.4, x === 5 && z === 2 ? C.gold : 0x20242e);
      glow.at(8.8, 0, -4.2, -0.18)(4.9, 3.1, 0.06, 0, 2.05, -0.9, 0x2a62c8);
      block(cells, 6, 11, -6, -3);
      // Caja de herramientas: taller.
      const t = b.at(-8.8, 0, -4.4, 0.2);
      t(5, 1.7, 2.4, 0, 0.85, 0, C.red); t(5.1, 0.2, 2.5, 0, 1.7, 0, C.ink); t(5, 1.4, 0.25, 0, 2.6, -1.3, 0xa82a22); for (const x of [-1.4, 1.4]) t(0.7, 0.5, 0.15, x, 1.4, 1.25, C.steel);
      for (const [x, c, h] of [[-1.8, C.yellow, 1.3], [-0.9, C.blue, 1.6], [0.2, 0xf07a1a, 1.2], [1.4, C.green, 1.5]] as const) { t(0.36, h, 0.36, x, 1.7 + h / 2, 0, c); t(0.16, 0.5, 0.16, x, 1.95 + h, 0, C.steel); }
      block(cells, -12, -6, -6, -3);
      // Trofeo: torneo.
      const p = b.at(0, 0, -7);
      p(2.2, 0.8, 1.6, 0, 0.4, 0, C.ink); p(1.4, 0.3, 0.06, 0, 0.45, 0.82, C.gold); p(0.5, 1.1, 0.5, 0, 1.3, 0, 0xb08420); p(1.8, 0.5, 1.3, 0, 2, 0, C.gold); p(2.3, 1.7, 1.6, 0, 3, 0, C.gold); p(1.9, 0.1, 1.2, 0, 3.86, 0, 0xb08420);
      for (const s of [-1, 1]) { p(0.3, 1.2, 0.4, s * 1.75, 3.1, 0, 0xf4cf5c); p(0.5, 0.26, 0.4, s * 1.4, 3.6, 0, 0xf4cf5c); p(0.5, 0.26, 0.4, s * 1.4, 2.6, 0, 0xf4cf5c); }
      p(0.5, 0.5, 0.1, 0, 3, 0.82, C.cream);
      block(cells, -1, 1, -6, -6);
      // Marcador y banderas del juez: reto del día.
      const m = b.at(7.4, 0, 5, -0.25);
      m(3.4, 1.7, 0.7, 0, 0.95, 0, C.ink); m(3.6, 0.2, 1, 0, 0.1, 0, C.steel);
      const e = glow.at(7.4, 0, 5, -0.25);
      const digit = (x: number, on: number[], c: number) => [[0, 0.5, 0.4, 0.1], [0, 0, 0.4, 0.1], [0, -0.5, 0.4, 0.1], [-0.22, 0.25, 0.1, 0.42], [0.22, 0.25, 0.1, 0.42], [-0.22, -0.25, 0.1, 0.42], [0.22, -0.25, 0.1, 0.42]].forEach(([dx, dy, w, h], i) => on.includes(i) && e(w, h, 0.05, x + dx, 0.98 + dy, 0.38, c));
      digit(-1, [4, 6], 0xff5a4a); digit(-0.35, [0, 1, 2, 4, 5], 0xff5a4a); digit(0.45, [0, 1, 2, 3, 4, 5, 6], 0x5af08a); digit(1.1, [0, 1, 2, 3, 6], 0x5af08a);
      block(cells, 6, 9, 4, 5);
      // Hoja de retos con lápiz, y cajita de regalo.
      const h = b.at(-7.8, 0, 4.6, 0.15);
      h(3.4, 0.06, 3, 0, 0.03, 0, 0xfdfaf0); for (let i = 0; i < 5; i++) { h(0.26, 0.05, 0.26, -1.3, 0.08, -1.1 + i * 0.52, i < 2 ? C.green : 0xd8d2c0); h(1.7 - (i % 2) * 0.4, 0.05, 0.12, 0, 0.08, -1.1 + i * 0.52, 0x8d95a8); }
      h(0.28, 0.28, 2.8, 2.1, 0.16, 0.1, C.yellow, 0.2); h(0.3, 0.3, 0.3, 1.8, 0.16, -1.35, 0x2a2e39, 0.2);
      h(1.3, 1.1, 1.3, -0.3, 0.6, -1.8, C.purple); h(1.36, 1.14, 0.3, -0.3, 0.6, -1.8, C.gold); h(0.3, 1.14, 1.36, -0.3, 0.6, -1.8, C.gold); h(0.8, 0.3, 0.3, -0.3, 1.3, -1.8, C.gold);
      block(cells, -9, -7, 2, 4);
      // Multímetro: ajustes.
      const u = b.at(11.9, 0, 1.2, -0.2);
      u(2.2, 0.7, 3, 0, 0.35, 0, C.yellow); u(1.7, 0.1, 0.9, 0, 0.74, -0.85, 0xbcd6b0); u(1, 0.18, 1, 0, 0.76, 0.35, C.ink); u(0.14, 0.12, 0.6, 0, 0.9, 0.2, C.cream); for (const x of [-0.6, 0, 0.6]) u(0.28, 0.12, 0.28, x, 0.74, 1.2, x ? C.ink : C.red);
      block(cells, 11, 13, 0, 2);
      for (const [w, d] of [[7.2, 3.4], [5.6, 5.6], [3.4, 7.2]]) b.add(w, 0.28, d, 0, 0.13, 0, 0x23262f);
      // Orilla blanca del dohyo, tornillos, batería y cables.
      for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; b.add(0.66, 0.34, 0.34, Math.sin(a) * 3.75, 0.13, Math.cos(a) * 3.75, C.cream, a); }
      for (const s of [-1, 1]) b.add(0.14, 0.03, 1.3, s * 0.7, 0.32, 0, 0xb5754a);
      for (let i = 0; i < 16; i++) { const x = -12.5 + r() * 25; const z = r() < 0.5 ? 6.3 : -2.3 + r(); if (Math.hypot(x, z) < 4.6) continue; b.add(0.14, 0.14, 0.42, x, 0.08, z, C.steel, r() * 3); b.add(0.26, 0.16, 0.14, x, 0.09, z, 0x8d95a0, r() * 3); }
      b.add(1.6, 0.7, 0.9, -11.8, 0.35, 0.4, 0x2f6fd0, 0.3); b.add(0.5, 0.3, 0.2, -11, 0.5, 0.1, C.yellow, 0.3); block(cells, -13, -11, 0, 1);
      for (let i = 0; i < 9; i++) { b.add(0.12, 0.1, 0.5, 12 - i * 0.12, 0.05, -2.2 + i * 0.36, C.red, Math.sin(i) * 0.4); }
      done(g, b, glow);
      const ball = globe(); ball.scale.setScalar(1.15); ball.position.set(8.7, 2.1, -4); g.add(ball);
      npc(g, 'titan', -0.5, 0.32, -2.1, 0.1, 0.9); npc(g, 'brick', 0.7, 0.32, 2.2, 2.9, 0.9);
      return (time) => { ball.children[0].rotation.y = time * 0.5; };
    },
  };
}

export const WORLDS: (() => World)[] = [granDohyo, calle, montana, villa, mesa, paddock, villaTematica, villaLinea, expo, noche, mundo, barrioSumo, aldea, granEstadio, mesaTaller, ciudadRobot, parque];
