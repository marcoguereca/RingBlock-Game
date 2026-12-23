// Ambientes (versión 1.1, ARQUITECTURA.md §9 "Ambientes por país"). Cada ambiente es un paisaje
// más, opcionalmente, un peligro. Los peligros solo cuentan en Arcade (ver `hazards` en la tabla de
// modos); en Clásico solo cambia el paisaje. Todos los tiempos en pasos (30 = 1 s). Provisionales.

/** Peligro "cosas que caen": un tallo (o caja) cae sobre una fila de casillas y aturde. */
export interface FallingHazard {
  kind: 'falling';
  /** Primer aviso, contado desde que empieza el asalto. */
  startTicks: number;
  /** Cada cuánto cae uno nuevo. */
  everyTicks: number;
  /** Cuánto se ve la sombra antes del golpe. */
  warnTicks: number;
  /** Casillas en línea que cubre cada tallo. */
  length: number;
  /** Cuánto se queda aturdido el robot al que le cae. */
  stunTicks: number;
}

/** Peligro "casillas que desaparecen": unas casillas se vuelven lava (o se hunden) un rato. */
export interface VanishingHazard {
  kind: 'vanishing';
  startTicks: number;
  everyTicks: number;
  /** Cuánto brillan antes de desaparecer. */
  warnTicks: number;
  /** Cuántas casillas desaparecen cada vez. */
  cells: number;
  /** Cuánto tardan en volver. */
  goneTicks: number;
}

export type Hazard = FallingHazard | VanishingHazard;

/** Paisajes que sabe dibujar `render/scenery.ts`. */
export type SceneryId = 'mar' | 'bambu' | 'volcan';

export interface Environment {
  id: string;
  name: string;
  country: 'japon';
  scenery: SceneryId;
  /** null = sin peligro (ambiente base). */
  hazard: Hazard | null;
  /** Aviso corto al empezar la pelea en Arcade. */
  tip: string | null;
}

export const ENVIRONMENTS = {
  mar: {
    id: 'mar',
    name: 'Mar con torii',
    country: 'japon',
    scenery: 'mar',
    hazard: null,
    tip: null,
  },
  bambu: {
    id: 'bambu',
    name: 'Bosque de bambú',
    country: 'japon',
    scenery: 'bambu',
    hazard: { kind: 'falling', startTicks: 4 * 30, everyTicks: 4 * 30, warnTicks: 45, length: 3, stunTicks: 30 },
    tip: '¡Caen tallos! Quítate de la sombra',
  },
  volcan: {
    id: 'volcan',
    name: 'Volcán',
    country: 'japon',
    scenery: 'volcan',
    hazard: { kind: 'vanishing', startTicks: 5 * 30, everyTicks: 5 * 30, warnTicks: 45, cells: 3, goneTicks: 4 * 30 },
    tip: '¡Lava! Las casillas que brillan desaparecen',
  },
} satisfies Record<string, Environment>;

export type EnvironmentId = keyof typeof ENVIRONMENTS;

export function environment(id: EnvironmentId): Environment {
  return ENVIRONMENTS[id];
}
