// El menú de inicio (1.16): una calle con cinco áreas dentro del gran estadio. Aquí solo están los datos:
// por dónde se rueda, dónde está cada opción y a dónde lleva cada cartel. x crece a la derecha y z hacia la cámara.

export type StationId = 'torneo' | 'solo' | 'retos' | 'dos' | 'royale' | 'garaje' | 'config' | 'referee';
export type AreaId = 'taller' | 'estadio' | 'online' | 'festival' | 'yokozuna';
export type Point = [number, number];

export interface StationInfo {
  id: StationId;
  /** Casilla donde se para el robot (x, z). */
  at: Point;
  /** Objeto que la identifica: x, alto, z y tamaño. Sin él, el lugar ya lo explica. */
  prop?: [number, number, number, number];
  /** Dónde flota su letrero (x, alto, z). */
  tag: [number, number, number];
}

export const STATIONS: readonly StationInfo[] = [
  { id: 'config', at: [0, -2], prop: [0, 0, -4.2, 1.5], tag: [0, 2.6, -4.2] },
  // Su objeto es el taller abierto.
  { id: 'garaje', at: [6, -2], tag: [6, 4.4, -4.6] },
  { id: 'solo', at: [15, -2], prop: [15, 0, -4.4, 1.7], tag: [15, 2.4, -4.3] },
  // Su objeto es el ring del centro del estadio.
  { id: 'royale', at: [21, -5], tag: [21, 0.95, -3.5] },
  { id: 'torneo', at: [27, -2], prop: [27, 0, -4.6, 1.8], tag: [27, 2.8, -4.5] },
  { id: 'dos', at: [37, -2], prop: [37, 1.9, -4.7, 1.35], tag: [37, 3.5, -4.4] },
  { id: 'retos', at: [48, -2], prop: [48, 0, -4.5, 1.8], tag: [48, 3.3, -4.4] },
  { id: 'referee', at: [54, -2], prop: [54, 0, -4.9, 0.85], tag: [54, 0.5, -3.5] },
];

export interface AreaInfo {
  id: AreaId;
  /** Hasta qué x llega (la siguiente empieza ahí). */
  until: number;
  /** Dónde se para el robot al pedir el área. */
  stop: Point;
}

export const AREAS: readonly AreaInfo[] = [
  { id: 'taller', until: 11.5, stop: [3, 1] },
  { id: 'estadio', until: 30.5, stop: [21, 1] },
  // Aquí solo hay una opción: se para en ella, para que salga «Entrar».
  { id: 'online', until: 43.5, stop: [37, -2] },
  { id: 'festival', until: 58, stop: [51, 1] },
  { id: 'yokozuna', until: Infinity, stop: [64, 1] },
];

export const areaAt = (x: number): AreaId => AREAS.find((a) => x < a.until)!.id;

export interface SignInfo {
  at: [number, number, number];
  way: 'izquierda' | 'derecha';
  to: AreaId;
}

/** En cada unión, dos tableros en el mismo poste: abajo el de la derecha y arriba el de la izquierda. */
export const SIGNS: readonly SignInfo[] = [12, 30, 43.5, 58].flatMap((x, i): SignInfo[] => [
  { at: [x, 0, -1], way: 'derecha', to: AREAS[i + 1].id },
  { at: [x, 1.12, -1.4], way: 'izquierda', to: AREAS[i].id },
]);

export interface Cell {
  y: number;
  color: number;
  /** Hay algo encima: no se puede rodar por ahí. */
  block: boolean;
}

export const cellKey = (x: number, z: number) => `${x},${z}`;
const cells = new Map<string, Cell>();

type Tone = (x: number, z: number) => number;
const tiles = (a: number, b: number): Tone => (x, z) => ((x + z) & 1 ? a : b);

function floor(x0: number, x1: number, z0: number, z1: number, color: Tone, y = 0): void {
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) cells.set(cellKey(x, z), { y, color: color(x, z), block: false });
}
function block(x0: number, x1: number, z0: number, z1: number): void {
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const c = cells.get(cellKey(x, z));
      if (c) c.block = true;
    }
  }
}

const SAND = tiles(0xe0d3b4, 0xd6c7a4);
const BRIDGE = tiles(0xc84a3a, 0xbb4133);
const PLAZA = tiles(0xe6cf8f, 0xdcc37f);
// La calle, con puentes rojos entre un área y otra.
floor(-8, 69, 0, 2, (x, z) => ((x > 10 && x < 13) || (x > 29 && x < 32) || (x > 42 && x < 45) || x === 58 ? BRIDGE : SAND)(x, z));
// Las áreas.
floor(-2, 10, -4, -1, tiles(0x8b93a3, 0x828a9a));
floor(13, 29, -9, -1, tiles(0xd2a06a, 0xc89560));
floor(32, 42, -4, -1, (x, z) => (x % 3 && z % 3 ? 0x1e2148 : 0x40469a));
floor(45, 57, -4, -1, tiles(0xb99a78, 0xae8f6d));
floor(-8, -3, -4, -1, PLAZA);
floor(59, 69, -4, -1, PLAZA);
// Atrás van los edificios; en el estadio, el ring en alto se puede pisar.
block(-8, 69, -9, -4);
floor(18, 24, -9, -4, tiles(0xc99a5f, 0xc3935a), 0.5);
// Estatuas, mesa del Taller, antenas y los dos robots del área Online.
block(-7, -4, -3, -2);
block(62, 66, -3, -2);
block(-2, -1, -3, -3);
block(1, 3, -3, -3);
block(32, 32, -3, -3);
block(42, 42, -3, -3);
block(34, 34, -2, -2);
block(40, 40, -2, -2);

export const CELLS: ReadonlyMap<string, Cell> = cells;
