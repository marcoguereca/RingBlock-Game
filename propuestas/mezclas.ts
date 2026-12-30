import * as THREE from 'three';
import { BoxBatch } from '../src/render/boxBatch';
import { buildFlags } from '../src/render/flags';
import { buildLook } from '../src/render/models';
import { stockBuild } from '../src/data/parts';
import { block, board, C, chevrons, crowd, dohyo, duel, falling, floor, glowMat, house, key, lantern, nobori, npc, pine, rand, sakura, stand, tiledRoof, tyres, type Cell, type Way, type World } from './kit';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const put = (g: THREE.Group, m: THREE.Object3D, x: number, y: number, z: number, rx = 0, ry = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, 0); g.add(m); return m; };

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
export function dish(v: ReturnType<BoxBatch['at']>): void {
  v(0.24, 1.5, 0.24, 0, 0.75, 0, C.steel); v(1.7, 1.2, 0.14, 0, 1.9, 0.1, C.cream, 0, 0, -0.5); v(1.2, 1.7, 0.13, 0, 1.9, 0.1, C.cream, 0, 0, -0.5); v(0.12, 0.12, 0.9, 0, 2.1, 0.55, C.red, 0, 0, -0.5);
}

// 6. El paddock del sumo: una calle como de Fórmula 1 (la 2) con áreas distintas (la 4).
export function paddock(): World {
  const cells = new Map<string, Cell>();
  // La calle: asfalto con piano rojo y blanco en las dos orillas.
  floor(cells, -3, 62, 0, 3, (x, z) => (z === 3 || z === 0 ? (x & 1 ? C.red : 0xf6f3ea) : (x + z) & 1 ? 0x4a4e5b : 0x454956));
  const area = (x0: number, x1: number, z0: number, a: number, c: number) => floor(cells, x0, x1, z0, -1, (x, z) => ((x + z) & 1 ? a : c));
  area(-3, 12, -3, 0xaab0ba, 0x9fa5b0);
  area(15, 28, -3, 0x565b69, 0x505562);
  area(31, 46, -9, 0xd9b27c, 0xd0a870);
  area(49, 62, -3, 0xf0cf8c, 0xe8c57e);
  floor(cells, 35, 41, -9, -4, (x, z) => ((x + z) & 1 ? C.clay : 0xc3935a), 0.5);
  const zones = [['Boxes', -3, 13.5, 3], ['Salida', 13.5, 29.5, 21], ['Estadio', 29.5, 47.5, 38], ['Fans', 47.5, 63, 55]] as const;
  return {
    sky: 0xa9d8f2, fog: [42, 90], hemi: [0xf6fbff, 0x6a6a72, 1.55], sun: [0xfff1d8, 2.4], cells, start: 'solo',
    places: [
      { id: 'garaje', at: [2, -2], icon: [4.7, 0, -3.4, 1.1], tag: [2, 4.35, -4] },
      { id: 'config', at: [9, -2], icon: [9, 0, -4.8, 1.35], tag: [9, 4.35, -4] },
      { id: 'solo', at: [18, -2], icon: [16.2, 0, -3.6, 1.25], tag: [18.4, 0.55, -3.3] },
      { id: 'online', at: [26, -2], icon: [26, 5.3, -5.6, 0.95], tag: [26, 1.5, -3.4] },
      { id: 'royale', at: [38, -5], tag: [38, 0.9, -3.6] },
      { id: 'torneo', at: [44, -3], icon: [44.2, 0, -5.4, 1.9], tag: [44.2, 3, -5.3] },
      { id: 'retos', at: [52, -2], icon: [52, 0, -4.4, 1.9], tag: [52, 3.5, -4.2] },
      { id: 'referee', at: [59, -2], icon: [59, 0, -4.6, 0.85], tag: [59, 0.5, -3.1] },
    ],
    zones: zones.map(([name, a, b, x]) => ({ name, at: [x, 1], has: (px) => px >= a && px < b })),
    signs: [
      { at: [13.5, 0, -2.6], text: 'Salida', sub: 'Solitario y online', way: 'derecha', to: [21, 1] },
      { at: [13.5, 1.12, -3], text: 'Boxes', sub: 'Taller y ajustes', way: 'izquierda', to: [6, 1] },
      { at: [29.5, 0, -2.6], text: 'Estadio', sub: 'Torneo y Battle Royale', way: 'derecha', to: [38, 1] },
      { at: [29.5, 1.12, -3], text: 'Salida', sub: 'Solitario y online', way: 'izquierda', to: [21, 1] },
      { at: [47.5, 0, -2.6], text: 'Fans', sub: 'Retos y premios', way: 'derecha', to: [55, 1] },
      { at: [47.5, 1.12, -3], text: 'Estadio', sub: 'Torneo y Battle Royale', way: 'izquierda', to: [38, 1] },
    ],
    view: (x, _y, z) => ({ x: clamp(x, 5, 55), y: 1.4, z: -0.2 + Math.min(0, z + 2) * 0.35, dist: 19, tilt: 25 }),
    build(g) {
      const b = new BoxBatch();
      const glow = new BoxBatch();
      const r = rand(12);
      const seats: [number, number, number][] = [];
      b.add(130, 0.4, 70, 30, -0.62, -10, C.grass);
      for (let i = 0; i < 120; i++) b.add(1.4, 0.1, 1.4, -20 + r() * 100, -0.4, -22 + r() * 30, i % 2 ? C.grass2 : 0x8cbb74);
      b.add(68, 0.3, 4.6, 29.5, -0.36, 1.5, 0x33363f);
      // Raya de en medio y barrera de pacas de paja, como la orilla del dohyo.
      for (let x = -2; x <= 61; x += 3) b.add(1.4, 0.02, 0.12, x, 0.02, 1.5, 0xf6f3ea);
      for (let x = -3; x <= 62; x += 1.1) b.add(1, 0.42, 0.5, x, 0, 6.6, Math.round(x) % 3 ? C.straw : 0xd8bd78);
      // Pista de enfrente, por donde pasan robots a toda velocidad.
      b.add(90, 0.3, 2, 30, -0.42, 5.2, 0x3c404b);

      // Boxes: uno por equipo, cada quien con su color.
      for (const [x, w, color] of [[2, 5.6, C.blue], [9, 5, C.green]] as const) { pit(b, glow, x, -5.2, w, color); }
      for (const [x, color, name] of [[-4.6, C.purple, 'Tanuki'], [14.4, 0xf07a1a, 'Titan']] as const) { pit(b, glow, x, -7, 4.6, color); put(g, board(name, 2.8, { bg: `#${color.toString(16).padStart(6, '0')}`, fg: '#ffffff' }), x, 3.36, -5.26); }
      npc(g, 'tanuki', -4.6, 0.05, -6.6, 0.4); npc(g, 'brick', 2.6, 0.05, -5.2, 0.5);
      tyres(b.at(6, 0, -3.8), 4, C.yellow); tyres(b.at(12, 0, -5.6), 3, C.red);

      // Salida: semáforo en un torii, parrilla pintada y tribuna.
      stand(b, seats, 15.5, 22.5, -7.6, 4, 0x46557f);
      const gate = b.at(18.4, 0, -4.7); for (const x of [-2.5, 2.5]) { gate(0.36, 4, 0.36, x, 2, 0, C.red); gate(0.55, 0.4, 0.55, x, 0.2, 0, C.ink); } gate(6.4, 0.34, 0.5, 0, 4.1, 0, C.red); gate(6.9, 0.2, 0.62, 0, 4.36, 0, C.ink); gate(5.2, 0.95, 0.3, 0, 3.3, 0, 0x14161f);
      for (const x of [18, 21, 24]) for (const z of [1, 2]) { const px = x + (z - 1) * 1.4; b.add(1.2, 0.02, 0.1, px, 0.025, z - 0.42, 0xffffff); b.add(1.2, 0.02, 0.1, px, 0.025, z + 0.42, 0xffffff); b.add(0.1, 0.02, 0.9, px + 0.6, 0.025, z, 0xffffff); }
      const lamps = [0xff3b2f, 0x4dff7a].map((color) => { const l = new BoxBatch(); for (let i = 0; i < 5; i++) { l.add(0.6, 0.6, 0.1, 16.6 + i * 0.9, 3.3, -4.5, color); } const m = l.build(false, glowMat()); g.add(m); return m; });
      // Online: la torre de control, con pantallas y antenas.
      const t = b.at(26, 0, -5.6);
      t(4.4, 2.4, 2.4, 0, 1.2, 0, 0x2a2f55); t(3, 1, 1.8, 0, 2.8, 0, C.cream); t(5, 1.2, 2.8, 0, 3.7, 0, 0x2a2f55); t(5.3, 0.2, 3.1, 0, 4.38, 0, 0x4fe0ff);
      glow.add(4.6, 0.7, 0.06, 26, 3.75, -4.17, 0x7ff0ff); for (const [dx, c] of [[-1.4, 0xff4fa3], [0, 0x4fe0ff], [1.4, 0x8d6bff]]) { glow.add(1.2, 0.9, 0.06, 26 + dx, 1.35, -4.36, c); b.add(0.3, 0.3, 0.08, 26 + dx, 1.35, -4.32, 0x14162e); }
      dish(b.at(23, 0, -5.8, 0.5)); dish(b.at(29, 0, -6, -0.5, 1.1));

      // Estadio: el dohyo con su techo de santuario, tribunas y podio.
      b.add(7.8, 0.4, 6.8, 38, 0.05, -6.5, C.clayDark); dohyo(b, 38, -6.5, 0.5, 2.6);
      cells.set(key(38, -3), { y: 0, color: C.straw });
      stand(b, seats, 31.5, 45, -11.2, 5, 0x7b3f45);
      const v = b.at(38, 5.6, -9.6); v(5, 0.18, 2.2, 0, -0.1, 0, C.gold); tiledRoof(v, 6, 3, 0, 0x4a5a48, 4);
      for (const [x, c] of [[-2.4, C.cream], [2.4, C.red]]) v(0.34, 1.1, 0.34, x, -0.7, 0.9, c);
      for (const [x, c] of [[31.2, C.red], [33, C.blue], [46.6, C.gold]]) nobori(b.at(x, 0, -7.2, 0, 1.1), c);
      for (const x of [30.2, 47.6]) { b.add(0.3, 6, 0.3, x, 3, -11, 0x3a4160); glow.add(1.7, 0.8, 0.2, x, 6, -10.8, 0xfff4c8); }

      // Zona de fans: feria con banderines y tienda.
      for (let i = 0; i < 24; i++) b.add(0.42, 0.42, 0.05, 49.6 + i * 0.53, 4.6 - Math.abs(Math.sin((i / 24) * Math.PI * 2)) * 0.6, -4.9, [C.red, C.yellow, C.blue, C.green][i % 4], 0, 0.78);
      for (const x of [49.4, 62.2]) b.add(0.16, 4.8, 0.16, x, 2.4, -4.9, C.woodDark);
      house(b.at(55.5, 0, -7), 3.4, 2.4, 2.2, C.purple); sakura(b.at(49.6, 0, -6.6)); sakura(b.at(62.4, 0, -6.4));
      for (let i = 0; i < 12; i++) seats.push([53.8 + (i % 4) * 0.9, 0, -4.8 - Math.floor(i / 4) * 0.7]);
      // Meta a cuadros al final de la calle.
      for (let i = 0; i < 4; i++) for (let k = 0; k < 8; k++) b.add(0.5, 0.02, 0.5, 60.8 + i * 0.5, 0.03, -0.2 + k * 0.5, (i + k) & 1 ? 0x14161f : 0xffffff);

      // Anuncios de la barrera, árboles y cerros.
      ['Mini Rumble', 'Embiste', 'Dohyo', 'Sumo de robots'].forEach((text, i) => put(g, board(text, 3.4, { bg: ['#c8352b', '#1a2549', '#2f7d4f', '#f3ecdc'][i], fg: i === 3 ? '#1d2330' : '#ffffff' }), [-1.2, 12.4, 33, 57][i], 0.42, i === 1 ? -5.1 : -9.4));
      for (const x of [-9, 0, 7, 12, 24, 28.6, 52, 58.6, 66]) pine(b.at(x, 0, -10.5 - (x % 3), 0, 1.4));
      for (let i = 0; i < 18; i++) { const h = 1.5 + r() * 2.5; b.add(6.4, h, 3, -18 + i * 5.6, h / 2 - 0.5, -24 - r() * 6, i % 2 ? 0x9cc08a : 0x8ab47c); }
      for (let i = 0; i < 12; i++) b.add(30 - i * 2.35, 0.95, 5, 30, -1 + i * 0.95, -42, i > 8 ? 0xffffff : 0x8fa3c9);
      g.add(b.build(), glow.build(false, glowMat()));

      const jump = crowd(g, seats);
      const fight = duel(g, 'jaguar', 'ryu', 38, 0.52, -7.4, 0.95);
      const arrows = chevrons(g, [13, 29, 47].flatMap((x): [number, number, Way][] => [[x - 1, 2, 'derecha'], [x, 2, 'derecha'], [x + 1, 2, 'derecha'], [x + 1, 1, 'izquierda'], [x, 1, 'izquierda'], [x - 1, 1, 'izquierda']]));
      const racers = (['speedy', 'koi', 'coyote'] as const).map((id) => { const m = buildLook(stockBuild(id)); m.root.rotation.y = Math.PI / 2; m.root.scale.setScalar(0.85); g.add(m.root); return m; });
      npc(g, 'titan', 21.6, 0, 1, Math.PI / 2, 0.8); npc(g, 'kitsune', 25.4, 0, 2, Math.PI / 2, 0.8); npc(g, 'axolotl', 56, 0, -2.4, 0.4, 0.8);
      const confetti = falling(g, 90, 0.14, [C.red, C.yellow, C.blue, C.green], [30, 48, -11, 0, 8]);
      return (time) => {
        jump(time); fight(time); arrows(time); confetti(time);
        const phase = time % 7;
        lamps[0].visible = phase < 4.4; lamps[1].visible = !lamps[0].visible;
        racers.forEach((m, i) => { m.root.position.set(((time * (8.5 + i * 0.7) + i * 21) % 86) - 14, -0.24, 4.9 + (i % 2) * 0.7); m.spinWheels(time * 20); });
      };
    },
  };
}

// 7. La villa temática: la 4, con cada isla de su tema y carteles en cada salida.
export function villaTematica(): World {
  const cells = new Map<string, Cell>();
  const Z = [['Plaza', 0, 0, 5, 4], ['Estadio', 0, -16, 8, 5], ['Online', 19, 0, 6, 4], ['Festival', 0, 14, 7, 4], ['Taller', -19, 0, 6, 4]] as const;
  const paint: ((x: number, z: number, edge: boolean) => number)[] = [
    (x, z, e) => (e ? C.gold : Math.hypot(x, z) < 3.3 ? ((x + z) & 1 ? 0xd9c9a6 : 0xcdbb95) : (x + z) & 1 ? C.grass : C.grass2),
    (x, z, e) => (e ? C.red : (x + z) & 1 ? 0xd2a06a : 0xc89560),
    (x, z, e) => (e ? 0x4fe0ff : !(x % 3) || !(z % 3) ? 0x40469a : 0x1e2148),
    (x, z, e) => (e ? 0x8a3a5c : (x + z) & 1 ? 0xb99a78 : 0xae8f6d),
    (x, z, e) => (e ? ((x + z) & 1 ? C.yellow : C.ink) : (x + z) & 1 ? 0x8b93a3 : 0x828a9a),
  ];
  Z.forEach(([, cx, cz, w, d], i) => floor(cells, cx - w, cx + w, cz - d, cz + d, (x, z) => paint[i](x, z, Math.abs(x - cx) === w || Math.abs(z - cz) === d)));
  const plank = (x: number, z: number) => ((x + z) & 1 ? 0xc84a3a : 0xbb4133);
  floor(cells, 6, 12, -1, 1, plank); floor(cells, -12, -6, -1, 1, plank); floor(cells, -1, 1, 5, 9, plank); floor(cells, -1, 1, -10, -5, plank);
  floor(cells, -3, 3, -18, -13, (x, z) => ((x + z) & 1 ? C.clay : 0xc3935a), 0.5);
  block(cells, -1, 1, -1, 0);
  const at = (x: number, z: number) => Z.reduce((a, q) => (Math.hypot(q[1] - x, q[2] - z) < Math.hypot(a[1] - x, a[2] - z) ? q : a));
  const stops: [number, number][] = [[0, 2], [0, -12], [19, 2], [0, 13], [-19, 2]];
  return {
    sky: 0xa8dcf4, fog: [46, 92], hemi: [0xf4faff, 0x55708a, 1.55], sun: [0xfff3dc, 2.4], cells, start: 'solo',
    places: [
      { id: 'solo', at: [-6, -14], icon: [-6.4, 0, -16.6, 1.6], tag: [-6.4, 2.2, -16.4] },
      { id: 'royale', at: [0, -14], tag: [0, 0.95, -12.6] },
      { id: 'torneo', at: [6, -14], icon: [6.4, 0, -16.6, 1.7], tag: [6.4, 2.6, -16.4] },
      { id: 'online', at: [19, 1], icon: [19, 2, -1.6, 1.35], tag: [19, 3.6, -1.4] },
      { id: 'retos', at: [-4, 13], icon: [-4, 0, 11, 1.7], tag: [-4, 3.1, 11] },
      { id: 'referee', at: [4, 13], icon: [4.2, 0, 11, 0.85], tag: [4.2, 0.5, 12.2] },
      { id: 'garaje', at: [-20, 1], tag: [-20, 3.9, -1.2] },
      { id: 'config', at: [-15, 1], icon: [-15, 0, -1.4, 1.6], tag: [-15, 2.6, -1.3] },
    ],
    zones: Z.map((q, i) => ({ name: q[0], at: stops[i], has: (x, z) => at(x, z) === q })),
    signs: [
      { at: [3.3, 0, -3.6], text: 'Estadio', sub: 'Pelear y torneo', way: 'arriba', to: stops[1] },
      { at: [4.4, 0, 2.4], text: 'Online', sub: 'Rivales de verdad', way: 'derecha', to: stops[2], size: 2.5 },
      { at: [-4.4, 0, 2.4], text: 'Taller', sub: 'Arma tu robot', way: 'izquierda', to: stops[4], size: 2.5 },
      { at: [2.6, 0, 4.2], text: 'Festival', sub: 'Retos y premios', way: 'abajo', to: stops[3], size: 2.4 },
      { at: [3.2, 0, -10.8], text: 'Plaza', sub: 'Online, taller y retos', way: 'abajo', to: stops[0] },
      { at: [13.6, 0, 2.5], text: 'Plaza', sub: 'Estadio, taller y retos', way: 'izquierda', to: stops[0], size: 2.5 },
      { at: [-13.6, 0, 2.5], text: 'Plaza', sub: 'Estadio, online y retos', way: 'derecha', to: stops[0], size: 2.5 },
      { at: [0, 0, 9.4], text: 'Plaza', sub: 'Estadio, online y taller', way: 'arriba', to: stops[0], size: 2.3 },
    ],
    view(x, _y, z) { const q = at(x, z); const big = q[0] === 'Estadio'; return { x: q[1] + (x - q[1]) * 0.15, y: 0.6, z: q[2] + (z - q[2]) * 0.15 + (big ? 1.6 : 0.7), dist: big ? 24 : 20.5, tilt: 38 }; },
    build(g) {
      const b = new BoxBatch();
      const glow = new BoxBatch();
      const r = rand(31);
      const seats: [number, number, number][] = [];
      // Mar con olas, islotes y pinos.
      b.add(140, 0.4, 120, 0, -2.4, 0, 0x3f94c9);
      for (let i = 0; i < 190; i++) b.add(1.4 + r() * 2, 0.08, 0.3, -52 + r() * 104, -2.15, -46 + r() * 84, r() < 0.5 ? 0x86c8ea : 0x5aa8d8);
      Z.forEach(([, cx, cz, w, d], i) => { b.add(w * 2 + 1.5, 1.9, d * 2 + 1.5, cx, -1.36, cz, i === 2 ? 0x14162e : C.stoneDark); b.add(w * 2 + 1.7, 0.25, d * 2 + 1.7, cx, -0.6, cz, [C.gold, C.red, 0x4fe0ff, 0xf28bab, C.yellow][i]); });
      for (const [x, z] of [[-10, -8], [11, -8.5], [-10.5, 8], [11, 8], [-28, 9], [29, 9]]) { b.add(3, 1.6, 2.6, x, -1.7, z, C.stoneDark); b.add(2.6, 0.4, 2.2, x, -0.8, z, C.grass); pine(b.at(x, -0.6, z, 0, 0.85)); }
      // Puentes rojos con barandal y faroles.
      for (const [x, z, w, d] of [[9, 0, 7, 3], [-9, 0, 7, 3], [0, 7, 3, 5], [0, -7.5, 3, 6]]) for (const s of [-1, 1]) {
        const wide = w > d; const len = wide ? w : d;
        wide ? b.add(w, 0.14, 0.14, x, 0.62, z + s * 1.55, C.red) : b.add(0.14, 0.14, d, x + s * 1.55, 0.62, z, C.red);
        for (let k = 0; k <= 2; k++) { const o = (k - 1) * (len / 2 - 0.3); b.add(0.18, 0.9, 0.18, wide ? x + o : x + s * 1.55, 0.35, wide ? z + s * 1.55 : z + o, C.red); if (k !== 1) glow.add(0.26, 0.26, 0.26, wide ? x + o : x + s * 1.55, 0.95, wide ? z + s * 1.55 : z + o, 0xffc45a); }
      }

      // Plaza: estatua dorada de un campeón sobre un dohyo, con cerezos.
      b.add(3.1, 0.5, 2.1, 0, 0.25, -0.5, C.stone); b.add(2.5, 0.5, 1.6, 0, 0.7, -0.5, C.cream);
      for (const [x, z] of [[-4.2, -3.2], [-2.4, -3.4]]) sakura(b.at(x, 0, z, 0, 0.75));
      for (const x of [-2.2, 2]) lantern(glow, b, x, 1.15, -3.9);

      // Estadio: dohyo redondo, techo de santuario, tribunas y marcador.
      b.add(7.6, 0.4, 6.6, 0, 0.05, -15.5, C.clayDark); dohyo(b, 0, -15.5, 0.5, 2.5);
      stand(b, seats, -9, 9, -22.4, 5, 0x7b3f45);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const y = 0.5 + i * 0.65; b.add(1.05, y + 2, 10, s * (9.5 + i * 1.05), y / 2 - 1, -17, i % 2 ? 0x7b3f45 : 0x944c53); for (let z = -21.4; z <= -13; z += 0.75) seats.push([s * (9.5 + i * 1.05), y, z]); }
      const roof = b.at(0, 6, -19.6); roof(5, 0.18, 2.2, 0, -0.1, 0, C.gold); tiledRoof(roof, 6, 3, 0, 0x4a5a48, 4); for (const [x, c] of [[-2.4, C.cream], [2.4, C.red]]) roof(0.34, 1.1, 0.34, x, -0.7, 0.9, c);
      for (const [x, c] of [[-7.8, C.red], [7.4, C.blue]]) nobori(b.at(x, 0, -19.6, 0, 1.1), c);
      for (const x of [-13, 13]) { b.add(0.4, 8, 0.4, x, 2.6, -22, 0x3a4160); glow.add(1.8, 0.9, 0.2, x, 6.4, -21.8, 0xfff4c8); }

      // Online: estación de señales con pantallas, antenas y dos lugares frente a frente.
      for (const [x, c, h] of [[14.6, 0xff4fa3, 3], [23.4, 0x4fe0ff, 3], [19, 0x8d6bff, 4.2]] as const) { b.add(3, h, 0.4, x, h / 2, -5, 0x14162e); glow.add(2.7, h * 0.55, 0.06, x, h * 0.62, -4.77, c); }
      put(g, board('VS', 1.9, { bg: '#8d6bff', fg: '#ffffff' }), 19, 2.95, -4.7);
      dish(b.at(16.8, 0, -4, 0.4)); dish(b.at(21.3, 0, -4, -0.4));
      for (const x of [14, 24]) for (let k = 0; k < 2; k++) { const z = -3.2 + k * 1.3; b.add(0.9, 1.9, 1, x, 0.95, z, 0x14162e); for (let i = 0; i < 5; i++) glow.add(0.6, 0.07, 0.05, x, 0.4 + i * 0.32, z + 0.52, i % 2 ? 0x4dff9a : 0x4fe0ff); }
      b.add(2.2, 0.7, 2.2, 19, 0.3, -1.6, 0x14162e); glow.add(2.3, 0.08, 2.3, 19, 0.6, -1.6, 0x4fe0ff);
      for (const [x, c] of [[16, 0x2f8cff], [22, 0xffd23f]]) glow.add(1.5, 0.05, 1.5, x, 0.03, 2, c);
      block(cells, 13, 14, -4, -1); block(cells, 24, 25, -4, -1); block(cells, 18, 20, -3, -1); block(cells, 15, 23, -4, -4);

      // Festival japonés: tambor, puestos, faroles y cerezos.
      for (let i = 0; i < 11; i++) lantern(glow, b, -6.5 + i * 1.3, 3.5 - Math.sin((i / 10) * Math.PI) * 0.5, 9.9, i % 2 ? 0xffb050 : 0xff5a4a);
      for (const x of [-7, 7]) b.add(0.18, 3.8, 0.18, x, 1.9, 9.9, C.woodDark);
      const drum = b.at(-6.3, 0, 15.6, 0.5); drum(1.5, 0.3, 0.9, 0, 0.25, 0, C.woodDark); drum(1.3, 1.3, 1, 0, 1.05, 0, C.red); drum(1.5, 0.9, 0.9, 0, 1.05, 0, C.red); drum(1, 1, 0.1, 0, 1.05, 0.52, C.cream); drum(0.3, 0.3, 0.12, 0, 1.05, 0.54, C.ink);
      const doll = b.at(6.3, 0, 15.8, -0.4); doll(1.3, 1.3, 1.1, 0, 0.65, 0, C.red); doll(0.9, 0.7, 0.1, 0, 0.85, 0.56, C.cream); for (const x of [-0.22, 0.22]) doll(0.17, 0.2, 0.06, x, 0.95, 0.62, C.ink); doll(0.5, 0.1, 0.06, 0, 0.65, 0.62, C.gold);
      for (const [x, z] of [[-6.6, 11.2], [6.8, 10.9]]) sakura(b.at(x, 0, z, 0, 0.75));
      block(cells, -5, -2, 10, 11); block(cells, 2, 6, 10, 11); block(cells, -7, -6, 15, 16); block(cells, 6, 7, 15, 16); block(cells, -7, -6, 10, 12); block(cells, 6, 7, 10, 12);

      // Taller: box abierto, grúa con un robot colgando, banda y llantas.
      pit(b, glow, -20, -2.4, 6, C.blue);
      put(g, board('Taller', 2.6, { bg: '#2f8cff', fg: '#ffffff' }), -20, 3.36, -0.66);
      const crane = b.at(-24.2, 0, 1.6); crane(0.4, 4.2, 0.4, 0, 2.1, 0, C.yellow); crane(3.2, 0.34, 0.4, 1.3, 4.2, 0, C.yellow); crane(0.7, 0.7, 0.7, -0.4, 4.1, 0, C.ink); crane(0.06, 1.7, 0.06, 2.4, 3.3, 0, C.ink); crane(0.9, 0.12, 0.9, 2.4, 2.45, 0, C.steel);
      b.add(3.4, 0.5, 1.1, -21.6, 0.25, 3.3, C.ink); for (let i = 0; i < 6; i++) b.add(0.1, 0.04, 1, -23 + i * 0.56, 0.52, 3.3, C.steel);
      tyres(b.at(-16.7, 0, -2.6), 4, C.red); tyres(b.at(-24.3, 0, -2.8), 3, C.yellow); tyres(b.at(-13.6, 0, -3), 3, C.blue);
      block(cells, -23, -17, -4, -1); block(cells, -25, -24, 1, 2); block(cells, -23, -20, 3, 3); block(cells, -25, -24, -4, -2); block(cells, -16, -13, -4, -1);
      g.add(b.build(), glow.build(false, glowMat()));

      const flags = buildFlags(0); flags.position.set(0, 0, -21.3); g.add(flags);
      const gold = new THREE.MeshStandardMaterial({ color: 0xffcf4a, roughness: 0.35, metalness: 0.45, emissive: 0x5a3a00 });
      const statue = npc(g, 'speedy', 0, 0.95, -0.5, 0.5, 1.9);
      statue.traverse((o) => { if (o instanceof THREE.Mesh) o.material = gold; });
      const hung = npc(g, 'koi', -21.8, 1.5, 1.6, 0.5, 0.8);
      npc(g, 'brick', -21.6, 0.52, 3.3, 0.8, 0.8); npc(g, 'quetzal', 16, 0.05, 2, Math.PI / 2, 0.95); npc(g, 'koi', 22, 0.05, 2, -Math.PI / 2, 0.95); npc(g, 'saru', 2, 0, 15.6, -0.4, 0.8);
      const jump = crowd(g, seats);
      const fight = duel(g, 'titan', 'jaguar', 0, 0.52, -16.6, 1);
      const party = falling(g, 80, 0.14, [C.red, C.yellow, C.blue, C.green], [-10, 10, -23, -11, 8]);
      const petals = falling(g, 60, 0.14, [C.pink, C.pink2], [-8, 8, 8, 18, 6]);
      const arrows = chevrons(g, [
        ...[-10, -9, -6, -5].map((z): [number, number, Way] => [0, z, z < -7 ? 'abajo' : 'arriba']), ...[5, 6, 8, 9].map((z): [number, number, Way] => [0, z, z < 7 ? 'abajo' : 'arriba']),
        ...[6, 7, 11, 12].map((x): [number, number, Way] => [x, 0, x < 9 ? 'derecha' : 'izquierda']), ...[-6, -7, -11, -12].map((x): [number, number, Way] => [x, 0, x > -9 ? 'izquierda' : 'derecha']),
      ]);
      // Mensajes que viajan entre las dos antenas.
      const data = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x4fe0ff : 0xff4fa3, toneMapped: false })); g.add(m); return m; });
      return (t) => {
        jump(t); fight(t); party(t); petals(t); arrows(t);
        hung.rotation.y = 0.5 + Math.sin(t) * 0.5;
        data.forEach((m, i) => { const k = (t * 0.35 + i / 6) % 1; m.position.set(16.8 + k * 4.5, 2.6 + Math.sin(k * Math.PI) * 1.9, -3.4); });
      };
    },
  };
}
