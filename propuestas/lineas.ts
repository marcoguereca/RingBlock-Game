import * as THREE from 'three';
import { BoxBatch } from '../src/render/boxBatch';
import { buildFlags } from '../src/render/flags';
import { dish, pit } from './mezclas';
import { block, board, C, crowd, dohyo, duel, falling, floor, glowMat, house, key, lantern, nobori, npc, pine, rand, sakura, stand, tiledRoof, torii, tyres, type Cell, type Place, type Sign, type World } from './kit';

// Propuestas 8 a 11: una sola calle con cuatro áreas de temas distintos. Al frente, una pista blanca
// con línea negra por la que corren seguidores de línea: ellos son los rápidos, no los mini-sumos.

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const css = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
type Zone = NonNullable<World['zones']>[number];
type Tone = (x: number, z: number) => number;
const mix = (a: number, b: number): Tone => (x, z) => ((x + z) & 1 ? a : b);

/** Centro y mitad del ancho de cada área, de izquierda a derecha. */
const A = { taller: [4, 6], estadio: [21, 8], online: [37, 5], fiesta: [51, 6] } as const;
const ORDER = ['taller', 'estadio', 'online', 'fiesta'] as const;
type Area = (typeof ORDER)[number];
const HAS: Record<Area, string> = { taller: 'Arma tu robot y ajustes', estadio: 'Pelear y torneo', online: 'Rivales de verdad', fiesta: 'Retos y premios' };
const LINE = 3.75;
const lineZ = (x: number) => LINE + Math.sin(x * 0.42) * 0.42;

interface Theme {
  names: Record<Area, string>;
  street: Tone;
  bridge: Tone;
  ground: Record<Area, Tone>;
  ring: Tone;
  look: Pick<World, 'sky' | 'fog' | 'hemi' | 'sun'>;
  /** Plazas en los extremos: el mini-sumo dorado al inicio y el Yokozuna dorado al final. */
  ends?: boolean;
  /** Color de la pista y de la línea (de noche, la línea brilla); `false` la quita. */
  track?: false | { deck: number; line: number; glow?: boolean; edge?: number };
  tags?: Partial<Record<Place['id'], [number, number, number]>>;
  icons?: Partial<Record<Place['id'], [number, number, number, number] | null>>;
  build(g: THREE.Group, b: BoxBatch, glow: BoxBatch, seats: [number, number, number][]): ((t: number) => void)[];
}

/** Seguidor de línea: tarjeta plana, dos llantas atrás y una barra ancha de sensores al frente. Mira a +x. */
function follower(color: number, night: boolean): THREE.Group {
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
  g.scale.setScalar(night ? 1.35 : 1.25);
  return g;
}

function linea(t: Theme): World {
  const cells = new Map<string, Cell>();
  const [x0, x1] = t.ends ? [-8, 69] : [-2, 57];
  floor(cells, x0, x1, 0, 2, (x, z) => ((t.ends && (x < -2 || x > 58)) || ORDER.some((k) => Math.abs(x - A[k][0]) <= A[k][1]) ? t.street(x, z) : t.bridge(x, z)));
  for (const k of ORDER) floor(cells, A[k][0] - A[k][1], A[k][0] + A[k][1], k === 'estadio' ? -9 : -4, -1, t.ground[k]);
  if (t.ends) for (const [a, z] of [[-8, -3], [59, 69]]) floor(cells, a, z, -4, -1, mix(0xe6cf8f, 0xdcc37f));
  floor(cells, 18, 24, -9, -4, t.ring, 0.5);
  block(cells, x0, x1, -4, -4);
  if (t.ends) { block(cells, -7, -4, -3, -2); block(cells, 62, 66, -3, -2); }
  for (let x = 18; x <= 24; x++) cells.get(key(x, -4))!.block = false;
  const tag = (id: Place['id'], d: [number, number, number]) => t.tags?.[id] ?? d;
  const icon = (id: Place['id'], d: [number, number, number, number]) => (t.icons?.[id] === null ? undefined : (t.icons?.[id] ?? d));
  const places: Place[] = [
    { id: 'config', at: [0, -2], icon: icon('config', [0, 0, -4.2, 1.5]), tag: tag('config', [0, 2.6, -4.2]) },
    { id: 'garaje', at: [6, -2], icon: icon('garaje', [6, 0, -4.4, 1.6]), tag: tag('garaje', [6, 3, -4.4]) },
    { id: 'solo', at: [15, -2], icon: icon('solo', [15, 0, -4.4, 1.7]), tag: tag('solo', [15, 2.4, -4.3]) },
    { id: 'royale', at: [21, -5], tag: tag('royale', [21, 0.95, -3.5]) },
    { id: 'torneo', at: [27, -2], icon: icon('torneo', [27, 0, -4.6, 1.8]), tag: tag('torneo', [27, 2.8, -4.5]) },
    { id: 'online', at: [37, -2], icon: icon('online', [37, 1.9, -4.7, 1.35]), tag: tag('online', [37, 3.5, -4.4]) },
    { id: 'retos', at: [48, -2], icon: icon('retos', [48, 0, -4.5, 1.8]), tag: tag('retos', [48, 3.3, -4.4]) },
    { id: 'referee', at: [54, -2], icon: icon('referee', [54, 0, -4.9, 0.85]), tag: tag('referee', [54, 0.5, -3.5]) },
  ];
  // En cada unión, un poste con dos tableros: el de la derecha abajo y el de la izquierda arriba.
  const signs: Sign[] = [12, 30, 43.5].flatMap((x, i): Sign[] => {
    const [l, r] = [ORDER[i], ORDER[i + 1]];
    return [
      { at: [x, 0, -1], text: t.names[r], sub: HAS[r], way: 'derecha', to: [A[r][0], 1] },
      { at: [x, 1.12, -1.4], text: t.names[l], sub: HAS[l], way: 'izquierda', to: [A[l][0], 1] },
    ];
  });
  if (t.ends) signs.push(
    { at: [58, 0, -1], text: 'Yokozuna', sub: 'El gran campeón', way: 'derecha', to: [64, 1] },
    { at: [58, 1.12, -1.4], text: t.names.fiesta, sub: HAS.fiesta, way: 'izquierda', to: [A.fiesta[0], 1] },
  );
  const last = t.ends ? 58 : 99;
  return {
    ...t.look, cells, places, signs, start: 'solo',
    zones: [...ORDER.map((k, i): Zone => ({ name: t.names[k], at: [t.ends && !i ? 3 : A[k][0], 1], has: (x) => x >= [-9, 11.5, 30.5, 43.5][i] && x < [11.5, 30.5, 43.5, last][i] })), ...(t.ends ? [{ name: 'Yokozuna', at: [64, 1], has: (x: number) => x >= last } as Zone] : [])],
    view: (x, _y, z) => ({ x: t.ends ? clamp(x, 0, 62) : clamp(x, 5, 50), y: 1.5, z: 0.1 + Math.min(0, z + 2) * 0.35, dist: 20.4, tilt: 27 }),
    build(g) {
      const b = new BoxBatch();
      const glow = new BoxBatch();
      const seats: [number, number, number][] = [];
      if (t.track === false) {
        const steps = t.build(g, b, glow, seats);
        g.add(b.build(), glow.build(false, glowMat()));
        if (seats.length) steps.push(crowd(g, seats));
        return (time) => steps.forEach((f) => f(time));
      }
      const track = t.track ?? { deck: 0xf4f4ef, line: 0x14161f };
      // La pista: tablero blanco, orilla y línea negra que serpentea.
      b.add(67, 0.3, 2.1, 27.5, -0.3, LINE, track.deck);
      b.add(67, 0.34, 0.1, 27.5, -0.27, LINE - 1.06, track.edge ?? C.red); b.add(67, 0.34, 0.1, 27.5, -0.27, LINE + 1.06, track.edge ?? C.red);
      const ink = track.glow ? glow : b;
      for (let x = -6; x < 61; x += 0.3) ink.add(0.36, 0.03, 0.15, x, -0.14, lineZ(x), track.line, -Math.atan(Math.cos(x * 0.42) * 0.42 * 0.42));
      // Túneles por donde entran y salen los seguidores de línea.
      for (const x of [-5.2, 60.2]) { b.add(1.8, 1.1, 2.4, x, 0.35, LINE, C.ink); b.add(2, 0.2, 2.6, x, 0.95, LINE, C.gold); }
      const steps = t.build(g, b, glow, seats);
      g.add(b.build(), glow.build(false, glowMat()));
      if (seats.length) steps.push(crowd(g, seats));
      const runners = [C.green, C.purple, 0xf07a1a, C.blue, C.red].map((c) => { const m = follower(c, !!track.glow); g.add(m); return m; });
      steps.push((time) => runners.forEach((m, i) => {
        const x = ((time * 6.4 + i * 13.08) % 65.4) - 5.2;
        m.position.set(x, -0.15, lineZ(x));
        m.rotation.y = -Math.atan(Math.cos(x * 0.42) * 0.42 * 0.42) + Math.sin(time * 16 + i) * 0.05;
      }));
      return (time) => steps.forEach((f) => f(time));
    },
  };
}

/** Techo de santuario con borlas, detrás del dohyo para no tapar a los robots. */
function shrineRoof(b: BoxBatch, x: number, y: number, z: number, color = 0x4a5a48): void {
  const v = b.at(x, y, z);
  v(5, 0.18, 2.2, 0, -0.1, 0, C.gold); tiledRoof(v, 6, 3, 0, color, 4);
  for (const [dx, c] of [[-2.4, C.cream], [2.4, C.red]]) v(0.34, 1.1, 0.34, dx, -0.7, 0.9, c);
}
function ringBase(b: BoxBatch, side = C.clayDark): void { b.add(7.8, 0.44, 6.8, 21, 0.06, -6.5, side); dohyo(b, 21, -6.5, 0.5, 2.6); }
function drum(b: BoxBatch, x: number, z: number, turn = 0.4): void {
  const v = b.at(x, 0, z, turn); v(1.5, 0.3, 0.9, 0, 0.25, 0, C.woodDark); v(1.3, 1.3, 1, 0, 1.05, 0, C.red); v(1.5, 0.9, 0.9, 0, 1.05, 0, C.red); v(1, 1, 0.1, 0, 1.05, 0.52, C.cream); v(0.3, 0.3, 0.12, 0, 1.05, 0.54, C.ink);
}
function daruma(b: BoxBatch, x: number, z: number, turn = -0.3): void {
  const v = b.at(x, 0, z, turn); v(1.3, 1.3, 1.1, 0, 0.65, 0, C.red); v(0.9, 0.7, 0.1, 0, 0.85, 0.56, C.cream); for (const d of [-0.22, 0.22]) v(0.17, 0.2, 0.06, d, 0.95, 0.62, C.ink); v(0.5, 0.1, 0.06, 0, 0.65, 0.62, C.gold);
}
function servers(b: BoxBatch, glow: BoxBatch, x: number, z: number): void { b.add(1, 2, 1, x, 1, z, 0x14162e); for (let i = 0; i < 5; i++) glow.add(0.66, 0.07, 0.05, x, 0.4 + i * 0.34, z + 0.52, i % 2 ? 0x4dff9a : 0x4fe0ff); }
function crane(b: BoxBatch, x: number, z: number): void { const v = b.at(x, 0, z); v(0.4, 4.4, 0.4, 0, 2.2, 0, C.yellow); v(3.4, 0.34, 0.4, 1.4, 4.4, 0, C.yellow); v(0.7, 0.7, 0.7, -0.4, 4.3, 0, C.ink); v(0.06, 1.6, 0.06, 2.6, 3.6, 0, C.ink); v(0.9, 0.12, 0.9, 2.6, 2.78, 0, C.steel); }
function arcs(g: THREE.Group, x0: number, x1: number, y: number, z: number): (t: number) => void {
  const data = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x4fe0ff : 0xff4fa3, toneMapped: false })); g.add(m); return m; });
  return (t) => data.forEach((m, i) => { const k = (t * 0.35 + i / 6) % 1; m.position.set(x0 + k * (x1 - x0), y + Math.sin(k * Math.PI) * 1.8, z); });
}
const PARTY = [C.red, C.yellow, C.blue, C.green];

// 8. La villa en línea: las islas de la 7, una tras otra.
const villa = (barrio: boolean): World => linea({
  ends: barrio, track: barrio ? false : undefined,
  names: { taller: 'Taller', estadio: 'Estadio', online: 'Online', fiesta: 'Festival' },
  street: mix(0xe0d3b4, 0xd6c7a4), bridge: mix(0xc84a3a, 0xbb4133), ring: mix(C.clay, 0xc3935a),
  ground: { taller: mix(0x8b93a3, 0x828a9a), estadio: mix(0xd2a06a, 0xc89560), online: (x, z) => (!(x % 3) || !(z % 3) ? 0x40469a : 0x1e2148), fiesta: mix(0xb99a78, 0xae8f6d) },
  look: { sky: 0xa8dcf4, fog: [44, 92], hemi: [0xf4faff, barrio ? 0x6f7a55 : 0x55708a, 1.55], sun: [0xfff3dc, 2.4] },
  icons: { garaje: null }, tags: { garaje: [6, 4.4, -4.6] },
  build(g, b, glow, seats) {
    const r = rand(31);
    const extra = barrio ? town(g, b, glow) : [];
    if (!barrio) {
    b.add(170, 0.4, 100, 27, -2.4, -20, 0x3f94c9);
    for (let i = 0; i < 200; i++) b.add(1.4 + r() * 2, 0.08, 0.3, -25 + r() * 105, -2.15, -50 + r() * 62, r() < 0.5 ? 0x86c8ea : 0x5aa8d8);
    ORDER.forEach((k, i) => { const [c, w] = A[k]; const d = k === 'estadio' ? 13 : 8; b.add(w * 2 + 1.4, 1.9, d, c, -1.38, 2.6 - d / 2, i === 2 ? 0x14162e : C.stoneDark); b.add(w * 2 + 1.6, 0.3, d + 0.2, c, -0.56, 2.6 - d / 2, [C.yellow, C.red, 0x4fe0ff, 0xf28bab][i]); });
    }
    for (const x of barrio ? [11.5, 30.5, 43.5, 58] : [11.5, 30.5, 43.5]) for (const z of [-0.55, 2.5]) { b.add(2.4, 0.14, 0.12, x, 0.6, z, C.red); for (const s of [-1, 1]) { b.add(0.16, 0.9, 0.16, x + s * 1.1, 0.35, z, C.red); glow.add(0.24, 0.24, 0.24, x + s * 1.1, 0.95, z, 0xffc45a); } }
    if (!barrio) for (let x = -4; x < 60; x += 4) b.add(0.4, 2.2, 0.4, x, -1.4, 4.2, C.woodDark);
    // Taller
    pit(b, glow, 6, -5.2, 6, C.blue); put(g, board('Taller', 2.4, { bg: css(C.blue), fg: '#ffffff' }), 6, 3.36, -3.46);
    crane(b, -1.6, -3.4); if (!barrio) tyres(b.at(1.9, 0, -4), 4, C.yellow); tyres(b.at(10, 0, -3.8), 3, C.red);
    const hung = npc(g, 'koi', 1, 1.85, -3.4, 0.5, 0.8); npc(g, 'brick', 5.4, 0.05, -5, 0.5, 0.9);
    // Estadio
    ringBase(b); stand(b, seats, 14, 28, -11, 5, 0x7b3f45); shrineRoof(b, 21, 5.6, -9.8);
    for (const [x, c] of [[13.6, C.red], [28.4, C.blue]]) nobori(b.at(x, 0, -8, 0, 1.1), c);
    const flags = buildFlags(0); flags.position.set(21, 0, -10.1); flags.scale.setScalar(0.86); g.add(flags);
    // Online
    for (const [x, c, h] of [[33.4, 0xff4fa3, 3], [40.6, 0x4fe0ff, 3], [37, 0x8d6bff, 4.4]] as const) { b.add(3, h, 0.4, x, h / 2, -5.8, 0x14162e); glow.add(2.7, h * 0.55, 0.06, x, h * 0.62, -5.56, c); }
    b.add(2.2, 0.7, 2, 37, 0.3, -4.7, 0x14162e); glow.add(2.3, 0.08, 2.1, 37, 0.6, -4.7, 0x4fe0ff); dish(b.at(34.8, 0, -4.6, 0.4)); dish(b.at(39.4, 0, -4.6, -0.4)); servers(b, glow, 32.4, -3.6); servers(b, glow, 41.6, -3.6);
    npc(g, 'quetzal', 34.4, 0, -2, Math.PI / 2); npc(g, 'koi', 39.6, 0, -2, -Math.PI / 2);
    // Festival
    for (let i = 0; i < 10; i++) lantern(glow, b, 45.9 + i * 1.13, 4.2 - Math.sin((i / 9) * Math.PI) * 0.5, -5, i % 2 ? 0xffb050 : 0xff5a4a);
    for (const x of [45.4, 56.6]) b.add(0.18, 4.6, 0.18, x, 2.2, -5, C.woodDark);
    drum(b, 51, -4.6, 0); sakura(b.at(45.8, 0, -4.4, 0, 0.85)); sakura(b.at(56.8, 0, -4, 0, 0.85));
    if (!barrio) for (const [x, z] of [[-5, -9], [10.5, -9], [31, -12], [43.5, -10], [61, -7]]) { b.add(3, 1.6, 2.6, x, -1.7, z, C.stoneDark); b.add(2.6, 0.4, 2.2, x, -0.8, z, C.grass); pine(b.at(x, -0.6, z, 0, 1)); }
    return [...extra, duel(g, 'titan', 'jaguar', 21, 0.52, -7.2), falling(g, 70, 0.14, PARTY, [13, 29, -11, 1, 8]), falling(g, 50, 0.14, [C.pink, C.pink2], [44, 58, -6, 3, 6]), arcs(g, 34.8, 39.4, 2.8, -4), (t) => (hung.rotation.y = Math.sin(t) * 0.6)];
  },
});

export const villaLinea = (): World => villa(false);
// 12. La misma villa, en un barrio de sumo: sin mar ni pista, con las dos estatuas doradas.
export const barrioSumo = (): World => villa(true);

// 9. La expo de robótica: bajo techo, como un torneo internacional de verdad.
export const expo = (): World => linea({
  names: { taller: 'Pits', estadio: 'Ring central', online: 'Online', fiesta: 'Premios' },
  street: mix(0xb23a48, 0xa93543), bridge: mix(0xb23a48, 0xa93543), ring: () => 0x22252e,
  ground: { taller: mix(0x9aa3b4, 0x929bad), estadio: mix(0x5a678f, 0x546088), online: mix(0x3a4078, 0x353a70), fiesta: mix(0xe5bd62, 0xddb457) },
  look: { sky: 0x2b3350, fog: [44, 86], hemi: [0xeef3ff, 0x4a4a64, 1.65], sun: [0xfff6e8, 2.2] },
  icons: { garaje: [8.7, 0, -3.8, 1.15] }, tags: { garaje: [6, 2.3, -4.4], config: [0, 2.3, -4.2], online: [37, 1.2, -3.7] },
  build(g, b, glow, seats) {
    b.add(170, 0.4, 90, 27, -0.62, -20, 0x6d7690);
    for (let x = -20; x < 76; x += 4) b.add(0.08, 0.41, 60, x, -0.61, -20, 0x606982);
    // Nave: pared, vigas con reflectores y banderines colgados.
    b.add(150, 16, 1, 27, 7, -19, 0x39446b); for (let x = -18; x < 76; x += 6) b.add(0.7, 16, 0.6, x, 7, -18.3, 0x455180);
    b.add(110, 0.3, 0.3, 27, 7.6, -8, C.steel); b.add(110, 0.3, 0.3, 27, 6.9, -8, C.steel);
    for (let x = -14; x < 70; x += 1.4) b.add(0.12, 0.95, 0.12, x, 7.25, -8, C.steel, 0, x % 2 ? 0.7 : -0.7);
    for (let x = -8; x < 64; x += 4) { b.add(0.5, 0.5, 0.5, x, 6.5, -7.8, C.ink); glow.add(0.4, 0.12, 0.4, x, 6.22, -7.75, 0xfff6cf); }
    for (const [x, c, text] of [[4, C.blue, 'Pits'], [37, 0x7a5cff, 'Online'], [51, 0xf07a1a, 'Premios']] as const) { put(g, board(text, 4.4, { bg: css(c), fg: '#ffffff' }), x, 4.5, text === 'Online' ? -5.5 : -6.5); for (const d of [-1.7, 1.7]) b.add(0.05, 2.6, 0.05, x + d, 6.2, -6.5, C.steel); }
    // Pits: mesas de equipos con laptop, herramienta e impresora 3D.
    for (const [x, c] of [[2.6, C.red], [6, C.blue]] as const) { b.add(2.9, 0.14, 1.3, x, 1.05, -4.5, C.cream); for (const d of [-1.3, 1.3]) b.add(0.12, 1, 1.1, x + d, 0.5, -4.5, C.ink); b.add(2.9, 0.75, 0.06, x, 0.62, -3.84, c); b.add(0.9, 0.05, 0.6, x - 0.7, 1.15, -4.4, 0x2a2e39); b.add(0.9, 0.6, 0.06, x - 0.7, 1.45, -4.7, 0x2a2e39); glow.add(0.78, 0.48, 0.03, x - 0.7, 1.46, -4.65, 0x5cc8ff); }
    const pr = b.at(-1.9, 0, -4.6); pr(1.5, 1.2, 1.2, 0, 0.6, 0, C.ink); for (const x of [-0.65, 0.65]) pr(0.12, 1.4, 0.12, x, 1.9, 0, C.steel); pr(1.42, 0.14, 0.3, 0, 2.55, 0, C.steel); pr(0.26, 0.4, 0.3, 0.1, 2.3, 0, 0xf07a1a); pr(0.5, 0.35, 0.5, 0, 1.4, 0, C.green);
    npc(g, 'brick', 3.4, 1.12, -4.4, 0.5, 0.8); npc(g, 'saru', 6.7, 1.12, -4.4, -0.4, 0.8);
    for (let i = 0; i < 5; i++) seats.push([1.6 + i * 1.5, 0, -5.9]);
    // Ring central: tarima negra de orilla blanca, tribunas y pantallas gigantes.
    b.add(7.9, 0.42, 6.9, 21, 0.06, -6.5, 0x2f6fd0); for (let i = 0; i < 34; i++) { const a = (i / 34) * Math.PI * 2; b.add(0.56, 0.05, 0.26, 21 + Math.sin(a) * 2.6, 0.53, -6.5 + Math.cos(a) * 2.6, 0xffffff, a); } for (const s of [-1, 1]) b.add(0.14, 0.03, 1.1, 21 + s * 0.6, 0.52, -6.5, 0xb5754a);
    stand(b, seats, 13.4, 28.6, -11, 4, 0x46557f);
    b.add(8.4, 3, 0.3, 21, 6.3, -13.6, C.ink); put(g, board('México  2 - 1  Japón', 8, { bg: '#10142c', sub: 'Mini-sumo · Final' }), 21, 6.3, -13.4);
    const flags = buildFlags(0); flags.position.set(21, 0, -10.1); flags.scale.setScalar(0.86); g.add(flags);
    // Online: muro de pantallas.
    b.add(9.6, 4.6, 0.4, 37, 2.3, -6, 0x10122a); 
    for (let x = 0; x < 6; x++) for (let y = 0; y < 3; y++) { glow.add(1.44, 1.34, 0.05, 33.1 + x * 1.56, 0.85 + y * 1.45, -5.76, [0x2a62c8, 0x2f8cff, 0x5a4fd0, 0x3a7ae0][(x * 3 + y) % 4]); }
    b.add(2.4, 0.9, 1.8, 37, 0.4, -4.7, 0x14162e); glow.add(2.5, 0.08, 1.9, 37, 0.86, -4.7, 0x4fe0ff);
    for (const [x, id, a] of [[33.6, 'tanuki', 0.6], [40.4, 'axolotl', -0.6]] as const) { b.add(1.6, 0.8, 1.2, x, 0.4, -4.3, C.cream); npc(g, id, x, 0.82, -4.3, a, 0.85); }
    // Premios: vitrina de trofeos y máquina de garra.
    const m = b.at(51, 0, -5); m(1.9, 1.1, 1.5, 0, 0.55, 0, C.red); m(1.9, 0.3, 1.5, 0, 3, 0, C.red); for (const x of [-0.88, 0.88]) for (const z of [-0.68, 0.68]) m(0.1, 1.9, 0.1, x, 1.95, z, C.gold); m(0.08, 0.7, 0.08, 0.2, 2.5, 0, C.steel); m(0.4, 0.14, 0.4, 0.2, 2.12, 0, C.steel); for (let i = 0; i < 9; i++) m(0.42, 0.42, 0.42, -0.55 + (i % 3) * 0.55, 1.3 + (i % 2) * 0.12, -0.4 + Math.floor(i / 3) * 0.42, PARTY[i % 4], i);
    b.add(2.4, 1.6, 0.8, 45.9, 0.8, -5.6, C.ink); for (let i = 0; i < 3; i++) { b.add(0.4, 0.5, 0.3, 45.1 + i * 0.8, 1.95, -5.6, C.gold); b.add(0.14, 0.2, 0.14, 45.1 + i * 0.8, 1.65, -5.6, 0xb08420); }
    for (const [x, c] of [[-3.6, C.blue], [13.6, C.red], [28.4, C.gold], [57.6, C.purple]]) { b.add(1.1, 3.4, 0.1, x, 1.9, -3.8, c); b.add(0.7, 0.7, 0.12, x, 2.7, -3.78, C.cream); b.add(1.2, 0.12, 0.6, x, 0.06, -3.8, C.ink); }
    return [duel(g, 'speedy', 'ryu', 21, 0.52, -7.2), falling(g, 80, 0.14, PARTY, [13, 29, -12, 1, 7])];
  },
});

// 10. La noche del festival: calle japonesa con faroles y fuegos artificiales.
export const noche = (): World => linea({
  names: { taller: 'Taller', estadio: 'Santuario', online: 'Faro online', fiesta: 'Festival' },
  street: mix(0x8a7f8e, 0x827786), bridge: mix(0xb8402f, 0xa93a2b), ring: mix(0xd6a566, 0xcd9b5c),
  ground: { taller: mix(0x7d6a5c, 0x756355), estadio: mix(0xa58a68, 0x9b815f), online: mix(0x5a6496, 0x545d8d), fiesta: mix(0x96705c, 0x8d6855) },
  look: { sky: 0x1b2148, fog: [44, 100], hemi: [0xb9c6ff, 0x4a3350, 1.55], sun: [0xffdfb8, 1.7] },
  track: { deck: 0x2a2f55, line: 0x7ff0ff, glow: true, edge: C.gold },
  icons: { garaje: [8.6, 0, -3.6, 1.1], config: [2.2, 0, -3.8, 1.1], online: [37, 6.5, -6.2, 1.1], referee: [54, 0, -4.7, 0.85] }, tags: { garaje: [6, 3.4, -4.4], config: [0, 3.2, -4.4], online: [37, 1.9, -4.3] },
  build(g, b, glow, seats) {
    const r = rand(8);
    b.add(170, 0.4, 100, 27, -0.62, -20, 0x34466a);
    for (let i = 0; i < 90; i++) b.add(1.2, 0.1, 1.2, -16 + r() * 90, -0.4, -16 + r() * 12, i % 2 ? 0x3c5076 : 0x2f3f61);
    for (let i = 0; i < 90; i++) { const s = 0.12 + r() * 0.16; glow.add(s, s, s, -35 + r() * 125, 6 + r() * 24, -48, 0xfff2c4); }
    for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) if (Math.hypot(x, y) < 4.4) glow.add(1.02, 1.02, 0.2, 41 + x, 14 + y, -46, (x * y) % 5 === 3 ? 0xf0dfae : 0xfff3cf);
    for (let i = 0; i < 16; i++) { const h = 3 + r() * 5; b.add(7, h, 3, -16 + i * 6, h / 2 - 0.5, -28 - r() * 5, i % 2 ? 0x2a3563 : 0x303d70); }
    // Faroles a todo lo largo de la calle.
    for (let x = -3; x < 59; x += 2.1) if (Math.abs(x - 21) > 4.4) lantern(glow, b, x, 3.75 + Math.sin(x * 1.5) * 0.12, -4.4, Math.round(x) % 2 ? 0xffb050 : 0xff6a4a);
    // Taller del herrero
    house(b.at(0, 0, -6.4), 4, 2.6, 2.2, C.green, 0x38456e); house(b.at(6.2, 0, -6.4), 5, 2.8, 2.4, C.blue, 0x38456e);
    b.add(1.2, 0.7, 0.8, 4.1, 0.35, -3.7, C.stoneDark); glow.add(0.8, 0.14, 0.5, 4.1, 0.75, -3.7, 0xff8a2a); npc(g, 'brick', 10, 0, -3.4, -0.5, 0.85);
    // Santuario
    ringBase(b); stand(b, seats, 14, 28, -11.4, 3, 0x5a3a52); shrineRoof(b, 21, 5.2, -9.8, 0x7a2f3a);
    for (const x of [18.5, 23.5]) b.add(0.3, 5.2, 0.3, x, 2.6, -10.3, C.red);
    torii(b.at(21, 0, -14.6, 0, 2)); for (const x of [13.6, 28.4]) nobori(b.at(x, 0, -7.4, 0, 1.1), x < 20 ? C.purple : C.red);
    for (const x of [17.2, 24.8]) { b.add(0.5, 1.1, 0.5, x, 0.55, -3.5, C.stone); glow.add(0.42, 0.4, 0.42, x, 1.3, -3.5, 0xffc860); b.add(0.8, 0.18, 0.8, x, 1.6, -3.5, C.stone); }
    // Faro online: torre con luz que gira
    const f = b.at(37, 0, -6.4); [3.6, 3, 2.5].forEach((w, i) => { f(w, 1.6, w * 0.7, 0, 0.8 + i * 1.75, 0, i % 2 ? C.red : C.cream); f(w + 0.6, 0.18, w * 0.7 + 0.6, 0, 1.65 + i * 1.75, 0, 0x38456e); });
    for (const x of [-0.8, 0.8]) glow.add(0.6, 0.6, 0.06, 37 + x, 0.95, -5.1, 0x7ff0ff); for (const x of [33.3, 40.7]) dish(b.at(x, 0, -4.6, x < 37 ? 0.4 : -0.4)); npc(g, 'kitsune', 34.4, 0, -2, Math.PI / 2, 0.9); npc(g, 'ryu', 39.6, 0, -2, -Math.PI / 2, 0.9);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(26, 0.5, 0.5).translate(13, 0, 0), new THREE.MeshBasicMaterial({ color: 0x9fefff, transparent: true, opacity: 0.22, depthWrite: false })); beam.position.set(37, 6.5, -6.6); g.add(beam);
    // Festival
    drum(b, 51, -4.4, 0); daruma(b, 45.9, -4.2, 0.3); for (const x of [44.4, 57.6]) sakura(b.at(x, 0, -6, 0, 1.1)); house(b.at(51, 0, -7.6), 4.4, 2.4, 2.2, C.red, 0x38456e);
    for (let i = 0; i < 8; i++) seats.push([46 + i * 1.3, 0, -6]);
    // Fuegos artificiales de cubitos.
    const shows = [[-1, 5, C.red], [9, 5.6, C.yellow], [33, 5.4, 0x4fe0ff], [42, 5.8, C.yellow], [48, 5.2, 0xff8fc0], [56, 5.6, C.green]].map(([x, y, c], i) => { const p = new BoxBatch(); for (let k = 0; k < 40; k++) { const a = k * 2.4; const u = 1 - (k / 39) * 2; const q = Math.sqrt(1 - u * u); p.add(0.09, 0.09, 0.09, Math.cos(a) * q, u, Math.sin(a) * q, k % 4 ? c : 0xffffff); } const m = p.build(false, new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, fog: false })); m.position.set(x, y - 1.3, -10); g.add(m); return { m, i }; });
    return [duel(g, 'tanuki', 'jaguar', 21, 0.52, -7.2), falling(g, 90, 0.13, [C.pink, C.pink2], [-6, 60, -7, 3, 7]), (t) => (beam.rotation.y = t * 0.5), (t) => shows.forEach(({ m, i }) => { const k = (t * 0.4 + i * 0.27) % 1; m.scale.setScalar(0.2 + Math.sqrt(k) * 2.3); (m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - k * 1.1); })];
  },
});

// 11. La vuelta al mundo: la calle cruza un lugar distinto en cada área.
export const mundo = (): World => linea({
  names: { taller: 'México', estadio: 'Japón', online: 'La ciudad', fiesta: 'La playa' },
  street: mix(0xd9cbb0, 0xd0c1a4), bridge: mix(0xc79a62, 0xb98a52), ring: mix(C.clay, 0xc3935a),
  ground: { taller: mix(0xe0a25e, 0xd99a55), estadio: mix(0x9cc47a, 0x92ba70), online: mix(0x7f889c, 0x778094), fiesta: mix(0xf2dca4, 0xead295) },
  look: { sky: 0xa9dcf5, fog: [46, 100], hemi: [0xf8fbff, 0x7a7a60, 1.55], sun: [0xfff1d2, 2.5] },
  icons: { garaje: [8.7, 0, -3.8, 1.15], online: [37, 4.7, -6, 1.2] }, tags: { garaje: [6, 3.5, -4.5], config: [0, 3.3, -4.5], online: [37, 1.6, -4] },
  build(g, b, glow, seats) {
    const r = rand(19);
    // Suelo y horizonte de cada lugar.
    for (const [x, w, c] of [[-18, 59, 0xd9a566], [21, 19, C.grass], [37, 13, 0x6f788c], [74, 61, 0xf0d9a0]]) b.add(w, 0.4, 60, x, -0.62, -20, c);
    b.add(70, 0.44, 26, 78, -0.58, -26, 0x35a9d6); for (let i = 0; i < 40; i++) b.add(1.6 + r() * 2, 0.06, 0.3, 45 + r() * 45, -0.34, -38 + r() * 23, 0x9fe0f2);
    // México: taller de fachadas de colores, papel picado, sahuaros y pirámide.
    for (const [x, w, h, c, d] of [[0, 4.2, 2.7, 0xe0457b, C.yellow], [6, 5, 3, 0x2f9fd0, 0xf07a1a]]) { const v = b.at(x, 0, -6.2); v(w, h, 2.4, 0, h / 2, 0, c); v(w + 0.2, 0.3, 2.6, 0, h, 0, C.cream); v(w * 0.42, h * 0.68, 0.1, 0, h * 0.34, 1.2, 0x3a2a22); for (const s of [-1, 1]) { v(w * 0.18, h * 0.3, 0.1, s * w * 0.35, h * 0.52, 1.2, d); v(w * 0.13, h * 0.24, 0.12, s * w * 0.35, h * 0.52, 1.21, 0x7fd0ea); } }
    for (let i = 0; i < 20; i++) b.add(0.5, 0.42, 0.04, -2 + i * 0.63, 4.1 - Math.sin((i / 19) * Math.PI * 2) ** 2 * 0.35, -4.4, [0xe0457b, C.yellow, 0x2f9fd0, C.green, C.purple][i % 5]); for (const x of [-2.4, 10.4]) b.add(0.16, 4.4, 0.16, x, 2.2, -4.4, C.woodDark);
    for (const [x, z] of [[-4.6, -5], [3, -4.2], [10.6, -7]]) { const v = b.at(x, 0, z); v(0.5, 2.2, 0.5, 0, 1.1, 0, 0x4f8a4a); v(0.5, 0.26, 0.3, 0.42, 1, 0, 0x4f8a4a); v(0.3, 0.8, 0.3, 0.68, 1.4, 0, 0x4f8a4a); v(0.5, 0.26, 0.3, -0.42, 1.3, 0, 0x4f8a4a); v(0.3, 0.6, 0.3, -0.68, 1.6, 0, 0x4f8a4a); }
    for (let i = 0; i < 7; i++) b.add(15 - i * 2, 1.1, 8 - i, 2, 0.1 + i * 1.1, -24, i % 2 ? 0xc9b48a : 0xbfa97e); b.add(2, 7.6, 1, 2, 3.6, -19.6, 0xdccaa0);
    npc(g, 'jaguar', 3.2, 0, -3, 0.4, 0.85);
    // Japón: dohyo, santuario, cerezos y monte nevado.
    ringBase(b); stand(b, seats, 14, 28, -11, 4, 0x7b3f45); shrineRoof(b, 21, 5.2, -9.8); for (const x of [13.8, 28.4]) sakura(b.at(x, 0, -7, 0, 1.2)); nobori(b.at(16.4, 0, -9, 0, 1), C.red); nobori(b.at(25.2, 0, -9, 0, 1), C.blue);
    for (let i = 0; i < 11; i++) b.add(24 - i * 2, 1, 5, 22, i, -36, i > 7 ? 0xffffff : 0x8fa3c9);
    // La ciudad: edificios con ventanas, pantallas y antenas.
    for (const [x, z, w, h, c] of [[32.6, -8, 3, 6, 0x3f4a78], [36, -10, 3, 9, 0x54608f], [39.4, -9, 3, 7.4, 0x46527f], [42, -7.4, 2.6, 5, 0x5c6897], [34, -14, 4, 11, 0x6b78a6], [41, -14, 4, 10, 0x6b78a6]]) { b.add(w, h, 2.6, x, h / 2, z, c); for (let y = 1; y < h - 0.6; y += 1) for (let k = 0; k < 3; k++) if (r() < 0.75) glow.add(0.42, 0.42, 0.04, x - w * 0.3 + k * w * 0.3, y, z + 1.32, r() < 0.7 ? 0xffe9a0 : 0x9fe8ff); }
    b.add(4.4, 3.4, 1.4, 37, 1.7, -6.2, 0x1e2450); glow.add(3.9, 1.7, 0.06, 37, 2.35, -5.47, 0x7a5cff); b.add(4.8, 0.2, 1.8, 37, 3.45, -6.2, 0x4fe0ff); dish(b.at(33.4, 0, -4.7, 0.4)); dish(b.at(40.8, 0, -4.7, -0.4)); npc(g, 'quetzal', 34.4, 0, -2, Math.PI / 2, 0.9); npc(g, 'ryu', 39.6, 0, -2, -Math.PI / 2, 0.9);
    // La playa: palmeras, sombrillas, tablas y un castillo de arena.
    for (const [x, z, s] of [[45.2, -5, 1], [51, -7.4, 1.2], [57.6, -5, 1.05]]) { const v = b.at(x, 0, z, 0, s); for (let i = 0; i < 6; i++) v(0.4, 0.7, 0.4, i * 0.1, 0.35 + i * 0.66, 0, i % 2 ? 0x9a6b3f : 0x8a5c34); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; v(1.7, 0.14, 0.5, 0.55 + Math.cos(a) * 0.85, 4.1, -Math.sin(a) * 0.85, i % 2 ? 0x4fae55 : 0x3f9a49, a, -0.25); } }
    const u = b.at(51, 0, -4.4); u(0.1, 2.4, 0.1, 0, 1.2, 0, C.cream); for (let i = 0; i < 5; i++) u(0.5, 0.16, 2, -1 + i * 0.5, 2.4 - Math.abs(i - 2) * 0.14, 0, i % 2 ? C.cream : C.red); u(1.1, 0.12, 2, 1.4, 0.2, 0.2, C.blue);
    for (const [x, c] of [[56.2, C.yellow], [57, 0xe0457b]]) { b.add(0.6, 2.4, 0.14, x, 1.2, -6.4, c); b.add(0.1, 2.4, 0.16, x, 1.2, -6.4, C.cream); }
    const s = b.at(45.6, 0, -3.8); s(1.3, 0.6, 1, 0, 0.3, 0, 0xe4c67f); for (const x of [-0.5, 0.5]) { s(0.4, 1.1, 0.4, x, 0.55, 0, 0xf0d79a); s(0.2, 0.2, 0.2, x, 1.2, 0, C.red); }
    npc(g, 'axolotl', 51.4, 0, -3, 0.4, 0.85);
    const clouds = Array.from({ length: 7 }, (_, i) => { const c = new BoxBatch(); c.add(5, 0.9, 1.6, 0, 0, 0, 0xffffff); c.add(2.8, 1, 1.5, 0.4, 0.8, 0, 0xffffff); const m = c.build(false, new THREE.MeshStandardMaterial({ fog: false })); m.position.set(0, 12 + (i % 3) * 2, -32 - i); g.add(m); return m; });
    return [duel(g, 'titan', 'koi', 21, 0.52, -7.2), falling(g, 60, 0.14, [C.pink, C.pink2], [12, 30, -10, 2, 7]), (t) => clouds.forEach((c, i) => (c.position.x = ((t * 0.6 + i * 17) % 120) - 35))];
  },
});

function put(g: THREE.Group, m: THREE.Object3D, x: number, y: number, z: number): void { m.position.set(x, y, z); g.add(m); }

const goldMat = () => new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.45, emissive: 0x5a3a00 });
/** Pedestal de dos escalones con placa al frente. */
function plinth(g: THREE.Group, b: BoxBatch, x: number, z: number, w: number, text: string): void {
  b.add(w + 0.8, 0.4, 3, x, 0.2, z, C.stoneDark); b.add(w, 0.6, 2.3, x, 0.7, z, C.cream); b.add(w + 0.1, 0.1, 2.4, x, 0.98, z, 0x8e2f36);
  put(g, board(text, w * 0.8), x, 0.52, z + 1.52);
}
/** Yokozuna en la pose de entrada al ring: piernas abiertas, brazos extendidos y la cuerda blanca de campeón. */
function yokozuna(g: THREE.Group, x: number, y: number, z: number, scale: number): void {
  const b = new BoxBatch();
  const [G, D, L] = [0xffcf4a, 0xe0a52c, 0xffe48a];
  for (const s of [-1, 1]) {
    b.add(1, 0.28, 1.2, s * 1.25, 0.14, 0.15, D); b.add(0.8, 0.9, 0.85, s * 1.2, 0.7, 0, G); b.add(1.15, 0.8, 1.1, s * 0.8, 1.35, 0, G);
    b.add(0.95, 0.5, 0.2, s * 0.52, 3.2, 0.72, L); b.add(0.8, 0.75, 0.9, s * 1.3, 3.35, 0, G); b.add(1, 0.55, 0.6, s * 2, 3.25, 0.1, G); b.add(0.5, 0.95, 0.5, s * 2.6, 3.55, 0.15, G); b.add(0.55, 0.45, 0.25, s * 2.6, 4.15, 0.15, L);
    b.add(0.16, 0.32, 0.3, s * 0.58, 4.3, 0, D); b.add(0.16, 0.14, 0.05, s * 0.24, 4.36, 0.5, 0x3a2408); b.add(0.32, 0.08, 0.06, s * 0.25, 4.52, 0.5, 0x3a2408, 0, s * 0.2);
  }
  b.add(2.3, 1.2, 1.7, 0, 2.3, 0.1, G); b.add(2.5, 0.9, 1.35, 0, 3.15, 0, G); b.add(0.14, 0.14, 0.06, 0, 2.3, 0.97, D);
  b.add(0.7, 0.3, 0.7, 0, 3.7, 0, D); b.add(1.05, 0.95, 0.95, 0, 4.25, 0, G); b.add(0.2, 0.2, 0.12, 0, 4.24, 0.52, L); b.add(0.36, 0.08, 0.06, 0, 4, 0.49, 0x3a2408);
  b.add(1.15, 0.35, 1.05, 0, 4.78, -0.04, D); b.add(1.15, 0.5, 0.3, 0, 4.5, -0.42, D); b.add(0.34, 0.24, 0.9, 0, 5.04, 0.02, D); b.add(0.5, 0.12, 0.3, 0, 5.1, 0.4, D);
  // Mandil bordado, cuerda trenzada y tiras de papel.
  b.add(1.1, 1, 0.12, 0, 1.05, 0.72, D); b.add(0.7, 0.6, 0.06, 0, 1.1, 0.8, L);
  for (let i = -5; i <= 5; i++) b.add(0.3, 0.46, 0.42, i * 0.23, 1.72 - Math.cos(i * 0.3) * 0.06, 0.95 - Math.abs(i) * 0.02, i % 2 ? 0xfff6d8 : 0xf0dca0, 0, 0.4);
  for (const x of [-0.8, -0.3, 0.3, 0.8]) for (let k = 0; k < 3; k++) b.add(0.17, 0.2, 0.05, x + (k % 2 ? 0.08 : -0.04), 1.36 - k * 0.2, 1.1, 0xfffbea);
  const m = b.build(true, goldMat()); m.position.set(x, y, z); m.scale.setScalar(scale); g.add(m);
}
/** Pagoda de tres pisos. */
function pagoda(b: BoxBatch, x: number, z: number, s = 1): void {
  const v = b.at(x, -0.5, z, 0, s); [3.6, 3, 2.4].forEach((w, i) => { v(w, 1.7, w, 0, 0.85 + i * 2.1, 0, i % 2 ? C.cream : C.red); v(w * 0.4, 1, 0.1, 0, 0.8 + i * 2.1, w / 2 + 0.02, 0x3a2a22); tiledRoof((a, h, d, px, py, pz, c) => v(a, h, d, px, py, pz, c), w + 1.5, w + 1.5, 1.8 + i * 2.1, C.roof, 2); }); v(0.16, 1.6, 0.16, 0, 7.6, 0, C.gold);
}
/** El barrio: pasto, arroyos de arena rastrillada, casas, cerezos y jardín al frente de la calle. */
function town(g: THREE.Group, b: BoxBatch, glow: BoxBatch): ((t: number) => void)[] {
  const r = rand(77);
  b.add(190, 0.4, 110, 30, -0.75, -25, C.grass);
  for (let i = 0; i < 260; i++) b.add(1.5, 0.05, 1.5, -40 + r() * 140, -0.53, -34 + r() * 46, r() < 0.5 ? C.grass2 : 0x8abb72);
  // Base de piedra de toda la calle y de cada área, con su orilla de color.
  b.add(79, 0.5, 3.6, 30.5, -0.47, 1, C.stoneDark);
  const edge = [C.yellow, C.red, 0x4fe0ff, 0xf28bab];
  ORDER.forEach((k, i) => { const [c, w] = A[k]; const d = k === 'estadio' ? 9.6 : 4.6; b.add(w * 2 + 1.4, 0.42, d, c, -0.42, -0.4 - d / 2, edge[i]); });
  for (const [c, w] of [[-5.5, 6.6], [64, 11.6]]) b.add(w, 0.42, 4.6, c, -0.42, -2.7, C.gold);
  // Arroyos de arena bajo los puentes, como los jardines japoneses, y camino de tierra al fondo.
  for (const x of [11.5, 30.5, 43.5, 58]) { b.add(2.3, 0.1, 46, x, -0.5, -14, 0xefe5cb); for (const d of [-0.7, 0, 0.7]) b.add(0.12, 0.12, 46, x + d, -0.49, -14, 0xd8cba8); for (let i = 0; i < 7; i++) b.add(0.5 + r() * 0.5, 0.5, 0.6, x + (i % 2 ? 1.2 : -1.2), -0.4, -4 - i * 3 - r(), C.stone, r()); }
  b.add(120, 0.08, 2.4, 30, -0.5, -18, 0xd8bd8c);
  // Casas del barrio en dos hileras; atrás del estadio quedan las tribunas.
  const roofs = [C.roof, 0x4a5a48, 0x6b3a3a, 0x3f5878]; const cloth = [C.red, C.blue, C.purple, C.green, 0xf07a1a];
  [-14, -8.4, -2, 4, 9.6, 33.4, 39.6, 46.4, 52, 57.4, 71.4, 77.4].forEach((x, i) => house(b.at(x, -0.5, -10.6 - (i % 3) * 0.9), 4.2 + (i % 2) * 0.7, 2.6, 2.3 + (i % 3) * 0.3, cloth[i % 5], roofs[i % 4]));
  for (let i = 0; i < 17; i++) house(b.at(-18 + i * 6.6, -0.5, -21.5 - (i % 2) * 1.6), 4.8, 2.8, 2.8, cloth[(i + 2) % 5], roofs[(i + 1) % 4]);
  pagoda(b, 11.6, -14.6); pagoda(b, 67, -15.4); torii(b.at(31.2, -0.5, -9.5, 0, 1.25)); torii(b.at(58, -0.5, -9, 0, 1.1));
  for (const [x, z] of [[-11, -7], [-1.6, -7.6], [12.4, -6.6], [29.8, -7.6], [43.6, -7.6], [48.8, -8], [55, -8.2], [70.4, -6.4], [36.4, -8.6], [-5.4, -8]]) sakura(b.at(x, -0.5, z, r(), 1 + r() * 0.35));
  for (const [x, z] of [[-10.4, -3], [2, -8], [7, -8.2], [41.6, -8.2], [60.6, -7.4], [72, -3], [76, -5.4]]) pine(b.at(x, -0.5, z, 0, 1.1));
  for (const [x, z, s] of [[61.4, -8.4, 1.9], [64, -9.4, 2.4], [66.8, -8.4, 1.9]]) pine(b.at(x, -0.5, z, 0, s));
  for (const [x, z] of [[73.6, -0.6], [75.4, 1.8], [-10.6, 1]]) sakura(b.at(x, -0.5, z, 0.4, 1.1));
  // Jardín al frente: setos bajos, flores, faroles de piedra y camino de lajas.
  for (let x = -12; x < 74; x += 1.3) { if ([11.5, 30.5, 43.5, 58].some((s) => Math.abs(x - s) < 1.6)) continue; b.add(1.24, 0.42, 0.6, x, -0.32, 3.3, Math.round(x) % 2 ? 0x4f8f50 : 0x5a9c58); if (r() < 0.6) for (let k = 0; k < 3; k++) b.add(0.16, 0.12, 0.16, x - 0.4 + k * 0.4, -0.06, 3.2 + r() * 0.3, [C.pink, C.red, C.yellow, C.cream][Math.floor(r() * 4)]); }
  for (let x = -12; x < 74; x += 1.1) b.add(0.85, 0.08, 0.7 + r() * 0.3, x, -0.5, 4.8 + Math.sin(x * 0.5) * 0.3, r() < 0.5 ? C.stone : 0xb0a998, (r() - 0.5) * 0.4);
  for (const x of [-1, 9.4, 14.6, 27.4, 33, 41, 46.6, 55.4, 61, 67.6]) { b.add(0.5, 0.5, 0.5, x, -0.25, 4, C.stone); glow.add(0.34, 0.26, 0.34, x, 0.12, 4, 0xffd98a); b.add(0.66, 0.14, 0.66, x, 0.32, 4, C.stoneDark); }
  // Estatuas doradas: el mini-sumo al inicio de la calle y el Yokozuna al final.
  plinth(g, b, -5.4, -3.3, 3, 'Campeón mini-sumo'); const bot = npc(g, 'speedy', -5.4, 1.03, -3.4, 0.6, 2.2); const gold = goldMat(); gold.color.set(0xffcf4a); bot.traverse((o) => { if (o instanceof THREE.Mesh) o.material = gold; });
  plinth(g, b, 64, -3.4, 4.2, 'Yokozuna'); yokozuna(g, 64, 1.03, -3.5, 0.78);
  for (const [x, c] of [[60.4, C.red], [67.2, C.blue]]) nobori(b.at(x, 0, -4, 0, 1), c);
  // Mesa de práctica del Taller: un seguidor de línea dando vueltas.
  b.add(2, 0.5, 1.5, 2.1, 0.25, -3.9, C.woodDark); b.add(2, 0.08, 1.5, 2.1, 0.54, -3.9, 0xf4f4ef);
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; b.add(0.13, 0.03, 0.07, 2.1 + Math.cos(a) * 0.7, 0.59, -3.9 + Math.sin(a) * 0.48, C.ink, -Math.atan2(Math.cos(a) * 0.48, -Math.sin(a) * 0.7)); }
  const f = follower(C.green, false); f.scale.setScalar(0.5); g.add(f);
  return [(t) => { const a = t * 2.4; f.position.set(2.1 + Math.cos(a) * 0.7, 0.57, -3.9 + Math.sin(a) * 0.48); f.rotation.y = -Math.atan2(Math.cos(a) * 0.48, -Math.sin(a) * 0.7); }];
}
